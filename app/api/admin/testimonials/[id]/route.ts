import { z } from 'zod';
import { db } from '@/server/db';
import { handler, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = z.uuid().parse((await params).id);
  const { published } = await parseBody(req, z.object({ published: z.boolean() }));
  await db()`update testimonials set published = ${published}, reviewed_at = now() where id = ${id}`;
  revalidateSite();
  return json({ ok: true });
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = z.uuid().parse((await params).id);
  await db()`delete from testimonials where id = ${id}`;
  revalidateSite();
  return json({ ok: true });
});
