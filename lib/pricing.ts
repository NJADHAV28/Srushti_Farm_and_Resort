/**
 * Pricing rules — pure functions shared by the live calculator (client) and the
 * booking API (server). The server ALWAYS recomputes the price; client values are display-only.
 *
 *   if guests <= groupSize: price = min(guests × perPersonRate, groupPrice)
 *   if guests  > groupSize: price = groupPrice + (guests − groupSize) × extraPersonRate
 *   total = price × nights
 *
 * Online bookings pay an ADVANCE (default ₹1,000, never more than the total) by UPI;
 * the balance is paid at check-in.
 */

export type PricingConfig = {
  groupPrice: number; // ₹6,000
  groupSize: number; // 10
  perPersonRate: number; // ₹650
  extraPersonRate: number; // ₹650
  maxGuests: number;
  maxNights: number;
  advanceAmount: number; // ₹1,000 paid online by UPI
};

export type Addon = { id: string; label: string; labelMr?: string; pricePerPerson: number; active: boolean };

export const DEFAULT_PRICING: PricingConfig = {
  groupPrice: 6000,
  groupSize: 10,
  perPersonRate: 650,
  extraPersonRate: 650,
  maxGuests: 40,
  maxNights: 14,
  advanceAmount: 1000,
};

export function nightlyPrice(guests: number, cfg: PricingConfig = DEFAULT_PRICING): number {
  if (!Number.isInteger(guests) || guests < 1) throw new RangeError('guests must be a positive integer');
  if (guests <= cfg.groupSize) return Math.min(guests * cfg.perPersonRate, cfg.groupPrice);
  return cfg.groupPrice + (guests - cfg.groupSize) * cfg.extraPersonRate;
}

export type Quote = {
  guests: number;
  nights: number;
  perNight: number;
  roomTotal: number;
  addons: { id: string; label: string; pricePerPerson: number; amount: number }[];
  addonsTotal: number;
  total: number;
  /** paid online by UPI to confirm the booking */
  advance: number;
  /** paid at check-in */
  balance: number;
  /** true when the group package cap kicked in (guests × rate would have been more) */
  groupCapApplied: boolean;
};

export function quoteStay(
  guests: number,
  nights: number,
  cfg: PricingConfig = DEFAULT_PRICING,
  selectedAddonIds: string[] = [],
  addonCatalog: Addon[] = [],
): Quote {
  if (!Number.isInteger(nights) || nights < 1) throw new RangeError('nights must be a positive integer');
  const perNight = nightlyPrice(guests, cfg);
  const roomTotal = perNight * nights;
  const addons = addonCatalog
    .filter((a) => a.active && selectedAddonIds.includes(a.id))
    .map((a) => ({ id: a.id, label: a.label, pricePerPerson: a.pricePerPerson, amount: a.pricePerPerson * guests * nights }));
  const addonsTotal = addons.reduce((s, a) => s + a.amount, 0);
  return {
    guests,
    nights,
    perNight,
    roomTotal,
    addons,
    addonsTotal,
    total: roomTotal + addonsTotal,
    advance: advanceFor(roomTotal + addonsTotal, cfg),
    balance: roomTotal + addonsTotal - advanceFor(roomTotal + addonsTotal, cfg),
    groupCapApplied: guests <= cfg.groupSize && guests * cfg.perPersonRate > cfg.groupPrice,
  };
}

/** The online advance: the configured amount, but never more than the booking total. */
export function advanceFor(total: number, cfg: PricingConfig = DEFAULT_PRICING): number {
  const a = Number.isFinite(cfg.advanceAmount) ? cfg.advanceAmount : DEFAULT_PRICING.advanceAmount;
  return Math.max(0, Math.min(Math.round(a), total));
}

export const formatINR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
