-- ════════════════════════════════════════════════════════════════════
-- Srushti Farm & Resort — initial schema (PostgreSQL 14+ / Supabase)
-- Run with:  npm run db:migrate
-- ════════════════════════════════════════════════════════════════════

create extension if not exists btree_gist;   -- needed for the double-booking EXCLUDE constraint
-- gen_random_uuid() is built into PostgreSQL 13+ (Supabase runs 15+), no pgcrypto needed.

-- ── Key/value site settings (prices, contact info, policies, hero media) ──
create table if not exists settings (
  key         text primary key,
  value       jsonb       not null,
  updated_at  timestamptz not null default now()
);

-- ── Bookings ────────────────────────────────────────────────────────
-- The whole farmhouse is rented to one party per night, so two active
-- bookings must never overlap. This is enforced by the database itself
-- (EXCLUDE constraint) in addition to the server-side availability check.
do $$ begin
  create type booking_status as enum (
    'pending_payment',       -- created, waiting for Razorpay / UPI (holds the dates for a short time)
    'pending_verification',  -- guest submitted a UPI UTR, admin must verify
    'paid',                  -- payment verified (Razorpay signature or admin-verified UTR)
    'confirmed',             -- admin confirmed the stay
    'cancelled',
    'expired'                -- payment hold timed out
  );
exception when duplicate_object then null; end $$;

create table if not exists bookings (
  id                   uuid primary key default gen_random_uuid(),
  booking_code         text        not null unique,             -- human friendly, e.g. SFR-7K3M9Q
  name                 text        not null,
  phone                text        not null,                    -- E.164, +91XXXXXXXXXX
  email                text        not null,
  check_in             date        not null,
  check_out            date        not null,
  nights               int         not null check (nights between 1 and 30),
  guests               int         not null check (guests between 1 and 200),
  stay                 daterange   generated always as (daterange(check_in, check_out, '[)')) stored,
  room_amount          int         not null check (room_amount >= 0),   -- whole rupees
  addons               jsonb       not null default '[]'::jsonb,        -- [{id,label,pricePerPerson,amount}]
  addons_amount        int         not null default 0 check (addons_amount >= 0),
  total_amount         int         not null check (total_amount >= 0),
  special_requests     text,
  status               booking_status not null default 'pending_payment',
  payment_method       text        check (payment_method in ('razorpay','upi','cash')),
  razorpay_order_id    text        unique,
  razorpay_payment_id  text        unique,
  upi_utr              text        unique,
  upi_verified_at      timestamptz,
  paid_at              timestamptz,
  hold_expires_at      timestamptz,
  admin_notes          text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (check_out > check_in)
);

-- Hard guarantee against double-booking: no two "live" bookings may share a night.
do $$ begin
  alter table bookings add constraint bookings_no_overlap
    exclude using gist (stay with &&)
    where (status in ('pending_payment','pending_verification','paid','confirmed'));
exception when duplicate_object or duplicate_table then null; end $$;

create index if not exists bookings_check_in_idx on bookings (check_in);
create index if not exists bookings_status_idx   on bookings (status);
create index if not exists bookings_created_idx  on bookings (created_at desc);

-- ── Dates blocked manually by the admin (maintenance, private use…) ──
create table if not exists blocked_dates (
  day         date primary key,
  reason      text,
  created_at  timestamptz not null default now()
);

-- ── Dinner / breakfast menu ─────────────────────────────────────────
create table if not exists menu_items (
  id           uuid primary key default gen_random_uuid(),
  name         text    not null,
  description  text,
  category     text    not null check (category in ('starters','main_course','breads','desserts','beverages','breakfast')),
  price        int     not null check (price >= 0),
  is_veg       boolean not null default true,
  image_url    text,
  available    boolean not null default true,
  sort         int     not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists menu_items_category_idx on menu_items (category, sort);

-- ── Spaces shown in the 3D room tour ────────────────────────────────
create table if not exists rooms (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  tagline      text,
  description  text not null,
  amenities    text[] not null default '{}',
  image_url    text not null,
  image_alt    text not null,
  sort         int  not null default 0,
  active       boolean not null default true
);

-- ── Photo gallery ───────────────────────────────────────────────────
create table if not exists gallery_images (
  id          uuid primary key default gen_random_uuid(),
  url         text not null,
  alt         text not null,
  category    text not null check (category in ('rooms','pool','lawn','dining','exterior')),
  width       int,
  height      int,
  sort        int  not null default 0,
  created_at  timestamptz not null default now()
);

-- ── Guest reviews (entered by admin; real reviews only) ─────────────
create table if not exists testimonials (
  id          uuid primary key default gen_random_uuid(),
  guest_name  text not null,
  location    text,
  rating      int  not null check (rating between 1 and 5),
  body        text not null,
  stay_date   date,
  published   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ── Admin auth ──────────────────────────────────────────────────────
create table if not exists admin_users (
  id             uuid primary key default gen_random_uuid(),
  username       text not null unique,
  password_hash  text not null,                -- bcrypt
  token_version  int  not null default 0,      -- bump to invalidate every existing session
  updated_at     timestamptz not null default now()
);

create table if not exists login_attempts (
  key           text primary key,              -- "ip:<addr>" and "user:<name>"
  failures      int  not null default 0,
  locked_until  timestamptz,
  last_attempt  timestamptz not null default now()
);

-- ── Razorpay webhook idempotency ────────────────────────────────────
create table if not exists payment_events (
  id           text primary key,               -- Razorpay event id (x-razorpay-event-id)
  event        text not null,
  payload      jsonb not null,
  received_at  timestamptz not null default now()
);

-- ── Keep updated_at fresh ───────────────────────────────────────────
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists bookings_touch on bookings;
create trigger bookings_touch before update on bookings for each row execute function touch_updated_at();
drop trigger if exists menu_items_touch on menu_items;
create trigger menu_items_touch before update on menu_items for each row execute function touch_updated_at();

-- ── Supabase: lock tables away from the public anon/authenticated API ──
-- All reads/writes go through Next.js API routes using the server-only DATABASE_URL.
do $$
declare t text;
begin
  foreach t in array array['settings','bookings','blocked_dates','menu_items','rooms','gallery_images',
                           'testimonials','admin_users','login_attempts','payment_events'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
