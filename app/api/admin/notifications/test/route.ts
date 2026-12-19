import { notifyOwner } from '@/server/notify';
import { addDays, todayIST } from '@/lib/dates';
import { handler, json, rateLimitDb, requireAdmin } from '@/server/api';
import type { BookingRow } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** POST — sends a clearly-labelled TEST alert to the configured email + WhatsApp (nothing is saved). */
export const POST = handler(async () => {
  const admin = await requireAdmin();
  await rateLimitDb(`testalert:${admin.id}`, 5, 10 * 60_000);
  const today = todayIST();
  const sample: BookingRow = {
    id: '00000000-0000-0000-0000-000000000000',
    bookingCode: 'SFR-TEST00',
    name: 'Test Guest (sample)',
    phone: '+919876543210',
    email: 'guest@example.com',
    checkIn: addDays(today, 7),
    checkOut: addDays(today, 9),
    nights: 2,
    guests: 12,
    roomAmount: 14600,
    addons: [{ id: 'breakfast', label: 'Breakfast (per person / morning)', pricePerPerson: 150, amount: 3600 }],
    addonsAmount: 3600,
    totalAmount: 18200,
    advanceAmount: 1000,
    amountPaid: 0,
    source: 'online',
    specialRequests: 'This is a TEST alert from the admin panel — no booking was made.',
    status: 'pending_payment',
    paymentMethod: null,
    upiUtr: null,
    upiVerifiedAt: null,
    paidAt: null,
    holdExpiresAt: null,
    adminNotes: null,
    createdAt: new Date().toISOString(),
  };
  return json(await notifyOwner('test', sample));
});
