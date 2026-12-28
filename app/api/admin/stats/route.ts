import { db } from '@/server/db';
import { expireStaleHolds } from '@/server/bookings';
import { todayIST } from '@/lib/dates';
import { handler, json, requireAdmin } from '@/server/api';

export const dynamic = 'force-dynamic';

/** GET /api/admin/stats — revenue & occupancy for the dashboard charts. */
export const GET = handler(async () => {
  await requireAdmin();
  const sql = db();
  await expireStaleHolds(sql);
  const today = todayIST();

  const revenueDailyQ = sql<{ date: string; amount: number }[]>`
    select to_char(d, 'YYYY-MM-DD') as date, coalesce(sum(b.amount_paid), 0)::int as amount
    from generate_series(${today}::date - 29, ${today}::date, interval '1 day') d
    left join bookings b on b.status in ('paid','confirmed')
      and (b.paid_at at time zone 'Asia/Kolkata')::date = d::date
    group by d order by d`;

  const revenueMonthlyQ = sql<{ month: string; amount: number }[]>`
    select to_char(m, 'YYYY-MM') as month, coalesce(sum(b.amount_paid), 0)::int as amount
    from generate_series(date_trunc('month', ${today}::date) - interval '11 months', date_trunc('month', ${today}::date), interval '1 month') m
    left join bookings b on b.status in ('paid','confirmed')
      and date_trunc('month', b.paid_at at time zone 'Asia/Kolkata') = m
    group by m order by m`;

  // Occupancy: share of nights in each month taken by a paid / confirmed stay.
  const occupancyMonthlyQ = sql<{ month: string; booked: number; pending: number; days: number }[]>`
    with months as (
      select m::date as start, (m + interval '1 month')::date as stop
      from generate_series(date_trunc('month', ${today}::date) - interval '5 months',
                           date_trunc('month', ${today}::date) + interval '6 months', interval '1 month') m
    ), nights as (
      select d::date as day, b.status
      from bookings b, generate_series(b.check_in, b.check_out - 1, interval '1 day') d
      where b.status in ('paid','confirmed','pending_verification')
    )
    select to_char(start, 'YYYY-MM') as month,
           count(*) filter (where n.status in ('paid','confirmed'))::int as booked,
           count(*) filter (where n.status = 'pending_verification')::int as pending,
           (stop - start)::int as days
    from months left join nights n on n.day >= start and n.day < stop
    group by start, stop order by start`;

  const occupancyDailyQ = sql<{ date: string; state: 'booked' | 'pending' | 'blocked' | 'free' }[]>`
    select to_char(d, 'YYYY-MM-DD') as date,
      case
        when exists (select 1 from bookings b where b.status in ('paid','confirmed') and b.stay @> d::date) then 'booked'
        when exists (select 1 from bookings b where b.status in ('pending_verification','pending_payment') and b.stay @> d::date) then 'pending'
        when exists (select 1 from blocked_dates x where x.day = d::date) then 'blocked'
        else 'free' end as state
    from generate_series(${today}::date, ${today}::date + 59, interval '1 day') d order by d`;

  const kpiQ = sql<{
    revenueThisMonth: number; revenue12m: number; upcomingStays: number; pendingVerification: number; pendingPayment: number; totalBookings: number; newReviews: number;
  }[]>`
    select
      coalesce(sum(amount_paid) filter (where status in ('paid','confirmed') and date_trunc('month', paid_at at time zone 'Asia/Kolkata') = date_trunc('month', ${today}::date)), 0)::int as "revenueThisMonth",
      coalesce(sum(amount_paid) filter (where status in ('paid','confirmed') and paid_at > now() - interval '12 months'), 0)::int as "revenue12m",
      count(*) filter (where status in ('paid','confirmed') and check_in >= ${today}::date)::int as "upcomingStays",
      count(*) filter (where status = 'pending_verification')::int as "pendingVerification",
      count(*) filter (where status = 'pending_payment')::int as "pendingPayment",
      count(*) filter (where status in ('paid','confirmed'))::int as "totalBookings",
      (select count(*) from testimonials where source = 'website' and reviewed_at is null)::int as "newReviews"
    from bookings`;

  // Sent together: the database can be ~100 ms away, so waiting for each in turn made this page slow.
  const [revenueDaily, revenueMonthly, occupancyMonthly, occupancyDaily, [kpi]] = await Promise.all([revenueDailyQ, revenueMonthlyQ, occupancyMonthlyQ, occupancyDailyQ, kpiQ]);

  const thisMonth = occupancyMonthly.find((m) => m.month === today.slice(0, 7));
  return json({
    kpi: { ...kpi, occupancyThisMonth: thisMonth ? Math.round((thisMonth.booked / thisMonth.days) * 100) : 0 },
    revenueDaily,
    revenueMonthly,
    occupancyMonthly,
    occupancyDaily,
  });
});
