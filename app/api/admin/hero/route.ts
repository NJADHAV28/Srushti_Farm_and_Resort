import { db } from '@/server/db';
import { heroSchema } from '@/lib/validation';
import { handler, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

/** PUT { videoMp4, videoWebm?, videoMobileMp4?, poster } — replace the hero background video. */
export const PUT = handler(async (req: Request) => {
  await requireAdmin();
  const hero = await parseBody(req, heroSchema);
  const sql = db();
  await sql`insert into settings (key, value) values ('hero', ${sql.json(hero)})
            on conflict (key) do update set value = excluded.value, updated_at = now()`;
  revalidateSite();
  return json({ hero });
});
