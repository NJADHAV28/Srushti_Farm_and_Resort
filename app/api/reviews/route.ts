import { after } from 'next/server';
import { db } from '@/server/db';
import { notifyNewReview } from '@/server/notify';
import { guestReviewSchema } from '@/lib/validation';
import { clientIp, handler, HttpError, json, parseBody, rateLimitDb } from '@/server/api';

export const dynamic = 'force-dynamic';

/** POST: a guest's review from /review. Saved unpublished until the owner publishes it. */
export const POST = handler(async (req: Request) => {
  const input = await parseBody(req, guestReviewSchema);
  if (input.website) throw new HttpError(400, 'Invalid submission');
  // Several guests may share the farm's Wi-Fi, so allow a few per address; the second limit stops floods.
  await rateLimitDb(`review:${clientIp(req)}`, 10, 60 * 60_000);
  await rateLimitDb('review:all', 60, 24 * 60 * 60_000);
  await db()`
    insert into testimonials (guest_name, location, rating, body, published, source, consent_at)
    values (${input.guestName}, ${input.location || null}, ${input.rating}, ${input.body}, false, 'website', now())`;
  after(() => notifyNewReview({ name: input.guestName, rating: input.rating, body: input.body }));
  return json({ ok: true }, 201);
});
