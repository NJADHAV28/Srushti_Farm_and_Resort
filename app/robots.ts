import { siteUrl as siteUrlFromEnv } from '@/lib/placeholder';
import type { MetadataRoute } from 'next';

/**
 * The admin panel URL is deliberately NOT listed here: robots.txt is public, so naming a
 * secret path would advertise it. The admin route instead sends `X-Robots-Tag: noindex`
 * (middleware) and a noindex meta tag, and is never linked from the site.
 */
export default function robots(): MetadataRoute.Robots {
  const site = siteUrlFromEnv();
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/booking/'] }],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
