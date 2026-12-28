import { z } from 'zod';
import { db } from '@/server/db';
import { getBooking, recordPayment } from '@/server/bookings';
import { loadSettings } from '@/server/data';
import { sendBookingPaidEmails, sendCancellationEmail } from '@/server/email';
import { formatINR } from '@/lib/pricing';
import { bookingActionSchema } from '@/lib/validation';
import { handler, HttpError, json, parseBody, requireAdmin } from '@/server/api';

export const dynamic = 'force-dynamic';

const stamp = (admin: string, text: string) => `[${new Date().toISOString().slice(0, 16).replace('T', ' ')} ${admin}] ${text}`;

/** PATCH /api/admin/bookings/:id { action, method?, note? } */
export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const id = z.uuid().parse((await params).id);
  const { action, method, note } = await parseBody(req, bookingActionSchema);
  const b = await getBooking(id);
  if (!b) throw new HttpError(404, 'Booking not found');
  const sql = db();
  const log = (text: string) =>
    sql`update bookings set admin_notes = concat_ws(E'\n', admin_notes, ${stamp(admin.username, text)}::text) where id = ${id}`;

  // Status changes below only apply if the booking is still as we just read it (two admins, or the guest, at once).
  const changed = () => new HttpError(409, 'This booking was changed a moment ago. Reopen it and try again.');

  switch (action) {
    case 'verify_upi': {
      if (b.status !== 'pending_verification') throw new HttpError(409, 'Only bookings awaiting UPI verification can be verified');
      const r = await recordPayment(id, { method: 'upi', kind: 'advance', upiVerified: true });
      if (r.conflict) throw new HttpError(409, 'Those dates are now taken by another booking — refund required');
      if (!r.booking) throw changed();
      await log(`UPI advance ${formatINR(b.advanceAmount)} verified (UTR ${b.upiUtr})`);
      if (r.booking) await sendBookingPaidEmails(r.booking, (await loadSettings()).contact);
      break;
    }
    case 'reject_upi': {
      if (b.status !== 'pending_verification') throw new HttpError(409, 'Booking is not awaiting UPI verification');
      // Give the guest 24h to pay again; the dates stay held meanwhile.
      const rows = await sql`update bookings set status = 'pending_payment', upi_utr = null, hold_expires_at = now() + interval '24 hours'
                             where id = ${id} and status = ${b.status} returning id`;
      if (!rows.length) throw changed();
      await log(`UPI UTR ${b.upiUtr} rejected — payment not found`);
      break;
    }
    case 'mark_advance_paid': {
      if (!['pending_payment', 'pending_verification', 'expired'].includes(b.status)) throw new HttpError(409, 'The advance is already recorded or the booking is cancelled');
      const r = await recordPayment(id, { method, kind: 'advance' });
      if (r.conflict) throw new HttpError(409, 'Those dates are now taken by another booking');
      if (!r.booking) throw changed();
      await log(`Advance ${formatINR(b.advanceAmount)} received by ${method}`);
      if (r.booking) await sendBookingPaidEmails(r.booking, (await loadSettings()).contact);
      break;
    }
    case 'mark_fully_paid': {
      if (b.status === 'cancelled') throw new HttpError(409, 'Booking is cancelled');
      const r = await recordPayment(id, { method, kind: 'full' });
      if (r.conflict) throw new HttpError(409, 'Those dates are now taken by another booking');
      if (!r.booking) throw changed();
      await log(`Fully paid — balance ${formatINR(b.totalAmount - b.amountPaid)} received by ${method}`);
      break;
    }
    case 'confirm': {
      if (!['paid', 'pending_verification', 'pending_payment'].includes(b.status)) throw new HttpError(409, `Cannot confirm a ${b.status} booking`);
      const rows = await sql`update bookings set status = 'confirmed', hold_expires_at = null where id = ${id} and status = ${b.status} returning id`;
      if (!rows.length) throw changed();
      await log('Booking confirmed');
      break;
    }
    case 'cancel': {
      if (b.status === 'cancelled') throw new HttpError(409, 'Already cancelled');
      const rows = await sql`update bookings set status = 'cancelled', hold_expires_at = null where id = ${id} and status = ${b.status} returning id`;
      if (!rows.length) throw changed();
      await log(`Cancelled${note ? `: ${note}` : ''}`);
      const fresh = await getBooking(id);
      if (fresh && b.status !== 'expired' && fresh.email) await sendCancellationEmail(fresh);
      break;
    }
    case 'note': {
      if (!note) throw new HttpError(422, 'Note is empty');
      await log(note);
      break;
    }
  }
  return json({ booking: await getBooking(id) });
});
