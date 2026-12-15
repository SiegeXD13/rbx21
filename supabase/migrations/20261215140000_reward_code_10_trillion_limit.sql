-- Raise reward-code limits to 10 trillion and use bigint balances to avoid 32-bit overflow.
alter table public.reward_codes
  alter column credits type bigint using credits::bigint,
  alter column lives type bigint using lives::bigint,
  alter column trophies type bigint using trophies::bigint,
  alter column xp type bigint using xp::bigint;
alter table public.reward_codes
  drop constraint if exists reward_codes_credits_check,
  drop constraint if exists reward_codes_lives_check,
  drop constraint if exists reward_codes_trophies_check,
  drop constraint if exists reward_codes_xp_check;
alter table public.reward_codes
  add constraint reward_codes_credits_check check (credits between 0 and 10000000000000),
  add constraint reward_codes_lives_check check (lives between 0 and 10000000000000),
  add constraint reward_codes_trophies_check check (trophies between 0 and 10000000000000),
  add constraint reward_codes_xp_check check (xp between 0 and 10000000000000);

alter table public.player_progress
  alter column xp type bigint using xp::bigint,
  alter column trophies type bigint using trophies::bigint,
  alter column chips type bigint using chips::bigint,
  alter column lives type bigint using lives::bigint;

create or replace function public.redeem_reward_code(p_user_id text,p_code_hash text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare reward public.reward_codes%rowtype; progress public.player_progress%rowtype;
begin
 select * into reward from public.reward_codes where code_hash=p_code_hash for update;
 if not found then raise exception 'INVALID_RECOVERY_CODE'; end if;
 if reward.redeemed_at is not null then raise exception 'CODE_ALREADY_REDEEMED'; end if;
 insert into public.player_progress(user_id) values(p_user_id) on conflict(user_id) do nothing;
 update public.player_progress
 set chips=chips+reward.credits,lives=lives+reward.lives,trophies=trophies+reward.trophies,xp=xp+reward.xp,updated_at=now()
 where user_id=p_user_id returning * into progress;
 update public.reward_codes set redeemed_by=p_user_id,redeemed_at=now() where code_hash=p_code_hash;
 return jsonb_build_object('chips',progress.chips,'lives',progress.lives,'trophies',progress.trophies,'xp',progress.xp,
 'reward_chips',reward.credits,'reward_lives',reward.lives,'reward_trophies',reward.trophies,'reward_xp',reward.xp);
end; $$;
