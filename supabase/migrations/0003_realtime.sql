-- Sprint 3: live in-app updates via Supabase Realtime.
-- The app subscribes to changes on these tables so screens refresh
-- instantly (new notifications, slot status changes) without a reload.

alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.lessons;

-- Explicit table grants. Supabase usually grants these by default, but a
-- fresh database created from migrations alone can miss them, which makes
-- every API call fail with "permission denied".
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public
  grant execute on functions to anon, authenticated, service_role;
