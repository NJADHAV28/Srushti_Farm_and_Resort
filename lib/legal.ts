import type { Contact, SiteSettings } from './types';
import { SITE } from './content';

/**
 * Privacy Policy, Terms of Service and Cookie Policy.
 *
 * The text describes what this website really does — keep it in step with the code:
 *  • booking form → name, mobile, email, dates, guests, extras, requests (+ UPI reference if paid)
 *  • stored in Supabase (database + photo storage); emails via Resend; owner alerts via WhatsApp
 *  • no analytics, no advertising, no tracking pixels; the Google Map loads only after consent
 *
 * Bump LEGAL_VERSION whenever the meaning changes: each online booking stores the version the
 * guest accepted (bookings.consent_version).
 */
export const LEGAL_VERSION = '2026-12-28';
export const LEGAL_UPDATED = '28 December 2026';

export type LegalKind = 'privacy' | 'terms' | 'cookies';

/** A section: heading + paragraphs; a paragraph that is an array renders as a bullet list. */
export type LegalSection = { h: string; p: (string | string[])[] };

type Ctx = { settings: SiteSettings; holdMinutes: number };

const addressLine = () =>
  `${SITE.address.plusCode}, ${SITE.address.street}, ${SITE.address.locality}, ${SITE.address.region} ${SITE.address.postalCode}, India`;

function contactLines(c: Contact): string[] {
  return [
    c.email && `Email: ${c.email}`,
    c.phone && `Phone: ${c.phone.replace(/^\+91/, '+91 ')}`,
    c.whatsapp && c.whatsapp !== c.phone && `WhatsApp: ${c.whatsapp.replace(/^\+91/, '+91 ')}`,
    `Post: ${SITE.name}, ${addressLine()}`,
  ].filter(Boolean) as string[];
}

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

function privacy({ settings }: Ctx): LegalSection[] {
  const c = settings.contact;
  return [
    {
      h: 'Who we are',
      p: [
        `${SITE.name} ("we", "us") runs this website and the farmhouse at ${addressLine()}. We decide how the personal data described here is used (we are the "Data Fiduciary" under India's Digital Personal Data Protection Act, 2023).`,
      ],
    },
    {
      h: 'What we collect',
      p: [
        'Only what we need to handle your stay:',
        [
          'When you book: your name, mobile number, email address, check-in and check-out dates, number of guests, the extras you choose and anything you write in "Special requests".',
          'When you pay the advance by UPI: the UPI transaction reference (UTR) you enter. The payment itself happens in your UPI app — we never see your bank account, card or UPI PIN.',
          'When you send a review on this website: your name, your city if you give it, your rating and your text. We show them publicly on this website only after you agree and we have read the review. Reviews you write on Google are handled by Google.',
          'When you call or WhatsApp us: the details you share in that conversation.',
          'For security: your IP address, used for a short time to block abuse (for example, too many booking attempts). These counters are deleted within a day.',
          'On your own device: your language, light/dark theme and cookie choice (see the Cookie Policy).',
        ],
        'We do not use analytics, advertising or tracking tools, and we do not build profiles of visitors.',
      ],
    },
    {
      h: 'Why we use it',
      p: [
        [
          'To reserve your dates, confirm your booking and send you the booking details.',
          'To check your advance payment and keep payment records.',
          'To contact you about your stay (arrival, changes, questions you ask).',
          'To keep the website secure and prevent fake or abusive bookings.',
          'To meet our legal duties, such as tax and accounting records.',
        ],
        'You give consent by ticking the box on the booking form. We do not send marketing messages, and we never sell or rent your data.',
      ],
    },
    {
      h: 'Who we share it with',
      p: [
        'Only with service providers that help us run the booking system, and only what each one needs:',
        [
          'Supabase — stores the booking database and the website photos.',
          'Our website hosting provider — runs the website.',
          'Resend — delivers booking emails.',
          'WhatsApp (Meta), through our alert service — sends the booking details to the owner\'s own WhatsApp so we can respond quickly.',
          'Google — only if you choose to load the map; Google then handles the data it receives under its own privacy policy.',
        ],
        'Some of these providers may store data on servers outside India. We may also share data when the law requires it, for example with tax or police authorities.',
      ],
    },
    {
      h: 'How long we keep it',
      p: [
        'We keep booking details for as long as we need them for your stay and to meet legal record-keeping duties (for example tax and accounting rules), and then delete them. You can ask us to delete details we no longer need at any time.',
      ],
    },
    {
      h: 'How we protect it',
      p: [
        'The website uses an encrypted (HTTPS) connection. Booking data is kept in a database that only the website server can reach, the admin panel is protected by a strong hashed password with lock-out after repeated failures, and only the owner can see booking details.',
      ],
    },
    {
      h: 'Your rights',
      p: [
        'Under the Digital Personal Data Protection Act, 2023 you can:',
        [
          'ask what personal data we hold about you and how we use it;',
          'ask us to correct, complete or update it;',
          'ask us to delete it, when we no longer need it for your booking or the law;',
          'withdraw your consent (this will not affect a stay that is already completed, and we may still keep records the law requires);',
          'nominate another person to use these rights for you;',
          'complain to us, and if you are not satisfied, to the Data Protection Board of India.',
        ],
        'To use any of these rights, contact us using the details below. We reply as soon as we can, normally within 7 days.',
      ],
    },
    { h: 'Children', p: ['Bookings must be made by an adult (18 years or older). We do not knowingly collect data directly from children.'] },
    { h: 'Contact and grievances', p: ['For any privacy question or complaint, contact the owner:', contactLines(c)] },
    { h: 'Changes', p: [`We will update this page if our practices change. The date at the top shows the latest version (${LEGAL_UPDATED}).`] },
  ];
}

function terms({ settings, holdMinutes }: Ctx): LegalSection[] {
  const { pricing, policies, contact } = settings;
  return [
    {
      h: 'About these terms',
      p: [
        `These terms apply when you book a stay at ${SITE.name}, ${addressLine()}, through this website, by phone or on WhatsApp. By booking, you agree to them.`,
      ],
    },
    {
      h: 'Bookings',
      p: [
        [
          'The farmhouse is booked by one group at a time. The person who books must be 18 or older and is responsible for the whole group.',
          `The price is calculated from the number of guests and nights as shown on the booking page at the time you book (up to ${pricing.groupSize} guests: ${inr(pricing.perPersonRate)} per person, at most ${inr(pricing.groupPrice)} per night; each guest above ${pricing.groupSize}: ${inr(pricing.extraPersonRate)} per night). Extras you choose are added to the total.`,
          'Please tell us the correct number of guests. Additional guests on arrival are charged at the same per-person rate and are allowed only if space permits.',
        ],
      ],
    },
    {
      h: 'Advance payment and confirmation',
      p: [
        [
          `An advance of ${inr(pricing.advanceAmount)} is paid by UPI to reserve your dates. After you pay, enter the UPI reference (UTR) on the website.`,
          `Your dates are held for ${holdMinutes} minutes while you pay. If no payment is made in that time, the dates are released.`,
          'The booking is confirmed once we have checked that the payment has reached us. Until then its status shows as "pending verification".',
          'The balance is payable at check-in.',
        ],
      ],
    },
    {
      h: 'Cancellation and changes',
      p: [
        policies.cancellation || 'Please contact us to cancel or change your booking.',
        'Refunds, where due, are paid back to the account the advance came from.',
      ],
    },
    {
      h: 'During your stay',
      p: [
        `Check-in is from ${policies.checkIn} and check-out is by ${policies.checkOut}.`,
        ...(policies.rules.length ? ['House rules:', policies.rules] : []),
        [
          'Children must be supervised by an adult at all times, especially near the swimming pool.',
          'Guests are responsible for any damage they cause to the property and must follow the law, including on noise and alcohol.',
          'We may ask a guest to leave, without refund, if their behaviour puts people or the property at risk.',
        ],
      ],
    },
    {
      h: 'Food and menu',
      p: ['Meals are prepared on request. Menu items and prices shown on the website may change with the season; the price confirmed with you applies.'],
    },
    {
      h: 'Our responsibility',
      p: [
        'We take care to keep the farmhouse safe and the website information accurate. To the extent the law allows, we are not responsible for losses that we could not reasonably foresee or prevent, and our total responsibility for a booking is limited to the amount you paid for it. Nothing in these terms limits your rights under Indian consumer law.',
      ],
    },
    {
      h: 'Website',
      p: [
        'All photos on this website are of the real property. You may not copy the website content or photos for commercial use without our permission. Do not misuse the website, for example by making fake bookings or trying to break its security.',
      ],
    },
    { h: 'Law and disputes', p: ['These terms are governed by the laws of India. Any dispute will be handled by the courts at Kolhapur, Maharashtra. Please contact us first — most issues can be sorted out quickly.'] },
    { h: 'Contact', p: [contactLines(contact)] },
  ];
}

function cookies(): LegalSection[] {
  return [
    {
      h: 'Summary',
      p: [
        'This website does not use advertising or analytics cookies and does not track you. It only stores what it needs to work, and the Google Map loads only if you allow it.',
      ],
    },
    {
      h: 'What we store',
      p: [
        [
          '"lang" cookie (preference, 1 year): remembers the language you chose. Set only when you use the language switch.',
          '"sfr-theme" (your browser\'s local storage): remembers light or dark mode, if you change it.',
          '"sfr-consent" (local storage): remembers your choice in the cookie banner.',
          '"sfr_admin_session" cookie (strictly necessary, 8 hours): only for the owner when signed in to the admin panel. Visitors never receive it.',
        ],
        'None of these are shared with anyone or used to identify you.',
      ],
    },
    {
      h: 'Third-party content',
      p: [
        'Google Maps: the map in the "Visit" section is provided by Google. When it loads, Google may set its own cookies and receive your IP address. It loads only after you choose "Allow Google Map" in the banner or "Show Google Map" on the map itself. You can always use the "Directions" button instead, which opens Google Maps in a new tab.',
        'Links to Instagram, Facebook, YouTube and WhatsApp open those services in a new tab; their own policies apply there.',
      ],
    },
    {
      h: 'Changing your choice',
      p: [
        'Use "Cookie settings" at the bottom of every page to change your choice at any time. You can also delete cookies and site data in your browser settings.',
      ],
    },
  ];
}

export function legalSections(kind: LegalKind, ctx: Ctx): LegalSection[] {
  if (kind === 'privacy') return privacy(ctx);
  if (kind === 'terms') return terms(ctx);
  return cookies();
}
