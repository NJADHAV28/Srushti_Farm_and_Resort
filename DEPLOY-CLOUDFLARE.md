# Deploying to Cloudflare Workers (manual)

The site runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare).
Your normal `npm run dev` / `npm run build` keeps working exactly as before. Cloudflare has its own
commands (`npm run cf:*`).

On Cloudflare there is **no built-in local database**. The site needs a real Postgres, such as Supabase.

---

## 0. Before you start (one time)

| You need | Where |
|---|---|
| A Cloudflare account | <https://dash.cloudflare.com/sign-up> |
| A Supabase project (or any Postgres) | <https://supabase.com/dashboard> |
| Node 20+ and this repo with `npm install` done | your computer |

Then log in to Cloudflare from this folder. It opens the browser once:

```bash
npx wrangler login
```

> **Plan:** use **Workers Paid ($5 / month)**. The Free plan allows only 10 ms of CPU per request.
> Rendering pages and checking the admin password (bcrypt) need more than that, so on Free
> some pages and the admin login will randomly fail with error 1102. Paid allows up to 30 s.

---

## 1. Database (Supabase)

1. Supabase → your project → **Connect** → choose the **Direct** tab (not "Framework").
2. Copy two connection strings and put your database password in place of `[YOUR-PASSWORD]`:
   - **Transaction pooler** (port **6543**) → `DATABASE_URL`. The website uses this one.
   - **Session pooler** (port **5432**) → `MIGRATION_DATABASE_URL`. Only for creating tables.
3. Put both in `.env.local`, then create the tables and the starting content:

   ```bash
   npm run db:migrate      # creates or updates all tables (safe to run again)
   npm run db:seed         # first time only: starting menu, rooms and gallery
   ```

4. *(Recommended)* Use a limited database account: run `db/roles.sql` in the Supabase SQL editor
   (its comments explain how). Then put that user in `DATABASE_URL` instead of `postgres`.

---

## 2. Secrets (server-only values)

These live **only** in Cloudflare. They are never built into the site files.

Check that `.env.local` has:

| Name | What |
|---|---|
| `DATABASE_URL` | Transaction pooler string from step 1 (port 6543) |
| `JWT_SECRET` | Random 64+ characters. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `ADMIN_PATH` | Your secret admin URL: **at least 16 characters**, letters, numbers and `-` only, not `srushti-admin`. Otherwise the admin panel stays hidden (404). |
| `ADMIN_USERNAME` | Admin login name |
| `ADMIN_PASSWORD_HASH` | `npm run hash-password -- 'YourStrongPassword'`, then paste the `.env.local` line it prints and delete `ADMIN_PASSWORD` |
| `UPI_ID`, `UPI_PAYEE_NAME` | For the ₹1000 advance. Optional: a UPI ID saved in the admin panel is used instead |
| optional | `CALLMEBOT_API_KEY`, `OWNER_WHATSAPP_NUMBER`, `WHATSAPP_*`, `RESEND_API_KEY`, `EMAIL_FROM`, `OWNER_NOTIFY_EMAIL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `BOOKING_HOLD_MINUTES` |

Upload them:

```bash
npm run cf:secrets
```

This prints only the **names** it uploaded, never the values. It skips empty values and template
placeholders. Run it again any time you change a secret; it takes effect immediately, no redeploy
needed. You can also view or edit secrets in the dashboard: Workers & Pages → `srushti-farm-resort`
→ Settings → Variables and Secrets.

---

## 3. Public settings (built into the pages)

In `.env.local`, set the **final public address** of the site:

```env
NEXT_PUBLIC_SITE_URL=https://www.your-domain.com
```

The site uses it for SEO links and the sitemap, and to accept form submissions only from your own
pages. The build refuses to run while it is a placeholder or `localhost`. The other
`NEXT_PUBLIC_*` values (phone, WhatsApp, email, Instagram) are optional.

The first time, before you have a domain, you can use the `workers.dev` address Cloudflare gives you
(for example `https://srushti-farm-resort.<your-subdomain>.workers.dev`). Rebuild once you add a domain.

---

## 4. Deploy

```bash
npm run cf:deploy
```

This builds the site for Cloudflare and uploads it. It prints the live URL at the end.

- During the build, `.env` / `.env.local` are temporarily renamed (to `*.cf-build-hidden`), so
  that no server secret can be built into the Worker. They are restored automatically, even if the
  build fails. If a build is ever killed hard, the next `npm run cf:*` restores them.
- Run `npm run cf:deploy` again after every code change.

### Test it on your computer first (optional)

```bash
npm run cf:preview          # http://localhost:8787
```

The local preview reads secrets from a file named **`.dev.vars`** (same format as `.env`, already
ignored by git). For example, copy the server lines from `.env.local` into it.
Open the preview at `http://localhost:8787`, **not** `127.0.0.1`. The admin panel only works on
the same host name the preview started with.

---

## 5. Custom domain

Cloudflare dashboard → Workers & Pages → `srushti-farm-resort` → Settings → **Domains & Routes** →
Add → Custom domain. Your domain must be on Cloudflare DNS. Then set `NEXT_PUBLIC_SITE_URL` to
that domain and run `npm run cf:deploy` again.

---

## Good to know

- **Images:** `next/image` resizing uses Cloudflare Images (`IMAGES` binding in `wrangler.jsonc`).
  The free allowance (5,000 unique resizes a month) is plenty for this site.
- **Videos and photos** in `public/media` are served as static files with long-term caching (`public/_headers`).
- **Fresh content:** pages are rendered on each request. Admin edits (menu, rooms, prices, reviews)
  show on the live site immediately.
- **Rate limits** use the visitor's real IP from Cloudflare (`cf-connecting-ip`), which visitors cannot fake.
- **Logs:** dashboard → the Worker → **Logs**, or `npx wrangler tail` in a terminal.
- **Windows:** the build was tested on Windows and works. If you ever hit odd path errors,
  run the same commands inside WSL (Ubuntu), which OpenNext recommends.
- **Rolling back:** dashboard → the Worker → Deployments → pick an older version → Rollback.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Cannot build for Cloudflare yet: … NEXT_PUBLIC_SITE_URL …` | Set it to your real https address (step 3). |
| `Required for the live site but missing: …` | Add those values to `.env.local`, then `npm run cf:secrets`. |
| Pages show the built-in sample menu or rooms | `DATABASE_URL` is missing or wrong. Check it, then `npm run cf:secrets`. |
| Admin URL gives 404 | `ADMIN_PATH` is shorter than 16 characters, still `srushti-admin`, or has characters other than letters, numbers and `-`. |
| Admin login fails with an error | `JWT_SECRET` is missing or shorter than 32 characters. Set it, then `npm run cf:secrets`. |
| Error 1102 "Worker exceeded resource limits" | You are on the Free plan. Upgrade to Workers Paid. |
