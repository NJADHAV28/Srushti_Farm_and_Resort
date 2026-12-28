/**
 * Static content + fallbacks. When the database is reachable, rooms / menu / settings come
 * from Postgres (editable in the admin panel); these values are used if it isn't, so the
 * public site always renders (e.g. during the first Vercel build).
 */
import { DEFAULT_PRICING } from './pricing';
import type { GalleryImage, MenuItem, Room, SiteSettings } from './types';

/** The farm's own Google Maps listing: opens the "write a review" box. Can be changed in Admin → Reviews. */
export const DEFAULT_GOOGLE_REVIEW_URL = 'https://search.google.com/local/writereview?placeid=ChIJmf54AABVwDsR5zl4ASSZHHI';

export const SITE = {
  name: 'Srushti Farm & Resort',
  shortName: 'Srushti Farm',
  marathiName: 'सृष्टी फार्म हाउस',
  /** Shown in the top bar when no phone is saved in Admin → Prices & info → Contact. */
  phones: ['9921628241', '9923178241'],
  /** Social pages for the top-bar icons (Instagram comes from Admin → Contact). */
  facebook: '',
  youtube: '',
  tagline: 'A private farmhouse escape in the heart of rural Kolhapur',
  description:
    'Srushti Farm & Resort in Hanbarwadi, Maharashtra — a private farmhouse with a swimming pool, landscaped gardens, a celebration pavilion and home-style Maharashtrian food. Group stays from ₹6,000 per night for up to 10 guests.',
  address: {
    plusCode: 'J53V+MXP',
    street: 'Near Lane 2',
    locality: 'Hanbarwadi',
    region: 'Maharashtra',
    postalCode: '416011',
    country: 'IN',
  },
  // Decoded from plus code 7J8PJ53V+MXP (used for JSON-LD geo only)
  geo: { lat: 16.6042, lng: 74.1950 },
  mapEmbed: 'https://www.google.com/maps?q=J53V%2BMXP+Hanbarwadi+Maharashtra+416011&output=embed',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=J53V%2BMXP+Hanbarwadi+Maharashtra+416011',
};

export const NAV = [
  { href: '#tour', label: 'Rooms' },
  { href: '#amenities', label: 'Amenities' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#menu', label: 'Menu' },
  { href: '#booking', label: 'Book' },
  { href: '#location', label: 'Location' },
];

export const AMENITIES = [
  { id: 'pool', label: 'Swimming Pool', text: 'Mosaic-tiled pool with a separate kids’ pool' },
  { id: 'lawn', label: 'Landscaped Lawns', text: 'Hedges, grasses and stone pathways' },
  { id: 'bonfire', label: 'Bonfire Nights', text: 'Evening bonfire under open skies' },
  { id: 'music', label: 'Music System', text: 'Speakers in the celebration pavilion' },
  { id: 'games', label: 'Indoor & Outdoor Games', text: 'Space for cricket, carrom & more' },
  { id: 'wifi', label: 'Wi-Fi', text: 'Stay connected when you need to' },
  { id: 'parking', label: 'Private Parking', text: 'Secure parking inside the property' },
  { id: 'swing', label: 'Jhula Pavilion', text: 'Traditional wooden swing by the pool' },
  { id: 'dining', label: 'Home-style Food', text: 'Maharashtrian meals on request' },
  { id: 'kids', label: 'Kid Friendly', text: 'Shallow pool and open play space' },
] as const;

export const MENU_CATEGORIES = [
  { id: 'thali', label: 'Thali' },
  { id: 'starters', label: 'Starters' },
  { id: 'main_course', label: 'Main Course' },
  { id: 'breads', label: 'Breads' },
  { id: 'desserts', label: 'Desserts' },
  { id: 'beverages', label: 'Beverages' },
  { id: 'breakfast', label: 'Breakfast' },
] as const;

export const DEFAULT_SETTINGS: SiteSettings = {
  pricing: DEFAULT_PRICING,
  addons: [
    { id: 'breakfast', label: 'Breakfast (per person / morning)', pricePerPerson: 150, active: true },
    { id: 'veg-dinner', label: 'Veg dinner thali (per person / night)', pricePerPerson: 350, active: true },
    { id: 'nonveg-dinner', label: 'Non-veg dinner thali (per person / night)', pricePerPerson: 450, active: true },
    { id: 'bonfire', label: 'Bonfire setup (per person / night)', pricePerPerson: 50, active: true },
  ],
  contact: {
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? '',
    whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '',
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '',
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || 'https://www.instagram.com/srushtifarmandresort/',
    address: 'J53V+MXP, Near Lane 2, Hanbarwadi, Maharashtra 416011',
  },
  policies: {
    checkIn: '12:00 PM',
    checkOut: '11:00 AM',
    cancellation:
      'Free cancellation up to 7 days before check-in. 50% refund between 7 and 3 days. No refund within 72 hours of check-in.',
    rules: [
      'Valid government photo ID required for every adult at check-in.',
      'Loud music is allowed until 10:00 PM in line with local rules.',
      'Children must be accompanied by an adult in and around the pool.',
      'Smoking only in the open areas; please keep the property litter-free.',
      'Guests are responsible for any damage to property or furnishings.',
    ],
  },
  reviews: { googleUrl: DEFAULT_GOOGLE_REVIEW_URL },
  hero: {
    videoMp4: '/media/video/hero-1080.mp4',
    videoWebm: '/media/video/hero-1080.webm',
    videoMobileMp4: '/media/video/hero-720.mp4',
    poster: '/media/video/hero-poster.webp',
  },
};

const r = (slug: string, name: string, tagline: string, description: string, amenities: string[], imageUrl: string, imageAlt: string, sort: number): Room => ({
  id: slug, slug, name, tagline, description, amenities, imageUrl, imageAlt, sort, active: true,
});

export const DEFAULT_ROOMS: Room[] = [
  r('entrance', 'The Courtyard', 'Arrive in laterite & bloom', 'Hand-cut laterite walls, a terracotta-tiled roof and a fountain shaded by frangipani welcome you into the farm.', ['parking', 'garden', 'photo'], '/media/photos/exterior/srushti-entrance.webp', 'Srushti Farm House entrance with laterite walls, fountain and flowering plants', 1),
  r('garden-view-bedroom', 'Garden-View Bedroom', 'Wake up to green', 'A calm bedroom under a vaulted wooden ceiling, with French doors that open straight onto the garden veranda.', ['bed', 'fan', 'wifi', 'garden'], '/media/photos/rooms/garden-view-bedroom.webp', 'Bedroom with vaulted wooden ceiling and French doors to the garden', 2),
  r('orchard-bedroom', 'Orchard Bedroom', 'Timber, light & leaves', 'Warm timber-panelled ceiling and tall windows framing the plants outside — made for slow mornings.', ['bed', 'fan', 'wifi', 'garden'], '/media/photos/rooms/orchard-bedroom.webp', 'Bedroom with timber ceiling and tall windows facing greenery', 3),
  r('family-hall', 'The Family Hall', 'Room for everyone', 'A spacious marble-floored hall beneath a soaring wooden roof — space for the whole group to gather, play and unwind.', ['group', 'fan', 'games', 'music'], '/media/photos/rooms/family-hall.webp', 'Large hall with marble floor and wooden ceiling', 4),
  r('swimming-pool', 'The Pool', 'Blue water, open skies', 'A kidney-shaped mosaic pool with a separate shallow kids’ pool, ringed by a stone deck and landscaped hedges.', ['pool', 'kids', 'photo'], '/media/photos/pool/swimming-pool.webp', 'Blue mosaic swimming pool with kids pool and landscaped garden', 5),
  r('jhula-pavilion', 'Jhula Pavilion', 'Swing above the pool', 'A traditional wooden jhula swings gently in the pavilion, with a front-row view of the pool and gardens.', ['swing', 'pool', 'photo'], '/media/photos/dining/jhula-pavilion.webp', 'Wooden jhula swing in pavilion overlooking the pool', 6),
  r('party-pavilion', 'Celebration Pavilion', 'Dine, dance, celebrate', 'A huge covered pavilion with marble flooring and a music system — perfect for dinners, birthdays and get-togethers.', ['music', 'dining', 'group'], '/media/photos/dining/party-pavilion.webp', 'Covered pavilion with tiled roof, marble floor and speakers', 7),
  r('gardens', 'The Gardens', 'Hedges, grasses & golden hour', 'Manicured hedges, golden grasses and stone pathways wind between the cottages — ideal for bonfire evenings.', ['lawn', 'bonfire', 'garden'], '/media/photos/lawn/garden-cottages.webp', 'Landscaped garden with hedges beside the cottages', 8),
];

export const DEFAULT_GALLERY: GalleryImage[] = [
  ['/media/photos/exterior/srushti-entrance.webp', 'Laterite-stone farmhouse with the Srushti Farm House sign, a frangipani tree, fountain and flowering lantana', 'exterior', 1280, 963],
  ['/media/photos/pool/swimming-pool.webp', 'Kidney-shaped blue mosaic swimming pool with a kids’ pool and landscaped hedges', 'pool', 1280, 960],
  ['/media/photos/rooms/garden-view-bedroom.webp', 'Bedroom with vaulted wooden ceiling and French doors to the garden veranda', 'rooms', 1280, 960],
  ['/media/photos/dining/jhula-pavilion.webp', 'Traditional wooden jhula swing in the pavilion, overlooking the pool', 'dining', 963, 1280],
  ['/media/photos/lawn/garden-cottages.webp', 'Landscaped garden with red-leaf hedges and golden grasses beside the cottages', 'lawn', 1280, 960],
  ['/media/photos/rooms/orchard-bedroom.webp', 'Bedroom with timber-panelled ceiling and tall windows facing greenery', 'rooms', 1280, 960],
  ['/media/photos/dining/party-pavilion.webp', 'Covered pavilion with tiled roof, marble floor, speakers and seating', 'dining', 960, 1280],
  ['/media/photos/rooms/family-hall.webp', 'Spacious hall with marble floor and soaring wooden ceiling', 'rooms', 1280, 960],
  ['/media/photos/lawn/pavilion-garden.webp', 'Open-air pavilion behind manicured hedges and a stone-paved pool deck', 'lawn', 1280, 960],
].map(([url, alt, category, width, height], i) => ({
  id: String(url), url: String(url), alt: String(alt), category: category as GalleryImage['category'], width: Number(width), height: Number(height), sort: i,
}));

export const DEFAULT_MENU: MenuItem[] = (
  [
    ['Mutton Thali', 'मटण थाळी', 'Mutton plate, chicken plate, egg curry, tambda & pandhra rassa, solkadhi, 3 chapati, rice (unlimited)', 'मटण प्लेट, चिकन प्लेट, अंडा करी, तांबडा-पांढरा रस्सा, सोलकढी, ३ चपाती, राईस (अनलिमिटेड)', 'thali', 300, false],
    ['Chicken Thali', 'चिकन थाळी', 'Chicken plate, egg curry, tambda & pandhra rassa, solkadhi, 3 chapati, rice (unlimited)', 'चिकन प्लेट, अंडा करी, तांबडा-पांढरा रस्सा, सोलकढी, ३ चपाती, राईस (अनलिमिटेड)', 'thali', 250, false],
    ['Shahakari (Veg) Thali', 'शाहकारी थाळी', 'Paneer plate, mix bhaji / akkha masoor, dal tadka, solkadhi, shrikhand (1 vati), papad, 3 chapati, rice (unlimited)', 'पनीर प्लेट, मिक्स भाजी / अख्खा मसूर, डाल तडका, सोलकढी, श्रीखंड (१ वाटी), पापड, ३ चपाती, राईस (अनलिमिटेड)', 'thali', 250, true],
    ['Tea', 'चहा', '', '', 'breakfast', 10, true],
    ['Coffee', 'कॉफी', '', '', 'breakfast', 20, true],
    ['Poha', 'पोहे', '', '', 'breakfast', 30, true],
    ['Upma', 'उपमा', '', '', 'breakfast', 30, true],
    ['Vada Pav', 'वडा पाव', '', '', 'breakfast', 25, true],
    ['Kanda Bhaji', 'कांदा भजी', '', '', 'breakfast', 25, true],
    ['Udid Vada', 'उडीद वडा', '', '', 'breakfast', 50, true],
    ['Misal', 'मिसळ', '', '', 'breakfast', 50, true],
  ] as const
).map(([name, nameMr, description, descriptionMr, category, price, isVeg], i) => ({
  id: `default-${i}`, name, nameMr, description: description || null, descriptionMr: descriptionMr || null, category, price, isVeg, imageUrl: null, available: true, sort: i,
}));

export const FAQ = [
  {
    q: 'Is the whole farmhouse booked for my group?',
    a: 'Yes. Srushti is rented to one group at a time, so the pool, gardens, pavilions and rooms are all yours for the stay.',
  },
  {
    q: 'How is the price calculated?',
    a: 'The group package is ₹6,000 per night for up to 10 guests. Smaller groups pay ₹650 per person per night (never more than ₹6,000). Each guest beyond 10 is ₹650 per night extra.',
  },
  {
    q: 'Can we bring our own food or order meals?',
    a: 'Home-style Maharashtrian meals can be added while booking or ordered from the menu during your stay. Tell us about any dietary needs in “Special requests”.',
  },
  {
    q: 'Which payment methods do you accept?',
    a: 'Pay a ₹1,000 advance by UPI when you book (scan the QR or tap “Pay with UPI app”) and share the UTR number. The balance is paid at check-in.',
  },
  {
    q: 'Is the pool safe for children?',
    a: 'There is a separate shallow kids’ pool. Children must always be supervised by an adult around the water.',
  },
  {
    q: 'Can we host a birthday or small celebration?',
    a: 'Absolutely — the covered celebration pavilion with its music system is perfect for parties. Mention your plans in “Special requests” so we can prepare.',
  },
];
