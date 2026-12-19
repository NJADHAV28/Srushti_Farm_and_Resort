-- 006 · Security & privacy
--  • rate_limits: request counters shared by every server instance (public forms, login, alerts)
--  • bookings.consent_at / consent_version: when the guest accepted the Terms & Privacy Policy

create table if not exists rate_limits (
  key        text primary key,
  hits       integer not null default 0,
  reset_at   timestamptz not null
);
create index if not exists rate_limits_reset_idx on rate_limits (reset_at);
alter table rate_limits enable row level security;

alter table bookings add column if not exists consent_at timestamptz;
alter table bookings add column if not exists consent_version text;

-- Least-privilege app role (db/roles.sql), if it exists already
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'srushti_app') then
    grant select, insert, update, delete on rate_limits to srushti_app;
    drop policy if exists app_all on rate_limits;
    create policy app_all on rate_limits for all to srushti_app using (true) with check (true);
  end if;
end $$;
