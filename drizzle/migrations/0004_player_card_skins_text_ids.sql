CREATE TABLE public.player_card_skins (
  user_id text PRIMARY KEY,
  owned_skins text[] NOT NULL DEFAULT ARRAY['classic'],
  equipped_skin text NOT NULL DEFAULT 'classic',
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.player_card_skins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.player_card_skins FROM anon, authenticated;
GRANT ALL ON public.player_card_skins TO service_role;
COMMENT ON TABLE public.player_card_cosmetics IS 'DEPRECATED: replaced by player_card_skins';

CREATE FUNCTION public.equip_player_card_skin(p_user_id text, p_skin_id text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare equipped text;
begin
  if p_skin_id not in ('classic','royal-blue','green','stained-glass') then raise exception 'INVALID_SKIN'; end if;
  insert into public.player_card_skins (user_id) values (p_user_id) on conflict (user_id) do nothing;
  update public.player_card_skins set equipped_skin = p_skin_id, updated_at = now()
  where user_id = p_user_id and p_skin_id = any(owned_skins) returning equipped_skin into equipped;
  if equipped is null then raise exception 'SKIN_NOT_OWNED'; end if;
  return equipped;
end; $$;

CREATE FUNCTION public.purchase_player_card_skin(p_user_id text, p_skin_id text, p_price integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare current_owned text[]; new_trophies integer; expected_price integer;
begin
  expected_price := case p_skin_id when 'royal-blue' then 20 when 'green' then 20 when 'stained-glass' then 400 else null end;
  if expected_price is null or p_price <> expected_price then raise exception 'INVALID_SKIN_OR_PRICE'; end if;
  insert into public.player_progress (user_id) values (p_user_id) on conflict (user_id) do nothing;
  insert into public.player_card_skins (user_id) values (p_user_id) on conflict (user_id) do nothing;
  select owned_skins into current_owned from public.player_card_skins where user_id = p_user_id for update;
  if p_skin_id = any(current_owned) then
    select trophies into new_trophies from public.player_progress where user_id = p_user_id;
    return jsonb_build_object('trophies', new_trophies, 'owned_skins', current_owned, 'already_owned', true);
  end if;
  update public.player_progress set trophies = trophies - expected_price, updated_at = now()
  where user_id = p_user_id and trophies >= expected_price returning trophies into new_trophies;
  if new_trophies is null then raise exception 'NOT_ENOUGH_TROPHIES'; end if;
  current_owned := array_append(current_owned, p_skin_id);
  update public.player_card_skins set owned_skins = current_owned, updated_at = now() where user_id = p_user_id;
  return jsonb_build_object('trophies', new_trophies, 'owned_skins', current_owned, 'already_owned', false);
end; $$;
REVOKE ALL ON FUNCTION public.equip_player_card_skin(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.purchase_player_card_skin(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.equip_player_card_skin(text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.purchase_player_card_skin(text, text, integer) TO service_role;