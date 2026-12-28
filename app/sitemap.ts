import type { MetadataRoute } from 'next';
import { siteUrl as siteUrlFromEnv } from '@/lib/placeholder';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteUrlFromEnv();
  const page = (path: string, mr: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${site}${path}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority,
    alternates: { languages: { en: `${site}${path}`, mr: `${site}${mr}` } },
  });
  return [
    page('/', '/mr', 1),
    page('/book', '/mr/book', 0.9),
    page('/review', '/mr/review', 0.5),
    page('/privacy', '/mr/privacy', 0.3),
    page('/terms', '/mr/terms', 0.3),
    page('/cookies', '/mr/cookies', 0.3),
  ];
}
