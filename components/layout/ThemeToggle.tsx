'use client';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useLang } from '@/components/i18n/I18nProvider';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const lang = useLang();
  const [theme, setTheme] = useState<'light' | 'dark' | null>(null);
  useEffect(() => setTheme((document.documentElement.dataset.theme as 'light' | 'dark') ?? 'light'), []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('sfr-theme', next);
    } catch {}
    setTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={`grid h-10 w-10 place-items-center rounded-full transition hover:bg-[color-mix(in_srgb,currentColor_10%,transparent)] ${className}`}
      aria-label={lang === 'mr' ? (theme === 'dark' ? 'लाइट मोड' : 'डार्क मोड') : theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={lang === 'mr' ? 'लाइट / डार्क मोड' : 'Toggle light / dark'}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="h-[18px] w-[18px]" />
    </button>
  );
}
