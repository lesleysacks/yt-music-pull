-- History of every pull (pasted links and trending snapshots), one row per pull.
create table if not exists public.pulls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source text not null check (source in ('link', 'trending')),
  url text,
  kind text not null,
  region text,
  video_count integer not null default 0,
  rows jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists pulls_user_created_idx on public.pulls (user_id, created_at desc);

alter table public.pulls enable row level security;

create policy "pulls: read own" on public.pulls
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "pulls: insert own" on public.pulls
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "pulls: delete own" on public.pulls
  for delete to authenticated using ((select auth.uid()) = user_id);
