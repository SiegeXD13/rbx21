create table if not exists public.player_recovery_codes (
  code_hash text primary key,
  redeemed_by uuid references auth.users(id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.player_recovery_codes enable row level security;

insert into public.player_recovery_codes (code_hash)
values ('a921d9b51977762044a9e7ed6dcec26aee82dc83d28dfa9ebca33a7a8d74a94f')
on conflict (code_hash) do nothing;

create or replace function public.redeem_recovery_code(p_user_id uuid, p_code_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  code_redeemed_at timestamptz;
  new_chips bigint;
  new_lives integer;
begin
  select redeemed_at into code_redeemed_at
  from public.player_recovery_codes
  where code_hash = p_code_hash
  for update;

  if not found then raise exception 'INVALID_RECOVERY_CODE'; end if;
  if code_redeemed_at is not null then raise exception 'CODE_ALREADY_REDEEMED'; end if;

  insert into public.player_progress (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  update public.player_progress
  set chips = chips + 300000000,
      lives = lives + 5,
      updated_at = now()
  where user_id = p_user_id
  returning chips, lives into new_chips, new_lives;

  update public.player_recovery_codes
  set redeemed_by = p_user_id, redeemed_at = now()
  where code_hash = p_code_hash;

  return jsonb_build_object('chips', new_chips, 'lives', new_lives);
end;
$$;

revoke all on function public.redeem_recovery_code(uuid,text) from public, anon, authenticated;
grant execute on function public.redeem_recovery_code(uuid,text) to service_role;
