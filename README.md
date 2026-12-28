# Srushti Farm & Resort — website, booking engine & admin

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind · zod 4 (animations are plain CSS, no animation library) · Supabase Postgres (or the built-in local database) · UPI advance payments · Resend. **English + मराठी.** `npm audit`: 0 vulnerabilities.

Live sections: cinematic hero → **3D scroll-driven room tour** → amenities → gallery → pricing + live calculator → flip-book menu → live booking (calendar → details → price summary → payment → confirmation) → reviews → FAQ & house rules → map → footer. Hidden admin console for bookings, UPI verification, availability, prices, menu, photos/video, reviews, revenue & occupancy charts and password changes.

---

## 1. Folder structure

```
app/
  layout.tsx                    fonts (Fraunces + Manrope, Tiro Devanagari Marathi + Mukta), theme bootstrap
  (site)/[lang]/layout.tsx      per-language metadata/hreflang, navbar, footer, JSON-LD
  (site)/[lang]/page.tsx        the single-page experience ("/" = English, "/mr" = Marathi)
  (site)/[lang]/booking/[id]/   booking confirmation page (private UUID link)
  sfr-console/                  INTERNAL admin route — only reachable via ADMIN_PATH (proxy rewrite)
  api/                          public booking/payment API + /api/admin/* (see section 2)
  robots.ts, sitemap.ts, manifest.ts, icon.svg, not-found.tsx
components/
  i18n/      I18nProvider (useT / useLang), LanguageToggle (EN | मराठी)
  layout/    Navbar (floating pill), Footer, ThemeToggle, SmoothScroll, Effects (progress bar, cursor, intro, WhatsApp)
  sections/  Hero, Story (+ Marquee), Amenities (bento), Gallery, Pricing, MenuBook, Testimonials, Faq, Location
  tour/      RoomTour
  booking/   Booking (flow), AvailabilityCalendar, PaymentStep (UPI advance: intent link / QR + UTR)
  admin/     AdminLogin, AdminApp (+ charts), Bookings/Calendar/Settings/Menu/Media/Reviews tabs
lib/
  i18n.ts            English + Marathi dictionaries, localePath(), localize() for *_mr DB fields
  pricing.ts         THE pricing rule (shared by calculator & server)       ← unit-tested
  bookings.ts        availability, transactional booking creation, markPaid
  db.ts / local-db.ts  Postgres client; built-in PGlite database when DATABASE_URL is empty
  placeholder.ts     ignores un-filled .env.example values
  payments.ts, upi.ts, email.ts, storage.ts, data.ts, validation.ts (zod 4), dates.ts (IST)
  auth/session.ts    JWT (jose)     auth/admin.ts  bcrypt, lockout, token versioning
db/migrations/001_init.sql (schema) · 002_marathi.sql (Marathi columns + translations) · db/seed.sql
scripts/  migrate.mjs, reset-local-db.mjs, hash-password.mjs, process-media.mjs
proxy.ts             (Next 16 "middleware") hidden admin path, admin API auth gate, CSRF check, language routing
public/media/        the owner's photos (WebP) + hero video (MP4/WebM/poster)
tests/pricing.test.ts
```

## 2. Database schema (PostgreSQL / Supabase)

| table | purpose |
|---|---|
| `settings` | key/value JSON: `pricing`, `addons`, `contact`, `policies`, `hero` |
| `bookings` | guest, dates, `stay daterange` (generated), amounts in ₹, status enum, advance / amount paid, source (online / offline), UPI UTR, hold expiry, admin notes |
| `blocked_dates` | nights blocked by the admin |
| `menu_items` | name, description, category, price, veg flag, image, available, sort |
| `rooms` | panels shown in the 3D tour |
| `gallery_images` | photos with alt text & area (`rooms / pool / lawn / dining / exterior`) |
| `testimonials` | real guest reviews: added in the admin panel or sent by guests on `/review` (saved unpublished until the owner publishes them) |
| `admin_users`, `login_attempts` | bcrypt hash + token version; brute-force lockout |
| `payment_events` | (legacy, unused) |

**No double bookings — three layers:** a transaction-scoped advisory lock serialises booking attempts; inside the transaction blocked dates and overlapping active bookings are re-checked; and the `bookings_no_overlap` **`EXCLUDE USING gist (stay WITH &&)`** constraint makes overlapping live bookings impossible at the database level. Check-out day can be the next guest's check-in day.

Status flow (online): `pending_payment` (dates held `BOOKING_HOLD_MINUTES`) → UTR submitted ⇒ `pending_verification` → admin verifies the advance ⇒ `paid` → admin `confirmed`. Offline bookings start as `confirmed`. Unpaid holds become `expired` and free the dates. A late payment on an expired hold is accepted only if the dates are still free, otherwise it's flagged "REFUND REQUIRED" in the admin notes.

**Pricing (server-side, `lib/pricing.ts`)**: `guests ≤ 10 → min(guests × 650, 6000)`, `guests > 10 → 6000 + (guests − 10) × 650`, `total = price × nights` (+ optional per-person-per-night meal add-ons). All four numbers are editable in the admin panel.

## 3. Local setup (zero configuration)

```bash
npm install
copy .env.example .env.local     # (macOS/Linux: cp) — then set ADMIN_USERNAME, ADMIN_PASSWORD, UPI_ID
npm run dev                      # http://localhost:3000   ·   Marathi: http://localhost:3000/mr
npm test                         # pricing unit tests
```

- **No database setup needed for development.** When `DATABASE_URL` is empty, a built-in PostgreSQL (PGlite) starts
  inside the dev server, stored in `.data/pglite`, with all tables + sample rooms, gallery, menu and prices created
  automatically. Booking, availability, payments (UPI) and the admin panel all work. `npm run db:reset-local`
  (with the server stopped) wipes it for a fresh start.
- **Testing on a phone:** connect it to the same Wi-Fi and open the "Network" address that `npm run dev` prints
  (e.g. `http://192.168.1.5:3000`). After changing Wi-Fi, restart `npm run dev`; otherwise the page shows but no button works.
- Admin: `http://localhost:3000/<ADMIN_PATH>` (default `/srushti-admin`). `/sfr-console` deliberately returns 404.
- `JWT_SECRET` is optional locally (a random one is generated into `.data/`); it is **required** on Vercel.
- Template placeholders copied from `.env.example` are ignored, so a half-filled file never breaks the site.
- To use Supabase (required on Vercel, whose file system is read-only): set `DATABASE_URL` and run `npm run db:seed`.

### Languages (English / मराठी)
- `/` is English (default), `/mr` is Marathi. The **EN | मराठी** toggle (navbar, mobile menu, footer) keeps the
  current page/section and remembers the choice in a `lang` cookie. `/en/…` redirects to the clean URL.
- UI text lives in `lib/i18n.ts`. Database content has Marathi columns (`name_mr`, `description_mr`, `alt_mr`, …)
  seeded with translations; edit them in the admin panel (every editor has a Marathi field). Empty Marathi fields
  fall back to English.
- Pages carry `lang="mr"`, `hreflang` alternates and Marathi Open Graph metadata; Devanagari uses
  Tiro Devanagari Marathi (headings) and Mukta (body).

### Admin password
`ADMIN_PASSWORD` is only used once to create the admin account, hashed with bcrypt (12 rounds). Better: `npm run hash-password -- 'YourPassword'`, put the result in `ADMIN_PASSWORD_HASH` (the script prints the exact line; every `$` needs a `\` before it in `.env` files) and delete `ADMIN_PASSWORD`. After the first login, password changes from **Account** are stored (bcrypt) in the DB and sign out every other session.
Login is locked for 15 minutes after 5 failed attempts (per IP and per username, stored in Postgres so it works on serverless).

## 4. Media

The 9 photos from the Google Drive folder are already converted to WebP in `public/media/photos/…` with descriptive alt text, grouped by area, plus `public/og.jpg`. `next/image` serves AVIF/WebP at responsive sizes with blur placeholders; the 3D tour reuses the same optimiser for small, compressed textures on phones.

**Hero video.** `public/media/video/` holds the hero made from the Drive clip `IMG_2275.MOV` (4K 60fps HEVC, 10-bit HLG HDR, 92 s): the 8 s → 32 s outdoor walk-through (sign → fountain → pool), tone-mapped HDR → SDR, 30 fps, no audio:
`hero-1080.mp4` (H.264, faststart), `hero-1080.webm` (VP9), `hero-720.mp4` (phones, also used with Data-Saver off) and `hero-poster.webp` (instant first paint / LCP).
Phones with reduced-motion or Data-Saver get the poster/photo slideshow instead of the video.

To re-cut it (different segment or a new clip), install a current ffmpeg with `zscale` (e.g. https://www.gyan.dev/ffmpeg/builds/ "essentials") and run:
```bash
FFMPEG_PATH="C:/ffmpeg/bin/ffmpeg.exe" npm run media:process -- --only video --video "C:/path/IMG_2275.MOV" --start 8 --duration 24
```
HDR is detected and tone-mapped automatically. You can also upload ready-made files in **Admin → Photos & video**.

## 5. Payments — UPI advance (no payment gateway)

Online bookings pay an **advance** (default **₹1,000**, editable in Admin → Prices & info) by UPI; the balance is paid at check-in.

1. Guest picks dates → details → summary → **Pay the advance by UPI**: tap-to-pay link on phones (opens GPay / PhonePe / Paytm with the exact amount and booking ID), QR code on laptops.
2. Guest enters the 12-digit **UTR** → booking becomes *Pending verification* (dates stay reserved).
3. Admin → Bookings → **Verify UPI advance** (or *Reject UTR*, which gives the guest 24 h to pay again).
4. At check-in: **Fully paid** records the balance (cash / UPI / bank).

Set the UPI ID in Admin → Prices & info → UPI payments (asks for the admin password and sends you an alert). `UPI_ID` in the environment is used until one is saved there. Without it the payment step shows a "please call / WhatsApp us" message.

### Offline (phone / walk-in) bookings
Admin → Bookings → **Add offline booking**: pick the dates and the panel immediately says whether the period is free or which booking / blocked night it overlaps. Saving creates a *confirmed* offline booking with the amount received. Online and offline bookings share the same table, advisory lock and `EXCLUDE` constraint, so they can never collide.

### Booking link for customers
Admin → Overview (or Bookings) → **Booking link for customers**: copy / WhatsApp / QR for `https://<domain>/book` (`/mr/book` in Marathi), optionally pre-filled with dates and guests (`/book?in=2026-12-20&out=2026-12-22&guests=12`). The homepage itself only shows a "Book your stay" button that opens the same page.

### Booking alerts to the owner (email + WhatsApp)
Every **online booking**, every **UPI advance submitted** (with the UTR to verify) and every **offline booking** added in the admin panel is sent to the owner with all guest details: name, phone, email, check-in/out, nights, guests, add-ons, total / advance / paid / balance, UTR, special requests — plus one-tap "WhatsApp guest", "Call guest" and "Open admin" links. Alerts are sent after the response (`after()`), so they never slow down or break a booking.

- **Where they go:** Admin → Prices & info → **Booking alerts to you** (email + WhatsApp number, per-event switches, **Send test alert**).
- **WhatsApp (CallMeBot, free):** save the bot number shown on [CallMeBot's page](https://www.callmebot.com/blog/free-api-whatsapp-messages/) (currently `+34 644 45 70 57` — it can change), send it *"I allow callmebot to send me messages"*, put the key it returns in `CALLMEBOT_API_KEY`. CallMeBot can only message your own number — perfect for owner alerts.
- **WhatsApp (Meta Cloud API, official):** `WHATSAPP_PROVIDER=meta`, `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and an approved template (`WHATSAPP_TEMPLATE_NAME`) whose body contains one variable `{{1}}` (the summary is passed into it). Without a template Meta only delivers inside a 24-hour chat window.
- **Email (Resend):** `RESEND_API_KEY`. Without a verified domain Resend only delivers to your Resend account email — use that address as the alert email.

## 6. Deploy on Vercel

1. **Supabase**: create a project (region Mumbai `ap-south-1`). Copy the *Transaction pooler* URI (port 6543) → `DATABASE_URL`, and the *Session pooler* URI (5432) → `MIGRATION_DATABASE_URL`. Run `npm run db:seed` once from your machine.
2. Storage → create a **public** bucket `media`. Copy the project URL and `service_role` key.
3. Push this repo to GitHub → Vercel → *Import project* (framework auto-detected).
4. Add every variable from `.env.example` (Production + Preview). Set `NEXT_PUBLIC_SITE_URL` to the final domain and choose an unguessable `ADMIN_PATH`.
5. Deploy, add your domain, set `UPI_ID`, and set up the Resend sending domain.
6. Log in at `https://<domain>/<ADMIN_PATH>` → **Prices & info**: fill phone, WhatsApp, email, Instagram, confirm check-in/out times and cancellation policy → **Menu**: replace the sample dishes & prices.

### Or deploy on Cloudflare Workers

Run `npx wrangler login`, then `npm run cf:secrets`, then `npm run cf:deploy`. Step-by-step guide, including Supabase setup, plan and costs, custom domain, and troubleshooting: **[DEPLOY-CLOUDFLARE.md](DEPLOY-CLOUDFLARE.md)**.

### Or deploy on Hostinger (Node.js web app)

Push to GitHub or run `npm run hostinger:zip`, then create a Node.js app in hPanel and add the environment variables. Step-by-step guide: **[DEPLOY-HOSTINGER.md](DEPLOY-HOSTINGER.md)**.

## 7. Security notes

- Secrets are server-only (`server-only` imports; only `NEXT_PUBLIC_*` reach the browser). The admin path is read at runtime by middleware and never appears in a client bundle, the sitemap or robots.txt.
- robots.txt intentionally does **not** list the admin path (that file is public and would advertise it); the admin route sends `X-Robots-Tag: noindex, nofollow` and a noindex meta tag instead.
- Every admin API is gated in `proxy.ts` (JWT) and re-checked in the handler against the DB token version; mutating requests must come from the site's own origin; cookie is `httpOnly`, `Secure` (prod), `SameSite=Strict`, 8 h.
- All input is validated with zod on the server; amounts are always recomputed server-side; CSV export neutralises spreadsheet formulas; Supabase tables have RLS enabled (no public API access).

## 8. Performance & accessibility

- Three.js is code-split and only loaded when the tour approaches the viewport; rendering pauses off-screen; phones get DPR ≤ 1.5, no MSAA, 5 panels, 640 px textures, fewer particles. Depth-of-field is faked with mip-level texture bias (no post-processing pass).
- `prefers-reduced-motion`: animations are switched off.
- Google Map iframe is injected only when the section is near the viewport.
- Skip link, focus rings, labelled controls, alt text on every photo, keyboard-operable calendar, carousel, menu, accordion and lightbox.

## Guest reviews and printable QR codes
- Guests review the farm at `/review` (Marathi: `/mr/review`), on Google Maps or on the website.
- **Admin → Reviews** has two QR codes to print or download, the Google review link, and the reviews waiting for approval.
- The website QR code uses `NEXT_PUBLIC_SITE_URL`. While that is a placeholder or a local address, printing it is blocked.

## Speed
`npm run dev` compiles pages while you wait and is always slow. To see the real speed: `npm run build`, then `npm start`.
