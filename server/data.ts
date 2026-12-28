import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { db, hasDb } from '@/server/db';
import { DEFAULT_GALLERY, DEFAULT_MENU, DEFAULT_ROOMS, DEFAULT_SETTINGS } from '@/lib/content';
import type { GalleryImage, MenuItem, Room, SiteSettings, Testimonial } from '@/lib/types';

/** Cache tag invalidated by every admin mutation that affects the public site. */
export const SITE_TAG = 'site-content';

async function safe<T>(label: string, fallback: T, fn: () => Promise<T>): Promise<T> {
  if (!hasDb()) return fallback;
  try {
    return await fn();
  } catch (err) {
    console.error(`[data] ${label} failed, using fallback:`, (err as Error).message);
    return fallback;
  }
}

/**
 * The saved settings; throws when the database cannot be read. Use this wherever money or saving is
 * involved, so a brief database problem can never charge the built-in default prices or let the
 * admin panel overwrite the real settings with defaults.
 */
export async function readSettings(): Promise<SiteSettings> {
  const rows = await db()<{ key: string; value: unknown }[]>`select key, value from settings`;
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<SiteSettings>;
  return {
    pricing: { ...DEFAULT_SETTINGS.pricing, ...(map.pricing ?? {}) },
    addons: map.addons ?? DEFAULT_SETTINGS.addons,
    contact: { ...DEFAULT_SETTINGS.contact, ...(map.contact ?? {}) },
    policies: { ...DEFAULT_SETTINGS.policies, ...(map.policies ?? {}) },
    hero: { ...DEFAULT_SETTINGS.hero, ...(map.hero ?? {}) },
    reviews: { ...DEFAULT_SETTINGS.reviews, ...(map.reviews ?? {}) },
  };
}

/** Settings for display only: falls back to the built-in defaults when the database is unavailable. */
export async function loadSettings(): Promise<SiteSettings> {
  return safe('settings', DEFAULT_SETTINGS, readSettings);
}

export async function loadMenu(includeUnavailable = false): Promise<MenuItem[]> {
  return safe('menu', DEFAULT_MENU, async () => {
    const rows = await db()<MenuItem[]>`
      select id, name, name_mr as "nameMr", description, description_mr as "descriptionMr", category, price, is_veg as "isVeg", image_url as "imageUrl", available, sort
      from menu_items
      where ${includeUnavailable} or available
      order by category, sort, name`;
    return rows;
  });
}

export async function loadRooms(includeInactive = false): Promise<Room[]> {
  return safe('rooms', DEFAULT_ROOMS, async () => {
    const rows = await db()<Room[]>`
      select id, slug, name, name_mr as "nameMr", tagline, tagline_mr as "taglineMr", description, description_mr as "descriptionMr", amenities, image_url as "imageUrl", image_alt as "imageAlt", sort, active
      from rooms where ${includeInactive} or active order by sort, name`;
    return rows.length ? rows : DEFAULT_ROOMS;
  });
}

export async function loadGallery(): Promise<GalleryImage[]> {
  return safe('gallery', DEFAULT_GALLERY, async () => {
    const rows = await db()<GalleryImage[]>`
      select id, url, alt, alt_mr as "altMr", category, width, height, sort from gallery_images order by sort, created_at`;
    return rows;
  });
}

export async function loadTestimonials(): Promise<Testimonial[]> {
  return safe<Testimonial[]>('testimonials', [], async () =>
    db()<Testimonial[]>`
      select id, guest_name as "guestName", location, rating, body, body_mr as "bodyMr", to_char(stay_date, 'YYYY-MM-DD') as "stayDate", published
      from testimonials where published order by created_at desc limit 24`,
  );
}

/** Every review for the admin panel, new ones from guests first. */
export async function loadAllReviews(): Promise<Testimonial[]> {
  return db()<Testimonial[]>`
    select id, guest_name as "guestName", location, rating, body, body_mr as "bodyMr", to_char(stay_date, 'YYYY-MM-DD') as "stayDate", published,
           source, (source = 'website' and reviewed_at is null) as pending
    from testimonials order by (source = 'website' and reviewed_at is null) desc, created_at desc limit 300`;
}

async function loadSiteContent(settingsFrom: () => Promise<SiteSettings> = loadSettings) {
  const [settings, menu, rooms, gallery, testimonials] = await Promise.all([
    settingsFrom(),
    loadMenu(),
    loadRooms(),
    loadGallery(),
    loadTestimonials(),
  ]);
  return { settings, menu, rooms, gallery, testimonials };
}

// Throws when settings cannot be read, so default prices are never kept in the cache.
const cachedSiteContent = unstable_cache(() => loadSiteContent(readSettings), ['site-content-v2'], { tags: [SITE_TAG], revalidate: 300 });

const BUILT_IN: Awaited<ReturnType<typeof loadSiteContent>> = { settings: DEFAULT_SETTINGS, menu: DEFAULT_MENU, rooms: DEFAULT_ROOMS, gallery: DEFAULT_GALLERY, testimonials: [] };

async function siteContentWithCache() {
  if (!hasDb()) return loadSiteContent();
  try {
    return await cachedSiteContent();
  } catch (err) {
    console.error('[data] site content failed, using fallback:', (err as Error).message);
    // Database unreachable: show the built-in content now instead of making visitors wait for more attempts.
    if ((err as Error).name !== 'PostgresError') return BUILT_IN;
    return loadSiteContent();
  }
}

/**
 * Everything the public pages need.
 *  • Node / Vercel: cached, refreshed on admin edits (tag) or every 5 min.
 *  • Cloudflare build (SFR_RENDER_ON_REQUEST=1): read fresh on every request — Workers have no
 *    shared cache here, so a cached copy could never be refreshed. Shared within one request.
 */
export const getSiteContent =
  process.env.SFR_RENDER_ON_REQUEST === '1'
    ? cache(() => loadSiteContent())
    : siteContentWithCache;
