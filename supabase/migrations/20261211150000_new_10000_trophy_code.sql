-- One-time 10,000 trophy code
insert into public.player_recovery_codes (code_hash, reward_trophies)
values ('b1bf6045068ea522d306adc0fa35caeedfa0c516bcc2b756b2b886a596aa88b3', 10000)
on conflict (code_hash) do nothing;
