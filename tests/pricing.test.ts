import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nightlyPrice, quoteStay, DEFAULT_PRICING } from '../lib/pricing.ts';

// The rule from the brief:
//   if guests <= 10: price = min(guests × 650, 6000)
//   if guests  > 10: price = 6000 + (guests − 10) × 650
//   total = price × nights
const reference = (g: number) => (g <= 10 ? Math.min(g * 650, 6000) : 6000 + (g - 10) * 650);

test('nightly price matches the brief for 1–40 guests', () => {
  for (let g = 1; g <= 40; g++) assert.equal(nightlyPrice(g), reference(g), `guests=${g}`);
});

test('key examples', () => {
  assert.equal(nightlyPrice(1), 650);
  assert.equal(nightlyPrice(4), 2600);
  assert.equal(nightlyPrice(9), 5850);
  assert.equal(nightlyPrice(10), 6000); // 10 × 650 = 6500 → capped at 6000
  assert.equal(nightlyPrice(11), 6650);
  assert.equal(nightlyPrice(15), 9250);
});

test('total = price × nights, plus per-person-per-night add-ons', () => {
  const q = quoteStay(12, 3, DEFAULT_PRICING, ['breakfast'], [
    { id: 'breakfast', label: 'Breakfast', pricePerPerson: 150, active: true },
    { id: 'off', label: 'Inactive', pricePerPerson: 999, active: false },
  ]);
  assert.equal(q.perNight, 7300);
  assert.equal(q.roomTotal, 21900);
  assert.equal(q.addonsTotal, 150 * 12 * 3);
  assert.equal(q.total, 21900 + 5400);
});

test('inactive or unknown add-ons are ignored; group cap flag', () => {
  const q = quoteStay(10, 1, DEFAULT_PRICING, ['off', 'nope'], [{ id: 'off', label: 'x', pricePerPerson: 999, active: false }]);
  assert.equal(q.total, 6000);
  assert.equal(q.groupCapApplied, true);
  assert.equal(quoteStay(9, 1).groupCapApplied, false);
});

test('rejects invalid input', () => {
  assert.throws(() => nightlyPrice(0));
  assert.throws(() => nightlyPrice(2.5));
  assert.throws(() => quoteStay(5, 0));
});
