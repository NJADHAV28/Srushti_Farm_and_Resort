import type { Metadata } from 'next';
import { hasDb } from '@/server/db';
import { getAdminFromCookies } from '@/server/auth/admin';
import { AdminLogin } from '@/components/admin/AdminLogin';
import { AdminApp } from '@/components/admin/AdminApp';

/**
 * Internal admin route. Reachable ONLY through the secret ADMIN_PATH (rewritten by middleware);
 * requesting /sfr-console directly returns 404.
 */
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Console',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default async function AdminPage() {
  if (!hasDb()) {
    return (
      <main className="grid min-h-screen place-items-center p-6 text-center">
        <p className="max-w-md text-muted">The database is not configured. Set <code>DATABASE_URL</code> and run <code>npm run db:seed</code>.</p>
      </main>
    );
  }
  const admin = await getAdminFromCookies().catch(() => null);
  return admin ? <AdminApp username={admin.username} /> : <AdminLogin />;
}
