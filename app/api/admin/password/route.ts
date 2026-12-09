import { cookies } from 'next/headers';
import { findAdmin, setPassword, verifyPassword } from '@/server/auth/admin';
import { SESSION_COOKIE, sessionCookieOptions, signSession } from '@/server/auth/session';
import { passwordChangeSchema } from '@/lib/validation';
import { handler, HttpError, json, parseBody, requireAdmin } from '@/server/api';

/** POST /api/admin/password — change password (re-checks the current one). Signs out other sessions. */
export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, passwordChangeSchema);
  if (!(await verifyPassword(admin, body.current))) throw new HttpError(400, 'Current password is incorrect');
  await setPassword(admin.id, body.next);
  const fresh = await findAdmin(admin.username);
  (await cookies()).set(SESSION_COOKIE, await signSession({ sub: admin.username, ver: fresh!.tokenVersion }), sessionCookieOptions());
  return json({ ok: true });
});
