import { defineCloudflareConfig } from '@opennextjs/cloudflare';

/**
 * No shared page cache: every visit renders fresh from the database, so admin edits (prices,
 * menu, photos) appear immediately and there is nothing extra to set up on Cloudflare.
 *
 * If the site later gets heavy traffic, add an R2 incremental cache + D1 tag cache — see
 * https://opennext.js.org/cloudflare/caching and DEPLOY-CLOUDFLARE.md ("Faster pages").
 */
export default defineCloudflareConfig({});
