alter table public.player_recovery_codes
  add column if not exists reward_chips bigint not null default 0,
  add column if not exists reward_lives integer not null default 0,
  add column if not exists reward_trophies integer not null default 0;

update public.player_recovery_codes
set reward_chips = 300000000,
    reward_lives = 5
where code_hash = 'a921d9b51977762044a9e7ed6dcec26aee82dc83d28dfa9ebca33a7a8d74a94f';

insert into public.player_recovery_codes (code_hash, reward_trophies)
values ('e77c4376fdfeea4e8f6b1f5bfb2e2219ce2633810f015406bb1621e8c02efbc6', 10000)
on conflict (code_hash) do nothing;

create or replace function public.redeem_recovery_code(p_user_id uuid, p_code_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  code_redeemed_at timestamptz;
  reward_chips bigint;
  reward_lives integer;
  reward_trophies integer;
  new_chips bigint;
  new_lives integer;
  new_trophies integer;
begin
  select redeemed_at, player_recovery_codes.reward_chips,
         player_recovery_codes.reward_lives, player_recovery_codes.reward_trophies
  into code_redeemed_at, reward_chips, reward_lives, reward_trophies
  from public.player_recovery_codes
  where code_hash = p_code_hash
  for update;

  if not found then raise exception 'INVALID_RECOVERY_CODE'; end if;
  if code_redeemed_at is not null then raise exception 'CODE_ALREADY_REDEEMED'; end if;

  insert into public.player_progress (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  update public.player_progress
  set chips = chips + reward_chips,
      lives = lives + reward_lives,
      trophies = trophies + reward_trophies,
      updated_at = now()
  where user_id = p_user_id
  returning chips, lives, trophies into new_chips, new_lives, new_trophies;

  update public.player_recovery_codes
  set redeemed_by = p_user_id, redeemed_at = now()
  where code_hash = p_code_hash;

  return jsonb_build_object(
    'chips', new_chips,
    'lives', new_lives,
    'trophies', new_trophies,
    'reward_chips', reward_chips,
    'reward_lives', reward_lives,
    'reward_trophies', reward_trophies
  );
end;
$$;

revoke all on function public.redeem_recovery_code(uuid,text) from public, anon, authenticated;
grant execute on function public.redeem_recovery_code(uuid,text) to service_role;
