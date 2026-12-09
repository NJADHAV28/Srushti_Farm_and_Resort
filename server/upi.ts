import 'server-only';

/**
 * UPI deep link (NPCI "upi://pay" spec). Opens GPay / PhonePe / Paytm / BHIM on phones,
 * and is encoded into a QR code for desktop users.
 */
export function buildUpiLink(opts: { upiId: string; payeeName: string; amount: number; bookingCode: string }): string {
  const params = new URLSearchParams({
    pa: opts.upiId,
    pn: opts.payeeName,
    am: opts.amount.toFixed(2),
    cu: 'INR',
    tn: opts.bookingCode,
    tr: opts.bookingCode,
  });
  // URLSearchParams encodes spaces as "+", UPI apps expect %20
  return `upi://pay?${params.toString().replace(/\+/g, '%20')}`;
}
