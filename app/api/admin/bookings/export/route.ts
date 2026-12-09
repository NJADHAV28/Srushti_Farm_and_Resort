import { handler, requireAdmin } from '@/server/api';
import { filterSchema, queryBookings } from '@/server/admin-queries';

export const dynamic = 'force-dynamic';

const cell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  // Neutralise spreadsheet formula injection and quote everything.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** GET /api/admin/bookings/export → CSV of the filtered bookings. */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const params = filterSchema.parse({ ...Object.fromEntries(new URL(req.url).searchParams), limit: 5000 });
  const rows = await queryBookings(params);
  const header = ['Booking ID', 'Status', 'Name', 'Phone', 'Email', 'Check-in', 'Check-out', 'Nights', 'Guests',
    'Stay amount', 'Add-ons', 'Add-ons amount', 'Total', 'Advance', 'Paid', 'Balance', 'Source', 'Payment method', 'UPI UTR', 'Paid at', 'Created at', 'Special requests', 'Admin notes'];
  const lines = rows.map((b) => [
    b.bookingCode, b.status, b.name, b.phone, b.email, b.checkIn, b.checkOut, b.nights, b.guests, b.roomAmount,
    b.addons.map((a) => a.label).join('; '), b.addonsAmount, b.totalAmount, b.advanceAmount, b.amountPaid, b.totalAmount - b.amountPaid, b.source, b.paymentMethod, b.upiUtr,
    b.paidAt ? new Date(b.paidAt).toISOString() : '', new Date(b.createdAt).toISOString(), b.specialRequests, b.adminNotes,
  ].map(cell).join(','));
  const csv = '﻿' + [header.map(cell).join(','), ...lines].join('\r\n');
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="srushti-bookings-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
});
