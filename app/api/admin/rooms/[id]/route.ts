import { z } from 'zod';
import { db } from '@/server/db';
import { roomUpdateSchema } from '@/lib/validation';
import { handler, HttpError, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

/** PUT — edit a 3D-tour panel (name, copy, amenities, photo). */
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const id = z.uuid().parse((await params).id);
  const r = await parseBody(req, roomUpdateSchema);
  const sql = db();
  const rows = await sql`
    update rooms set name = ${r.name}, name_mr = ${r.nameMr || null}, tagline = ${r.tagline || null},
      tagline_mr = ${r.taglineMr || null}, description = ${r.description}, description_mr = ${r.descriptionMr || null},
      amenities = ${sql.array(r.amenities)}, image_url = ${r.imageUrl}, image_alt = ${r.imageAlt}, sort = ${r.sort}, active = ${r.active}
    where id = ${id} returning id`;
  if (!rows.length) throw new HttpError(404, 'Room not found');
  revalidateSite();
  return json({ ok: true });
});
