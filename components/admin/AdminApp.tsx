'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Icon } from '@/components/ui/Icon';
import { api, inr } from './api';
import { BarChart, OccupancyStrip, chartVars } from './Charts';
import { ShareBookingLink } from './ShareBookingLink';

// Each tab downloads when it is first opened, so the panel itself opens quickly.
const loading = () => <p className="text-muted">Loading…</p>;
const BookingsTab = dynamic(() => import('./BookingsTab').then((m) => m.BookingsTab), { loading });
const CalendarTab = dynamic(() => import('./CalendarTab').then((m) => m.CalendarTab), { loading });
const SettingsTab = dynamic(() => import('./SettingsTab').then((m) => m.SettingsTab), { loading });
const AccountTab = dynamic(() => import('./SettingsTab').then((m) => m.AccountTab), { loading });
const MenuTab = dynamic(() => import('./MenuTab').then((m) => m.MenuTab), { loading });
const MediaTab = dynamic(() => import('./MediaTab').then((m) => m.MediaTab), { loading });
const ReviewsTab = dynamic(() => import('./ReviewsTab').then((m) => m.ReviewsTab), { loading });

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'star' },
  { id: 'bookings', label: 'Bookings', icon: 'users' },
  { id: 'calendar', label: 'Availability', icon: 'calendar' },
  { id: 'settings', label: 'Prices & info', icon: 'edit' },
  { id: 'menu', label: 'Menu', icon: 'dining' },
  { id: 'media', label: 'Photos & video', icon: 'photo' },
  { id: 'reviews', label: 'Reviews', icon: 'star' },
  { id: 'account', label: 'Account', icon: 'shield' },
] as const;
type TabId = (typeof TABS)[number]['id'];

type Stats = {
  kpi: { revenueThisMonth: number; revenue12m: number; upcomingStays: number; pendingVerification: number; pendingPayment: number; totalBookings: number; occupancyThisMonth: number; newReviews: number };
  revenueDaily: { date: string; amount: number }[];
  revenueMonthly: { month: string; amount: number }[];
  occupancyMonthly: { month: string; booked: number; pending: number; days: number }[];
  occupancyDaily: { date: string; state: 'booked' | 'pending' | 'blocked' | 'free' }[];
};

const monthLabel = (m: string) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const dayLabel = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function Overview({ go }: { go: (t: TabId) => void }) {
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    api<Stats>('/api/admin/stats').then(setS).catch((e) => setErr(e.message));
  }, []);
  if (err) return <p className="text-red-600">{err}</p>;
  if (!s) return <p className="text-muted">Loading…</p>;
  const k = s.kpi;
  const tiles = [
    { label: 'Revenue this month', value: inr(k.revenueThisMonth) },
    { label: 'Revenue · last 12 months', value: inr(k.revenue12m) },
    { label: 'Occupancy this month', value: `${k.occupancyThisMonth}%` },
    { label: 'Upcoming paid stays', value: String(k.upcomingStays) },
  ];
  return (
    <div className="space-y-6">
      <ShareBookingLink compact />
      {k.pendingVerification > 0 && (
        <button type="button" onClick={() => go('bookings')} className="flex w-full items-center gap-3 rounded-2xl border border-[#4a62c4]/40 bg-[#4a62c4]/10 p-4 text-left text-sm">
          <Icon name="qr" className="h-5 w-5 shrink-0" />
          <span><b>{k.pendingVerification}</b> UPI payment{k.pendingVerification > 1 ? 's' : ''} waiting for verification → open Bookings</span>
        </button>
      )}
      {k.newReviews > 0 && (
        <button type="button" onClick={() => go('reviews')} className="flex w-full items-center gap-3 rounded-2xl border border-coral-400/50 bg-coral-400/10 p-4 text-left text-sm">
          <Icon name="star" className="h-5 w-5 shrink-0" />
          <span><b>{k.newReviews}</b> new guest review{k.newReviews > 1 ? 's' : ''} to read → open Reviews</span>
        </button>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="card p-5">
            <p className="text-xs text-muted">{t.label}</p>
            <p className="mt-2 font-serif text-3xl tabular-nums">{t.value}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h3 className="font-semibold">Daily revenue · last 30 days</h3>
          <p className="mb-4 text-xs text-muted">By payment date, paid & confirmed bookings</p>
          <BarChart label="Daily revenue, last 30 days" data={s.revenueDaily.map((d) => ({ key: d.date, label: dayLabel(d.date), value: d.amount }))} format={inr} tickEvery={5} />
        </section>
        <section className="card p-5">
          <h3 className="font-semibold">Monthly revenue · last 12 months</h3>
          <p className="mb-4 text-xs text-muted">By payment date</p>
          <BarChart label="Monthly revenue, last 12 months" data={s.revenueMonthly.map((d) => ({ key: d.month, label: monthLabel(d.month), value: d.amount }))} format={inr} tickEvery={2} />
        </section>
        <section className="card p-5">
          <h3 className="font-semibold">Monthly occupancy</h3>
          <p className="mb-4 text-xs text-muted">Share of nights with a paid stay · 5 months back → 6 ahead</p>
          <BarChart
            label="Monthly occupancy percentage"
            max={100}
            data={s.occupancyMonthly.map((m) => ({ key: m.month, label: monthLabel(m.month), value: Math.round((m.booked / m.days) * 100) }))}
            format={(n) => `${n}% of nights`}
            tickEvery={2}
          />
        </section>
        <section className="card p-5">
          <h3 className="font-semibold">Daily occupancy · next 60 nights</h3>
          <p className="mb-4 text-xs text-muted">Hover a night for details</p>
          <OccupancyStrip days={s.occupancyDaily} />
        </section>
      </div>
    </div>
  );
}

export function AdminApp({ username }: { username: string }) {
  const [tab, setTab] = useState<TabId>('overview');
  useEffect(() => {
    const h = window.location.hash.slice(1) as TabId;
    if (TABS.some((t) => t.id === h)) setTab(h);
  }, []);
  const go = (t: TabId) => {
    setTab(t);
    history.replaceState(null, '', `#${t}`);
  };
  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.reload();
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <style>{chartVars}</style>
      <aside className="border-b border-ink/10 bg-surface lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between p-5">
          <div>
            <p className="font-serif text-2xl leading-none">Srushti</p>
            <p className="text-[10px] uppercase tracking-widest2 text-accent">Console</p>
          </div>
          <ThemeToggle />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible" aria-label="Admin sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => go(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${tab === t.id ? 'bg-forest-800 text-cream-50 dark:bg-cream-50 dark:text-charcoal-900' : 'hover:bg-ink/5'}`}
            >
              <Icon name={t.icon} className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </nav>
        <div className="hidden p-5 text-xs text-muted lg:absolute lg:bottom-0 lg:block">
          Signed in as <b>{username}</b>
          <button type="button" onClick={logout} className="mt-2 flex items-center gap-2 text-ink hover:text-accent">
            <Icon name="logout" className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="font-serif text-4xl">{TABS.find((t) => t.id === tab)?.label}</h1>
          <button type="button" onClick={logout} className="btn-outline !py-2 lg:hidden">Sign out</button>
        </div>
        {tab === 'overview' && <Overview go={go} />}
        {tab === 'bookings' && <BookingsTab />}
        {tab === 'calendar' && <CalendarTab />}
        {tab === 'settings' && <SettingsTab />}
        {tab === 'menu' && <MenuTab />}
        {tab === 'media' && <MediaTab />}
        {tab === 'reviews' && <ReviewsTab />}
        {tab === 'account' && <AccountTab />}
      </main>
    </div>
  );
}
