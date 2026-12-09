'use client';
import type { Room } from '@/lib/types';
import { localize } from '@/lib/i18n';
import { Icon } from '@/components/ui/Icon';
import Link from 'next/link';
import { useLang, useLocalePath, useT } from '@/components/i18n/I18nProvider';

export function RoomInfo({ room, index, total, compact = false }: { room: Room; index: number; total: number; compact?: boolean }) {
  const t = useT();
  const lang = useLang();
  const name = localize(room, 'name', lang);
  const lp = useLocalePath();
  return (
    <div className={compact ? '' : 'rounded-4xl bg-cream-50 p-6 text-wine-950 shadow-glass sm:p-7'}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-[11px] font-semibold uppercase tracking-widest2 text-coral-600">{localize(room, 'tagline', lang)}</p>
        <p className="font-serif text-sm tabular-nums opacity-60">
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </p>
      </div>
      <h3 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">{name}</h3>
      <p className="mt-3 text-sm leading-relaxed opacity-75 sm:text-[15px]">{localize(room, 'description', lang)}</p>
      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={t.nav.amenities}>
        {room.amenities.map((a) => (
          <li key={a} className="inline-flex items-center gap-1.5 rounded-full bg-blush-200/70 px-2.5 py-1 text-xs font-medium text-wine-900">
            <Icon name={a} className="h-3.5 w-3.5" /> {t.tour.amenities[a] ?? a}
          </li>
        ))}
      </ul>
      <Link href={`${lp('/book')}?room=${encodeURIComponent(name)}`} className="btn-primary group mt-5 !py-2.5 !pr-4">
        {t.tour.bookThis}
        <span className="btn-dot !-mr-2 !h-7 !w-7"><Icon name="arrow" className="h-3.5 w-3.5" /></span>
      </Link>
    </div>
  );
}
