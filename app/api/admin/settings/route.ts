import { db } from '@/server/db';
import { loadSettings } from '@/server/data';
import { settingsUpdateSchema } from '@/lib/validation';
import { handler, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

export const dynamic = 'force-dynamic';

export const GET = handler(async () => {
  await requireAdmin();
  return json({ settings: await loadSettings() });
});

/** PUT { pricing?, addons?, contact?, policies? } — each provided section replaces the stored one. */
export const PUT = handler(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, settingsUpdateSchema);
  const sql = db();
  await sql.begin(async (tx) => {
    for (const [key, value] of Object.entries(body)) {
      if (value === undefined) continue;
      await tx`insert into settings (key, value, updated_at) values (${key}, ${tx.json(value as never)}, now())
               on conflict (key) do update set value = excluded.value, updated_at = now()`;
    }
  });
  revalidateSite();
  return json({ settings: await loadSettings() });
});
