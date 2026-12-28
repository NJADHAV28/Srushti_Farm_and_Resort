# Going live

Nothing here deploys by itself. Do the preparation once, then follow the guide for **one** host.

## 1. Prepare (any host)

```powershell
npm run deploy:check     # shows what is missing; changes nothing, prints no secrets
```

Fix every ✗ in `.env.local` and run it again until it says **Ready to go live**. The usual ones:

- `NEXT_PUBLIC_SITE_URL`: your real address, e.g. `https://yourfarm.in`. It is built into the pages, so rebuild after changing it.
- `npm run db:migrate`: brings the database up to date. Do this **before** each new version goes live.
- `npm run db:limit` (recommended, once): the website then uses a database account that cannot change tables or delete bookings.

## 2. Choose a host

| Host | Good to know | Guide |
|---|---|---|
| **Hostinger** (Node.js web app) | Always-running server, keeps its database connection open. Choose the data centre nearest your database. | [DEPLOY-HOSTINGER.md](DEPLOY-HOSTINGER.md) |
| **Cloudflare Workers** | Needs the paid Workers plan for reliable use. | [DEPLOY-CLOUDFLARE.md](DEPLOY-CLOUDFLARE.md) |
| **Vercel** | The free Hobby plan does not allow business websites; use Pro. | [README, section 6](README.md#6-deploy-on-vercel) |
| **Your own server** (VPS, Docker) | Needs Node 22 and HTTPS in front (Caddy or nginx). | See below |

**Keep the site near the database.** This project's database is in Singapore. `vercel.json` (`sin1`) and
`wrangler.jsonc` (smart placement) already take care of that. If you move the database, change the region in `vercel.json`.

### Your own server

On Linux, in the project folder, with the settings from step 3 as environment variables:

```bash
npm ci
NEXT_OUTPUT=standalone npm run build
cd .next/standalone && HOSTNAME=0.0.0.0 PORT=3000 node server.js
```

Build on the same kind of system that runs it. `HOSTNAME=0.0.0.0` is needed in Docker; without it the site
only answers on the container's own name. Do not leave port 3000 open to the internet: let Caddy or nginx pass visitors on.

## 3. Copy the settings to the host

Copy the values from `.env.local` into the host's *Environment variables*. Never upload the file itself.
Leave out `MIGRATION_DATABASE_URL` (only for your PC) and `ADMIN_PASSWORD` (not needed once the admin account exists).

## 4. After going live

1. Open `https://<your address>/api/health`. It must show `{"ok":true}`. Free monitors such as UptimeRobot can watch this address.
2. Log in to the admin panel and save a small change; check that it appears on the site.
3. Make one test booking from your phone, check the alert, then cancel it in the admin panel.
4. Print the review QR codes from **Admin → Reviews** (they use the real address now).
5. Supabase → Database → Backups: check that your plan has backups. The free plan has none, so export the bookings (CSV) regularly.
