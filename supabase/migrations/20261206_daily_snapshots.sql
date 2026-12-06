-- YouTube Music Pull: daily trending snapshots.
alter table public.pulls drop constraint if exists pulls_source_check;
alter table public.pulls add constraint pulls_source_check check (source in ('link', 'trending', 'daily'));

create table if not exists public.snapshot_watches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  region text not null check (region ~ '^[A-Z]{2}$'),
  genre text check (genre is null or char_length(genre) between 1 and 60),
  days integer not null default 30 check (days between 1 and 365),
  created_at timestamptz not null default now(),
  last_run_at timestamptz,
  last_error text
);

create unique index if not exists snapshot_watches_unique
  on public.snapshot_watches (user_id, region, coalesce(lower(genre), ''));

alter table public.snapshot_watches enable row level security;

create policy "watches: read own" on public.snapshot_watches
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "watches: insert own" on public.snapshot_watches
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "watches: delete own" on public.snapshot_watches
  for delete to authenticated using ((select auth.uid()) = user_id);
