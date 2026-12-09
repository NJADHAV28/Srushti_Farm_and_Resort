import { z } from 'zod';
import { db } from '@/server/db';
import { deleteByPublicUrl } from '@/server/storage';
import { menuItemSchema } from '@/lib/validation';
import { handler, HttpError, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handler(async (req: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = z.uuid().parse((await params).id);
  const m = await parseBody(req, menuItemSchema);
  const rows = await db()`
    update menu_items set name = ${m.name}, name_mr = ${m.nameMr || null}, description = ${m.description || null},
      description_mr = ${m.descriptionMr || null}, category = ${m.category},
      price = ${m.price}, is_veg = ${m.isVeg}, image_url = ${m.imageUrl || null}, available = ${m.available}, sort = ${m.sort}
    where id = ${id} returning id`;
  if (!rows.length) throw new HttpError(404, 'Menu item not found');
  revalidateSite();
  return json({ ok: true });
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = z.uuid().parse((await params).id);
  const [row] = await db()<{ imageUrl: string | null }[]>`delete from menu_items where id = ${id} returning image_url as "imageUrl"`;
  if (row?.imageUrl) await deleteByPublicUrl(row.imageUrl);
  revalidateSite();
  return json({ ok: true });
});
