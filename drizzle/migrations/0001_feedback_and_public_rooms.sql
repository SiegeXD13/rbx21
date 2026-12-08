create table if not exists public.feedback_reports (
  id uuid primary key default gen_random_uuid(),
  report_type text not null check (report_type in ('Bug report', 'Recommendation')),
  message text not null check (char_length(message) between 8 and 2000),
  status text not null default 'New' check (status in ('New', 'Reviewed', 'Fixed')),
  submitter_hash text not null,
  created_at timestamptz not null default now()
);
revoke all on public.feedback_reports from anon, authenticated;
grant all on public.feedback_reports to service_role;
alter table public.feedback_reports enable row level security;
create index if not exists feedback_reports_created_at_idx on public.feedback_reports (created_at desc);
create index if not exists feedback_reports_submitter_created_idx on public.feedback_reports (submitter_hash, created_at desc);
alter table public.card_rooms add column if not exists is_public boolean not null default false;
create index if not exists card_rooms_public_waiting_idx on public.card_rooms (created_at desc) where is_public = true and status = 'waiting' and guest_hash is null;