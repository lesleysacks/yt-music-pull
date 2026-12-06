-- Lets "Run now" (signed-in user) record last_run_at / last_error on their own watches.
create policy "watches: update own" on public.snapshot_watches
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
