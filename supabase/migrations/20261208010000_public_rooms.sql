-- Allow room creators to choose whether waiting rooms appear in the public browser.
alter table public.card_rooms
  add column if not exists is_public boolean not null default false;

create index if not exists card_rooms_public_waiting_idx
  on public.card_rooms (created_at desc)
  where is_public = true and status = 'waiting' and guest_hash is null;
