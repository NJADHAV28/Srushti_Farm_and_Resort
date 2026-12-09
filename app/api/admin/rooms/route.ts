import { loadRooms } from '@/server/data';
import { handler, json, requireAdmin } from '@/server/api';

export const dynamic = 'force-dynamic';

export const GET = handler(async () => {
  await requireAdmin();
  return json({ rooms: await loadRooms(true) });
});
