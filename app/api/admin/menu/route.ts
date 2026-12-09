import { db } from '@/server/db';
import { loadMenu } from '@/server/data';
import { menuItemSchema } from '@/lib/validation';
import { handler, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

export const dynamic = 'force-dynamic';

export const GET = handler(async () => {
  await requireAdmin();
  return json({ items: await loadMenu(true) });
});

export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const m = await parseBody(req, menuItemSchema);
  const [item] = await db()`
    insert into menu_items (name, name_mr, description, description_mr, category, price, is_veg, image_url, available, sort)
    values (${m.name}, ${m.nameMr || null}, ${m.description || null}, ${m.descriptionMr || null}, ${m.category}, ${m.price}, ${m.isVeg}, ${m.imageUrl || null}, ${m.available}, ${m.sort})
    returning id`;
  revalidateSite();
  return json({ id: item.id }, 201);
});
