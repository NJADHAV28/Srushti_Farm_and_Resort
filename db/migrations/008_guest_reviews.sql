-- 008 · Guests can leave a review on the website (/review).
-- They are saved unpublished; the owner publishes them in Admin → Reviews.
alter table testimonials add column if not exists source text not null default 'admin';
alter table testimonials add column if not exists consent_at timestamptz;   -- guest agreed to publication
alter table testimonials add column if not exists reviewed_at timestamptz;  -- owner published / hid it
do $$ begin
  alter table testimonials add constraint testimonials_source_check check (source in ('admin', 'website'));
exception when duplicate_object then null; end $$;
