import { z } from 'zod';
import { isValidISODate } from './dates';

const isoDate = z.string().refine(isValidISODate, 'Invalid date (YYYY-MM-DD)');

/** Accepts "98765 43210", "+91 98765-43210", "09876543210" → normalises to +919876543210 */
export const indianPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ''))
  .transform((v) => v.replace(/^(?:\+?91|0)(?=\d{10}$)/, ''))
  .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit Indian mobile number')
  .transform((v) => `+91${v}`);

const cleanText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    // strip control characters except newline / tab
    .transform((v) => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ''));

export const stayQuerySchema = z
  .object({
    checkIn: isoDate,
    checkOut: isoDate,
    guests: z.coerce.number().int().min(1).max(200),
    addons: z.array(z.string().max(40)).max(20).default([]),
  })
  .refine((v) => v.checkOut > v.checkIn, { message: 'Check-out must be after check-in', path: ['checkOut'] });

export const bookingCreateSchema = z
  .object({
    name: cleanText(80).pipe(z.string().min(2, 'Please enter your full name')),
    phone: indianPhone,
    email: z.string().trim().toLowerCase().max(120).pipe(z.email('Enter a valid email')),
    checkIn: isoDate,
    checkOut: isoDate,
    guests: z.coerce.number().int().min(1).max(200),
    addons: z.array(z.string().max(40)).max(20).default([]),
    specialRequests: cleanText(1000).optional().default(''),
    // simple honeypot: real users never fill this hidden field
    website: z.string().max(0).optional(),
    // The guest must tick the (unticked by default) Terms & Privacy box; checked here on the server too.
    consent: z.literal(true, { error: 'Please accept the Terms and Privacy Policy to book' }),
  })
  .refine((v) => v.checkOut > v.checkIn, { message: 'Check-out must be after check-in', path: ['checkOut'] });

export const upiSubmitSchema = z.object({
  bookingId: z.uuid(),
  // UPI UTR / RRN is a 12-digit number; some apps show an alphanumeric transaction id.
  utr: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{10,30}$/, 'Enter the 12-digit UTR / transaction reference shown in your UPI app'),
});

// ── Admin ──────────────────────────────────────────────────────────
export const loginSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(128),
});

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1).max(128),
    next: z
      .string()
      .min(12, 'Use at least 12 characters')
      .max(128)
      .refine((v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v), 'Mix upper-case, lower-case and numbers'),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

export const bookingActionSchema = z.object({
  action: z.enum(['confirm', 'cancel', 'verify_upi', 'reject_upi', 'mark_advance_paid', 'mark_fully_paid', 'note']),
  method: z.enum(['cash', 'upi', 'bank']).optional().default('cash'),
  note: cleanText(1000).optional(),
});

/** Offline (phone / walk-in) booking created by the admin. */
export const offlineBookingSchema = z
  .object({
    name: cleanText(80).pipe(z.string().min(2, 'Enter the guest name')),
    phone: indianPhone,
    email: z.union([z.literal(''), z.string().trim().toLowerCase().max(120).pipe(z.email())]).optional().default(''),
    checkIn: isoDate,
    checkOut: isoDate,
    guests: z.coerce.number().int().min(1).max(200),
    addons: z.array(z.string().max(40)).max(20).default([]),
    specialRequests: cleanText(1000).optional().default(''),
    amountPaid: z.coerce.number().int().min(0).max(10_000_000).default(0),
    paymentMethod: z.enum(['cash', 'upi', 'bank']).default('cash'),
    totalOverride: z.union([z.literal(''), z.coerce.number().int().min(0).max(10_000_000)]).optional(),
    note: cleanText(1000).optional().default(''),
  })
  .refine((v) => v.checkOut > v.checkIn, { message: 'Check-out must be after check-in', path: ['checkOut'] });

/** Owner booking alerts (email + WhatsApp). */
export const notificationsSchema = z.object({
  email: z.union([z.literal(''), z.string().trim().toLowerCase().max(120).pipe(z.email('Enter a valid email'))]),
  whatsapp: z.union([z.literal(''), indianPhone]),
  onlineBooking: z.boolean(),
  upiSubmitted: z.boolean(),
  offlineBooking: z.boolean(),
});

export const slotCheckSchema = z
  .object({ from: isoDate, to: isoDate })
  .refine((v) => v.to > v.from, { message: 'Check-out must be after check-in', path: ['to'] });

export const blockDatesSchema = z
  .object({ from: isoDate, to: isoDate, reason: cleanText(200).optional() })
  .refine((v) => v.to >= v.from, { message: '"to" must be on/after "from"', path: ['to'] })
  .refine((v) => Date.parse(v.to) - Date.parse(v.from) <= 366 * 86_400_000, { message: 'Block at most one year at a time', path: ['to'] });

export const pricingSchema = z.object({
  groupPrice: z.number().int().min(0).max(1_000_000),
  groupSize: z.number().int().min(1).max(100),
  perPersonRate: z.number().int().min(0).max(100_000),
  extraPersonRate: z.number().int().min(0).max(100_000),
  maxGuests: z.number().int().min(1).max(200),
  maxNights: z.number().int().min(1).max(30),
  // Must be above zero: online bookings are confirmed by paying it.
  advanceAmount: z.number().int().min(1, 'The online advance must be at least ₹1').max(100_000).default(1000),
});

export const addonSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,40}$/),
  label: cleanText(80).pipe(z.string().min(2)),
  labelMr: cleanText(120).optional().default(''),
  pricePerPerson: z.number().int().min(0).max(100_000),
  active: z.boolean(),
});

/** Only https:// links (blocks javascript:, data: and other dangerous link types). */
const httpsUrl = z.url({ protocol: /^https$/, error: 'Use a full https:// link' }).max(300);
const optionalUrlOrEmpty = z.union([z.literal(''), httpsUrl]);

export const contactSchema = z.object({
  phone: z.union([z.literal(''), indianPhone]),
  whatsapp: z.union([z.literal(''), indianPhone]),
  email: z.union([z.literal(''), z.email().max(120)]),
  instagram: optionalUrlOrEmpty,
  address: cleanText(200),
});

export const policiesSchema = z.object({
  checkIn: cleanText(20),
  checkOut: cleanText(20),
  cancellation: cleanText(1000),
  rules: z.array(cleanText(300)).max(30),
  cancellationMr: cleanText(1500).optional().default(''),
  rulesMr: z.array(cleanText(400)).max(30).optional().default([]),
});

/** UPI ID guests pay to. Changing it needs the admin password (it decides where the money goes). */
export const upiSettingsSchema = z.object({
  upiId: z
    .string()
    .trim()
    .max(100)
    .regex(/^[A-Za-z0-9._-]{2,64}@[A-Za-z][A-Za-z0-9]{1,30}$/, 'Enter a valid UPI ID, like name@okhdfcbank')
    .refine((v) => !/^yourname@/i.test(v), 'Enter your own UPI ID'),
  payeeName: cleanText(50).pipe(z.string().min(2, 'Enter the name guests should see')),
  password: z.string().min(1, 'Enter your admin password').max(128),
});

/** Only real Google addresses: this link is shown to guests and printed as a QR code. */
export const isGoogleReviewUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && !u.username && !u.port && (/^(?:[a-z]+\.)?google\.(?:com|co\.in)$/.test(u.hostname) || ['g.page', 'g.co', 'goo.gl', 'maps.app.goo.gl', 'share.google'].includes(u.hostname));
  } catch {
    return false;
  }
};

export const settingsUpdateSchema = z.object({
  reviews: z.object({ googleUrl: z.string().trim().max(500).refine(isGoogleReviewUrl, 'Paste a Google link, like https://g.page/r/…/review') }).optional(),
  pricing: pricingSchema.optional(),
  addons: z.array(addonSchema).max(20).optional(),
  contact: contactSchema.optional(),
  policies: policiesSchema.optional(),
});

/** Photos/videos: the site's own /media/ files or uploads in our Supabase Storage. Browsers block anything else. */
function isOwnMedia(v: string): boolean {
  if (/[\s"'<>\\]/.test(v) || v.includes('..')) return false;
  if (v.startsWith('/media/')) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && u.host === new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').host && u.pathname.startsWith('/storage/v1/object/public/');
  } catch {
    return false;
  }
}
const mediaUrl = z.string().max(500).refine(isOwnMedia, 'Use the Upload button, or a /media/ path. Links to other websites are not allowed');

export const menuItemSchema = z.object({
  name: cleanText(80).pipe(z.string().min(2)),
  nameMr: cleanText(120).optional().default(''),
  description: cleanText(240).optional().default(''),
  descriptionMr: cleanText(360).optional().default(''),
  category: z.enum(['thali', 'starters', 'main_course', 'breads', 'desserts', 'beverages', 'breakfast']),
  price: z.number().int().min(0).max(100_000),
  isVeg: z.boolean(),
  imageUrl: z.union([z.literal(''), mediaUrl]).optional().default(''),
  available: z.boolean().default(true),
  sort: z.number().int().min(0).max(10_000).default(0),
});

export const galleryItemSchema = z.object({
  url: mediaUrl,
  alt: cleanText(240).pipe(z.string().min(5, 'Describe the photo for screen readers')),
  altMr: cleanText(360).optional().default(''),
  category: z.enum(['rooms', 'pool', 'lawn', 'dining', 'exterior']),
  width: z.number().int().positive().max(10000).optional(),
  height: z.number().int().positive().max(10000).optional(),
  sort: z.number().int().min(0).max(10_000).default(0),
});

export const roomUpdateSchema = z.object({
  name: cleanText(80).pipe(z.string().min(2)),
  nameMr: cleanText(120).optional().default(''),
  tagline: cleanText(120).optional().default(''),
  taglineMr: cleanText(180).optional().default(''),
  description: cleanText(500).pipe(z.string().min(10)),
  descriptionMr: cleanText(800).optional().default(''),
  amenities: z.array(z.string().regex(/^[a-z]{2,20}$/)).max(8),
  imageUrl: mediaUrl,
  imageAlt: cleanText(240).pipe(z.string().min(5)),
  sort: z.number().int().min(0).max(1000),
  active: z.boolean(),
});

export const heroSchema = z.object({
  videoMp4: mediaUrl,
  videoWebm: z.union([z.literal(''), mediaUrl]).optional().default(''),
  videoMobileMp4: z.union([z.literal(''), mediaUrl]).optional().default(''),
  poster: mediaUrl,
});

export const uploadRequestSchema = z.object({
  filename: z.string().min(1).max(200),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm']),
  size: z.number().int().positive().max(200 * 1024 * 1024),
  folder: z.enum(['gallery', 'menu', 'rooms', 'hero']),
});

export const testimonialSchema = z.object({
  guestName: cleanText(80).pipe(z.string().min(2)),
  location: cleanText(80).optional().default(''),
  rating: z.number().int().min(1).max(5),
  body: cleanText(1200).pipe(z.string().min(10)),
  bodyMr: cleanText(1800).optional().default(''),
  stayDate: z.union([z.literal(''), isoDate]).optional().default(''),
  published: z.boolean().default(true),
});

/** Review sent in by a guest on /review. Always saved unpublished. */
export const guestReviewSchema = z.object({
  guestName: cleanText(80).pipe(z.string().min(2, 'Please enter your name')),
  location: cleanText(80).optional().default(''),
  rating: z.number().int().min(1, 'Please choose a star rating').max(5),
  body: cleanText(1200).pipe(z.string().min(10, 'Please write at least a sentence')),
  website: z.string().max(0).optional(), // honeypot
  consent: z.literal(true, { error: 'Please agree to your review being shown on the website' }),
});

export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;
