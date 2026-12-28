import type { Addon, PricingConfig } from './pricing';

export type MenuCategory = 'thali' | 'starters' | 'main_course' | 'breads' | 'desserts' | 'beverages' | 'breakfast';

export type MenuItem = {
  id: string;
  name: string;
  nameMr?: string | null;
  description: string | null;
  descriptionMr?: string | null;
  category: MenuCategory;
  price: number;
  isVeg: boolean;
  imageUrl: string | null;
  available: boolean;
  sort: number;
};

export type Room = {
  id: string;
  slug: string;
  name: string;
  nameMr?: string | null;
  tagline: string | null;
  taglineMr?: string | null;
  description: string;
  descriptionMr?: string | null;
  amenities: string[];
  imageUrl: string;
  imageAlt: string;
  sort: number;
  active: boolean;
};

export type GalleryImage = {
  id: string;
  url: string;
  alt: string;
  altMr?: string | null;
  category: 'rooms' | 'pool' | 'lawn' | 'dining' | 'exterior';
  width: number | null;
  height: number | null;
  sort: number;
};

export type Testimonial = {
  id: string;
  guestName: string;
  location: string | null;
  rating: number;
  body: string;
  bodyMr?: string | null;
  stayDate: string | null;
  published: boolean;
  /** Admin panel only */
  source?: 'admin' | 'website';
  /** Sent in on the website and not yet looked at by the owner (admin panel only) */
  pending?: boolean;
};

export type Contact = { phone: string; whatsapp: string; email: string; instagram: string; address: string };
export type Policies = { checkIn: string; checkOut: string; cancellation: string; rules: string[]; cancellationMr?: string; rulesMr?: string[] };
export type HeroMedia = { videoMp4: string; videoWebm: string; videoMobileMp4: string; poster: string };

export type SiteSettings = {
  pricing: PricingConfig;
  addons: Addon[];
  contact: Contact;
  policies: Policies;
  hero: HeroMedia;
  reviews: { googleUrl: string };
};

export type BookingStatus = 'pending_payment' | 'pending_verification' | 'paid' | 'confirmed' | 'cancelled' | 'expired';

export type BookingRow = {
  id: string;
  bookingCode: string;
  name: string;
  phone: string;
  email: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  roomAmount: number;
  addons: { id: string; label: string; pricePerPerson: number; amount: number }[];
  addonsAmount: number;
  totalAmount: number;
  /** online: advance due by UPI · offline: amount received when booked */
  advanceAmount: number;
  amountPaid: number;
  source: 'online' | 'offline';
  specialRequests: string | null;
  status: BookingStatus;
  paymentMethod: 'upi' | 'cash' | 'bank' | 'razorpay' | null;
  upiUtr: string | null;
  upiVerifiedAt: string | null;
  paidAt: string | null;
  holdExpiresAt: string | null;
  adminNotes: string | null;
  createdAt: string;
};
