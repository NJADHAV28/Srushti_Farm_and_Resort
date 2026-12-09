import { db } from '@/server/db';
import { loadGallery } from '@/server/data';
import { galleryItemSchema } from '@/lib/validation';
import { handler, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

export const dynamic = 'force-dynamic';

export const GET = handler(async () => {
  await requireAdmin();
  return json({ images: await loadGallery() });
});

export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const g = await parseBody(req, galleryItemSchema);
  const [row] = await db()`
    insert into gallery_images (url, alt, alt_mr, category, width, height, sort)
    values (${g.url}, ${g.alt}, ${g.altMr || null}, ${g.category}, ${g.width ?? null}, ${g.height ?? null}, ${g.sort})
    returning id`;
  revalidateSite();
  return json({ id: row.id }, 201);
});
