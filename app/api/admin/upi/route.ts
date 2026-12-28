import { after } from 'next/server';
import QRCode from 'qrcode';
import { db } from '@/server/db';
import { notifyUpiChanged } from '@/server/notify';
import { buildUpiLink, loadUpiSettings } from '@/server/upi';
import { upiSettingsSchema } from '@/lib/validation';
import { confirmPassword, handler, json, parseBody, requireAdmin } from '@/server/api';

export const dynamic = 'force-dynamic';

/** Current UPI details plus a QR code (no amount) the owner can scan to check whose account it is. */
async function current() {
  const upi = await loadUpiSettings();
  const qr = upi.upiId ? await QRCode.toString(buildUpiLink(upi), { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }) : null;
  return { ...upi, qrSvg: qr && `data:image/svg+xml;base64,${Buffer.from(qr).toString('base64')}` };
}

export const GET = handler(async () => {
  await requireAdmin();
  return json(await current());
});

/** PUT { upiId, payeeName, password }: the password is asked again because this decides where guests' money goes. */
export const PUT = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const { upiId, payeeName, password } = await parseBody(req, upiSettingsSchema);
  await confirmPassword(admin, password);
  const before = await loadUpiSettings();
  const sql = db();
  await sql`insert into settings (key, value, updated_at) values ('upi', ${sql.json({ upiId, payeeName })}, now())
            on conflict (key) do update set value = excluded.value, updated_at = now()`;
  if (before.upiId !== upiId) after(() => notifyUpiChanged({ from: before.upiId, to: upiId, payeeName, by: admin.username }));
  return json(await current());
});
