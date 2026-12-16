-- Two tables. "reports" is private. "public_feed" is the masked copy the dashboard reads.

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  target      text,
  target_type text not null check (target_type in ('upi', 'phone', 'none')),
  scam_type   text not null,
  score       int  not null check (score between 0 and 100),
  device_id   uuid not null,
  ip_hash     text not null,
  status      text not null default 'new' check (status in ('new', 'approved', 'rejected')),
  created_at  timestamptz not null default now()
);
create index reports_device_recent on public.reports (device_id, created_at);
create index reports_ip_recent     on public.reports (ip_hash, created_at);

create table public.public_feed (
  id            bigint generated always as identity primary key,
  masked_target text,
  scam_type     text not null,
  is_seed       boolean not null default false,
  created_at    timestamptz not null default now()
);
create index public_feed_recent on public.public_feed (created_at desc);

-- reports: security on, no policies, no rights. The public key can do nothing here.
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant all on public.reports to service_role;

-- public_feed: the public key may read and nothing else.
alter table public.public_feed enable row level security;
revoke all on public.public_feed from anon, authenticated;
grant select on public.public_feed to anon, authenticated;
grant all on public.public_feed to service_role;
create policy "Anyone can read the masked feed" on public.public_feed for select to anon, authenticated using (true);

-- Live updates for the dashboard. Supabase sends a row only to people who may read it.
alter publication supabase_realtime add table public.public_feed;
