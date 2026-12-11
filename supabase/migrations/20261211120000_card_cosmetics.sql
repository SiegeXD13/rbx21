create table if not exists public.player_card_cosmetics (
  user_id uuid primary key references auth.users(id) on delete cascade,
  owned_skins text[] not null default array['classic']::text[],
  equipped_skin text not null default 'classic',
  updated_at timestamptz not null default now(),
  constraint player_card_cosmetics_valid_equipped check (equipped_skin = any (owned_skins)),
  constraint player_card_cosmetics_valid_skins check (owned_skins <@ array['classic','royal-blue','green','stained-glass']::text[])
);

alter table public.player_card_cosmetics enable row level security;

create or replace function public.purchase_card_skin(p_user_id uuid, p_skin_id text, p_price integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_owned text[];
  new_trophies integer;
  expected_price integer;
begin
  expected_price := case p_skin_id
    when 'royal-blue' then 20
    when 'green' then 20
    when 'stained-glass' then 400
    else null
  end;
  if expected_price is null or p_price <> expected_price then
    raise exception 'INVALID_SKIN_OR_PRICE';
  end if;

  insert into public.player_progress (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  insert into public.player_card_cosmetics (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select owned_skins into current_owned
  from public.player_card_cosmetics
  where user_id = p_user_id
  for update;

  if p_skin_id = any(current_owned) then
    select trophies into new_trophies from public.player_progress where user_id = p_user_id;
    return jsonb_build_object('trophies', new_trophies, 'owned_skins', current_owned, 'already_owned', true);
  end if;

  update public.player_progress
  set trophies = trophies - expected_price, updated_at = now()
  where user_id = p_user_id and trophies >= expected_price
  returning trophies into new_trophies;

  if new_trophies is null then
    raise exception 'NOT_ENOUGH_TROPHIES';
  end if;

  current_owned := array_append(current_owned, p_skin_id);
  update public.player_card_cosmetics
  set owned_skins = current_owned, updated_at = now()
  where user_id = p_user_id;

  return jsonb_build_object('trophies', new_trophies, 'owned_skins', current_owned, 'already_owned', false);
end;
$$;

create or replace function public.equip_card_skin(p_user_id uuid, p_skin_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  equipped text;
begin
  if p_skin_id not in ('classic','royal-blue','green','stained-glass') then
    raise exception 'INVALID_SKIN';
  end if;

  insert into public.player_card_cosmetics (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  update public.player_card_cosmetics
  set equipped_skin = p_skin_id, updated_at = now()
  where user_id = p_user_id and p_skin_id = any(owned_skins)
  returning equipped_skin into equipped;

  if equipped is null then
    raise exception 'SKIN_NOT_OWNED';
  end if;

  return equipped;
end;
$$;

revoke all on function public.purchase_card_skin(uuid,text,integer) from public, anon, authenticated;
revoke all on function public.equip_card_skin(uuid,text) from public, anon, authenticated;
grant execute on function public.purchase_card_skin(uuid,text,integer) to service_role;
grant execute on function public.equip_card_skin(uuid,text) to service_role;
