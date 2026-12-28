# Deploying to Hostinger (Node.js web app)

Hostinger builds this Next.js site on its own servers and runs it as a Node.js app.
You give it the code (a zip, or your GitHub repo) and the settings; it does `npm install` + `npm run build`.

On Hostinger the site **must use Supabase** (or another Postgres). The built-in local database is
only for your PC. Hostinger runs `yourdomain.com` and `www.yourdomain.com` as two separate server
processes, and a redeploy replaces the app folder.

---

## 0. What you need

- A Hostinger plan that includes **Node.js web apps** (hPanel shows "Node.js" when you add a website;
  Business web hosting and the Cloud plans have it).
- Your Supabase project. Supabase → **Connect** → **Direct** tab:
  - **Transaction pooler** string (port **6543**) → used by the website as `DATABASE_URL`
  - **Session pooler** string (port **5432**) → used once from your PC as `MIGRATION_DATABASE_URL`

## 1. Prepare the database (once, from your PC)

Put both strings in `.env.local`, then:

```powershell
npm run db:migrate     # creates/updates the tables (safe to repeat)
npm run db:seed        # first time only, if Supabase is empty: starting menu, rooms, gallery
```

## 2. Get the code to Hostinger: pick ONE

**A. Zip upload (no GitHub needed)**

```powershell
git add -A
git commit -m "Ready for Hostinger"
npm run hostinger:zip
```

This makes `srushti-hostinger.zip` with only the committed files. Your `.env.local` (secrets), the
`.data` folder (local database), `node_modules` and build folders are **not** inside.

**B. GitHub (auto-deploy on every push)**: push your branch to GitHub and pick the repository in
the next step. `.env.local` and `.data` are git-ignored, so they never reach GitHub.

## 3. Create the app in hPanel

hPanel → **Websites** → **Add website** → **Node.js app** → *Upload files* (choose the zip) or *Import Git repository*.

Hostinger detects **Next.js**. Check these settings:

| Setting | Value |
|---|---|
| Framework | Next.js |
| Node version | **22** (20 or newer works) |
| Build script | `build` (= `npm run build`) |
| Output directory | `.next` (leave as is) |
| Entry file | (ignored for Next.js) |

Don't change `next.config.js` into a function, and don't rename it: Hostinger adds its own
"standalone" setting on top of the existing file.

## 4. Environment variables (hPanel → the app → Environment variables)

Add these **before the first build**. The `NEXT_PUBLIC_*` values are built into the pages, so
after changing them Hostinger has to rebuild (it does that automatically).

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://yourdomain.com`: the one address you want people to use (with or without `www`) |
| `DATABASE_URL` | Supabase **Transaction pooler** string (port 6543) |
| `JWT_SECRET` | 64 random characters. Generate on your PC: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `ADMIN_PATH` | Secret admin address, **16+ characters**, letters, numbers, `-` or `_` (not `srushti-admin`) |
| `ADMIN_USERNAME` | Admin login name |
| `ADMIN_PASSWORD_HASH` | Output of `npm run hash-password -- 'YourStrongPassword'` (use the "hosting panel" value) |
| `UPI_ID`, `UPI_PAYEE_NAME` | For the ₹1000 advance. Optional: a UPI ID saved in the admin panel is used instead |
| optional | `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `CALLMEBOT_API_KEY`, `OWNER_WHATSAPP_NUMBER`, `WHATSAPP_*`, `RESEND_API_KEY`, `EMAIL_FROM`, `OWNER_NOTIFY_EMAIL`, `BOOKING_HOLD_MINUTES` |

Use `ADMIN_PASSWORD_HASH`, not a plain `ADMIN_PASSWORD`.

## 5. Deploy

Click **Deploy**. Watch the build log; it ends with:

```
✓ Backend isolation check passed …
✓ Obfuscated … app chunk(s) …
✓ Standalone server ready in .next/standalone …
```

## 6. Domain

hPanel → the app → **Domains**: connect `yourdomain.com` **and** `www.yourdomain.com`.
The site sends visitors on the other one to the address in `NEXT_PUBLIC_SITE_URL`.
Turn on the free SSL certificate (hPanel → Security → SSL) for both.

## 7. Check it

- Open the site: the menu and rooms should be **your** Supabase data, not the sample ones.
- Open `https://yourdomain.com/<ADMIN_PATH>`, log in, change something small, and see it on the homepage.
- Make a test booking with your own phone number and check the WhatsApp or email alert.

## Updating later

- **Zip:** commit, run `npm run hostinger:zip`, upload the new zip, deploy.
- **GitHub:** push; Hostinger redeploys.
- New database changes (a new file in `db/migrations`): run `npm run db:migrate` from your PC **before** deploying.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Build fails right away | An environment variable is missing, or the Node version is below 20. |
| "Next.js build produced no standalone server…" | `next.config.js` was changed to a function or renamed. Restore it. |
| Site shows the sample menu and rooms | `DATABASE_URL` is wrong or missing → fix it in hPanel and redeploy. |
| Admin address gives 404 | `ADMIN_PATH` is shorter than 16 characters, is `srushti-admin`, or has other characters. |
| Admin login error | `JWT_SECRET` missing or shorter than 32 characters. |
| Everyone gets "Too many requests" at once | Hostinger's proxy hides the real visitor IP. Ask Hostinger support which header carries it and set `CLIENT_IP_HEADER` to that header name. |
| Error 503 / "too many processes" | Your plan's process limit is used up (each Node.js site and its `www` take processes). Remove unused Node.js sites or upgrade the plan. |
| First visit after a quiet period is slow | Hostinger stops idle apps and starts them again on the next visit. This is normal. |
