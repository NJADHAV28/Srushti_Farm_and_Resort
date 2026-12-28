-- 007 · Lock down the last table that Supabase's public API could reach
-- (schema_migrations holds only file names, but nobody outside should read or change it).
-- The migration script connects as the table owner, which row level security does not affect.
alter table schema_migrations enable row level security;
