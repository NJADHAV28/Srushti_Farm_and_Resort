-- ════════════════════════════════════════════════════════════════════
-- 003 · UPI advance payments + offline bookings
--   • Online bookings pay an advance (default ₹1,000) by UPI; the balance is paid at check-in.
--   • The admin can add offline (phone / walk-in) bookings. They live in the same table, so the
--     EXCLUDE constraint prevents any collision between online and offline bookings.
-- ════════════════════════════════════════════════════════════════════

alter table bookings add column if not exists advance_amount int not null default 0 check (advance_amount >= 0);
alter table bookings add column if not exists amount_paid    int not null default 0 check (amount_paid >= 0);
alter table bookings add column if not exists source         text not null default 'online';

do $$ begin
  alter table bookings add constraint bookings_source_check check (source in ('online', 'offline'));
exception when duplicate_object then null; end $$;

-- Payment methods: UPI (online), cash / bank transfer (offline). 'razorpay' kept only for old rows.
alter table bookings drop constraint if exists bookings_payment_method_check;
alter table bookings add constraint bookings_payment_method_check
  check (payment_method in ('upi', 'cash', 'bank', 'razorpay'));

-- Existing paid bookings were paid in full.
update bookings set amount_paid = total_amount where status in ('paid', 'confirmed') and amount_paid = 0;

create index if not exists bookings_source_idx on bookings (source);

-- Default advance for online bookings (editable in Admin → Prices & info).
update settings set value = value || '{"advanceAmount": 1000}'::jsonb
where key = 'pricing' and not (value ? 'advanceAmount');
