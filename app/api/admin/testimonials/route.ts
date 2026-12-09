import { db } from '@/server/db';
import { loadTestimonials } from '@/server/data';
import { testimonialSchema } from '@/lib/validation';
import { handler, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

export const dynamic = 'force-dynamic';

export const GET = handler(async () => {
  await requireAdmin();
  return json({ testimonials: await loadTestimonials(true) });
});

/** POST — add a REAL guest review (the public section stays hidden until at least one exists). */
export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const t = await parseBody(req, testimonialSchema);
  const [row] = await db()`
    insert into testimonials (guest_name, location, rating, body, body_mr, stay_date, published)
    values (${t.guestName}, ${t.location || null}, ${t.rating}, ${t.body}, ${t.bodyMr || null}, ${t.stayDate || null}::date, ${t.published})
    returning id`;
  revalidateSite();
  return json({ id: row.id }, 201);
});
