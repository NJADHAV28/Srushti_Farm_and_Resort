import { db } from '@/server/db';
import { notifyStatus } from '@/server/notify';
import { notificationsSchema } from '@/lib/validation';
import { handler, json, parseBody, requireAdmin } from '@/server/api';

export const dynamic = 'force-dynamic';

/** GET — where booking alerts go + which channels are set up (no secrets). */
export const GET = handler(async () => {
  await requireAdmin();
  return json(await notifyStatus());
});

/** PUT — owner alert email / WhatsApp number and which events send alerts. */
export const PUT = handler(async (req: Request) => {
  await requireAdmin();
  const value = await parseBody(req, notificationsSchema);
  const sql = db();
  await sql`insert into settings (key, value, updated_at) values ('notifications', ${sql.json(value)}, now())
            on conflict (key) do update set value = excluded.value, updated_at = now()`;
  return json(await notifyStatus());
});
