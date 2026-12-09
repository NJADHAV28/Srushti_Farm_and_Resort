import { z } from 'zod';
import { db } from '@/server/db';
import { deleteByPublicUrl } from '@/server/storage';
import { galleryItemSchema } from '@/lib/validation';
import { handler, HttpError, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

type Ctx = { params: Promise<{ id: string }> };

/** PUT — edit alt/category/sort or replace the photo (new url). The old uploaded file is removed. */
export const PUT = handler(async (req: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = z.uuid().parse((await params).id);
  const g = await parseBody(req, galleryItemSchema);
  const sql = db();
  const [old] = await sql<{ url: string }[]>`select url from gallery_images where id = ${id}`;
  if (!old) throw new HttpError(404, 'Photo not found');
  await sql`update gallery_images set url = ${g.url}, alt = ${g.alt}, alt_mr = ${g.altMr || null}, category = ${g.category},
              width = ${g.width ?? null}, height = ${g.height ?? null}, sort = ${g.sort} where id = ${id}`;
  if (old.url !== g.url) await deleteByPublicUrl(old.url);
  revalidateSite();
  return json({ ok: true });
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = z.uuid().parse((await params).id);
  const [row] = await db()<{ url: string }[]>`delete from gallery_images where id = ${id} returning url`;
  if (row) await deleteByPublicUrl(row.url);
  revalidateSite();
  return json({ ok: true });
});
