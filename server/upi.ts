import 'server-only';
import { db } from '@/server/db';
import { env } from '@/server/env';

export type UpiSettings = { upiId: string; payeeName: string; source: 'admin' | 'env' | 'none' };

/**
 * Where guests pay the advance: the UPI ID saved in Admin → Prices & info, otherwise UPI_ID from the
 * environment. Throws when the database cannot be read, so guests are never shown an old UPI ID.
 */
export async function loadUpiSettings(): Promise<UpiSettings> {
  const [row] = await db()<{ value: { upiId?: string; payeeName?: string } }[]>`select value from settings where key = 'upi'`;
  if (row?.value?.upiId) return { upiId: row.value.upiId, payeeName: row.value.payeeName || env.upiPayeeName, source: 'admin' };
  return { upiId: env.upiId, payeeName: env.upiPayeeName, source: env.upiId ? 'env' : 'none' };
}

/**
 * UPI deep link (NPCI "upi://pay" spec). Opens GPay / PhonePe / Paytm / BHIM on phones,
 * and is encoded into a QR code for desktop users.
 */
export function buildUpiLink(opts: { upiId: string; payeeName: string; amount?: number; bookingCode?: string }): string {
  const params = new URLSearchParams({
    pa: opts.upiId,
    pn: opts.payeeName,
    ...(opts.amount ? { am: opts.amount.toFixed(2) } : {}),
    cu: 'INR',
    ...(opts.bookingCode ? { tn: opts.bookingCode, tr: opts.bookingCode } : {}),
  });
  // URLSearchParams encodes spaces as "+", UPI apps expect %20
  return `upi://pay?${params.toString().replace(/\+/g, '%20')}`;
}
