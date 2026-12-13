-- =====================================================================
--  Fix for "permission denied for table ..." on newer Supabase projects.
--  Run once in Supabase → SQL Editor. Safe to re-run.
--  (Already included in schema.sql for fresh installs.)
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Backend (service role) needs full access to every table and identity sequence.
grant all privileges on all tables    in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- Public read access (still filtered by Row Level Security policies).
grant select on public.categories, public.books to anon, authenticated;
grant select on public.profiles, public.issues  to authenticated;

grant execute on function public.is_admin() to authenticated, service_role;
