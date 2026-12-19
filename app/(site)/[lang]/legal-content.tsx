import { notFound } from 'next/navigation';
import { getSiteContent } from '@/server/data';
import { env } from '@/server/env';
import { isLocale } from '@/lib/i18n';
import { legalSections, type LegalKind } from '@/lib/legal';
import { LegalPage } from '@/components/legal/LegalPage';

/** Loads the current prices / policies / contact details and renders a legal page with them. */
export async function LegalRoute({ kind, params }: { kind: LegalKind; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { settings } = await getSiteContent();
  return <LegalPage kind={kind} lang={lang} sections={legalSections(kind, { settings, holdMinutes: env.holdMinutes })} />;
}
