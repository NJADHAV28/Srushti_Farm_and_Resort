import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary, isLocale, localePath, type Locale } from '@/lib/i18n';
import { LEGAL_UPDATED, type LegalKind, type LegalSection } from '@/lib/legal';
import { SITE } from '@/lib/content';

export const LEGAL_PATHS: Record<LegalKind, string> = { privacy: '/privacy', terms: '/terms', cookies: '/cookies' };

export async function legalMetadata(kind: LegalKind, params: Promise<{ lang: string }>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang).legal;
  const path = LEGAL_PATHS[kind];
  return {
    title: { absolute: `${t[kind]} · ${SITE.name}` },
    alternates: { canonical: localePath(lang, path), languages: { en: path, mr: `/mr${path}` } },
  };
}

/** Privacy Policy / Terms of Service / Cookie Policy page (English text; Marathi pages add a note). */
export function LegalPage({ kind, lang, sections }: { kind: LegalKind; lang: Locale; sections: LegalSection[] }) {
  const t = getDictionary(lang).legal;
  const others = (Object.keys(LEGAL_PATHS) as LegalKind[]).filter((k) => k !== kind);

  return (
    <article className="container-x max-w-3xl py-14 sm:py-20">
      <h1 className="h-display text-4xl sm:text-5xl">{t[kind]}</h1>
      <p className="mt-3 text-sm text-muted">
        {t.updated}: {LEGAL_UPDATED}
      </p>
      {t.englishOnly && (
        <p lang="mr" className="mt-6 rounded-xl border border-line/20 bg-paper p-4 text-sm">{t.englishOnly}</p>
      )}
      <div lang="en" className="mt-10 space-y-10">
        {sections.map((s, i) => (
          <section key={s.h} aria-labelledby={`legal-${i}`}>
            <h2 id={`legal-${i}`} className="font-serif text-2xl">{s.h}</h2>
            <div className="mt-3 space-y-3 leading-relaxed text-ink/90">
              {s.p.map((para, j) =>
                Array.isArray(para) ? (
                  <ul key={j} className="list-disc space-y-1.5 pl-6">
                    {para.map((li) => <li key={li}>{li}</li>)}
                  </ul>
                ) : (
                  <p key={j}>{para}</p>
                ),
              )}
            </div>
          </section>
        ))}
      </div>
      <nav aria-label={t[kind]} className="mt-14 flex flex-wrap gap-x-6 gap-y-2 border-t border-line/15 pt-6 text-sm font-semibold">
        {others.map((k) => (
          <Link key={k} href={localePath(lang, LEGAL_PATHS[k])} className="underline underline-offset-2">{t[k]}</Link>
        ))}
        <Link href={localePath(lang, '/')} className="underline underline-offset-2">{t.backHome}</Link>
      </nav>
    </article>
  );
}
