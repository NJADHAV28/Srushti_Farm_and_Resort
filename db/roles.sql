-- ════════════════════════════════════════════════════════════════════
-- Least-privilege database user for the running website (backend isolation).
--
-- The website connects as `srushti_app`, which can only read/write rows. It cannot create, alter
-- or drop tables, and it can never delete bookings or admin accounts. The database OWNER
-- (e.g. `postgres` on Supabase) is used only for migrations (MIGRATION_DATABASE_URL).
--
-- Easiest: `npm run db:limit` does all of this and updates .env.local. By hand:
-- Run once as the owner, AFTER `npm run db:seed`, replacing the password:
--   psql "$MIGRATION_DATABASE_URL" -v app_password="'a-long-random-password'" -f db/roles.sql
-- (or paste into Supabase → SQL editor after replacing :app_password with the quoted password)
--
-- Then set DATABASE_URL to connect as srushti_app (Supabase pooler user: srushti_app.<project-ref>).
-- ════════════════════════════════════════════════════════════════════

do $$ begin
  create role srushti_app login;
exception when duplicate_object then null; end $$;

alter role srushti_app with login password :app_password noinherit nocreatedb nocreaterole;

-- Nothing by default …
revoke all on all tables in schema public from srushti_app;
revoke create on schema public from srushti_app;
grant usage on schema public to srushti_app;

-- … then exactly what the app needs.
grant select, insert, update                on bookings        to srushti_app;  -- never delete bookings
grant select, update                        on admin_users     to srushti_app;  -- password changes only
grant insert                                on admin_users     to srushti_app;  -- first-run bootstrap
grant select, insert, update, delete        on login_attempts  to srushti_app;
grant select, insert, update                on settings        to srushti_app;
grant select, insert, update, delete        on blocked_dates   to srushti_app;
grant select, insert, update, delete        on menu_items      to srushti_app;
grant select, insert, update, delete        on gallery_images  to srushti_app;
grant select, update                        on rooms           to srushti_app;
grant select, insert, update, delete        on testimonials    to srushti_app;
grant select, insert                        on payment_events  to srushti_app;
grant select                                on schema_migrations to srushti_app;
grant select, insert, update, delete        on rate_limits     to srushti_app;

-- Row Level Security is enabled on every table (migration 001); the app role bypasses it only
-- through these explicit policies, while Supabase's public `anon` / `authenticated` API roles get nothing.
do $$
declare t text;
begin
  foreach t in array array['settings','bookings','blocked_dates','menu_items','rooms','gallery_images',
                           'testimonials','admin_users','login_attempts','payment_events','rate_limits'] loop
    execute format('drop policy if exists app_all on %I', t);
    execute format('create policy app_all on %I for all to srushti_app using (true) with check (true)', t);
  end loop;
end $$;
