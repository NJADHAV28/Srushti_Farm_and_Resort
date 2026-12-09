import { findConflicts } from '@/server/bookings';
import { nightsBetween } from '@/lib/dates';
import { slotCheckSchema } from '@/lib/validation';
import { handler, json, requireAdmin } from '@/server/api';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/slot-check?from=YYYY-MM-DD&to=YYYY-MM-DD
 * "Is this period free?" — lists every online/offline booking and blocked night that overlaps it.
 */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const { from, to } = slotCheckSchema.parse(Object.fromEntries(new URL(req.url).searchParams));
  const conflicts = await findConflicts(from, to);
  return json({ from, to, nights: nightsBetween(from, to), available: conflicts.length === 0, conflicts });
});
