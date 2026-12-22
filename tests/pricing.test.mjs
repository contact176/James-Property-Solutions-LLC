import test from 'node:test';
import assert from 'node:assert/strict';
import { PRICING, CATEGORIES, priceForQuarters, quartersFor, priceQuote, adminLineItems, describeQuarters } from '../src/pricing.mjs';

const a = (items, min, max, extra = {}) => ({ items, loadEstimate: { min, max }, photoQuality: 'good', allItemsVisible: true, heavyMaterial: false, hazardousMaterial: false, ...extra });

test('approved price table (2026-12-16, single item $89 from 2026-12-22)', () => {
  assert.equal(PRICING.singleItem, 89);
  assert.deepEqual([1, 2, 3, 4].map((q) => priceForQuarters(q)), [110, 175, 240, 300]);
  assert.deepEqual([5, 6, 7, 8].map((q) => priceForQuarters(q)), [365, 425, 485, 545], 'second load: share of $245, rounded up to $5');
  for (let q = 2; q <= 12; q++) assert.ok(priceForQuarters(q) > priceForQuarters(q - 1), `price rises with size at ${q}`);
  assert.deepEqual(Object.fromEntries(Object.entries(PRICING.extras).map(([k, v]) => [k, v.price])), { refrigerant: 35, tire: 10, mattress: 15, screen: 20, stairs: 30 });
  assert.equal(PRICING.extraLoadPrice, 245);
  assert.throws(() => priceForQuarters(0));
});

test('quarter rounding forgives tiny overruns but never rounds down a real quarter', () => {
  assert.equal(quartersFor(0.01), 1);
  assert.equal(quartersFor(0.25), 1);
  assert.equal(quartersFor(0.28), 1);
  assert.equal(quartersFor(0.3), 2);
  assert.equal(quartersFor(1.0), 4);
  assert.equal(quartersFor(0), 0);
  assert.equal(describeQuarters(2), 'half of a truckload');
  assert.equal(describeQuarters(6), '1 truckload and half of another');
});

test('couches are priced by the space they take, never as a single item (owner decision 2026-12-22)', () => {
  const sofa = priceQuote(a([{ category: 'sofa', count: 1 }], 0.4, 0.45));
  assert.equal(sofa.status, 'priced');
  assert.equal(sofa.base.kind, 'space');
  assert.equal(sofa.display, '$175', 'half of a truckload');
  assert.equal(priceQuote(a([{ category: 'sofa', count: 1 }], 0.4, 0.55)).display, '$175–$240');
  assert.equal(priceQuote(a([{ category: 'loveseat', count: 1 }], 0.25, 0.3)).base.kind, 'space');
  assert.ok(CATEGORIES.sofa.bySpace && CATEGORIES.loveseat.bySpace && CATEGORIES.sectional_sofa.bySpace);
});

test('one small or medium item that is not a couch is a single-item pickup at $89', () => {
  for (const category of ['dresser', 'chair', 'washer', 'recliner']) {
    const r = priceQuote(a([{ category, count: 1 }], CATEGORIES[category].load * 0.9, CATEGORIES[category].load));
    assert.equal(r.base.kind, 'single', category);
    assert.equal(r.display, '$89', category);
  }
});

test('one fridge the customer told us about: single item plus refrigerant fee', () => {
  const r = priceQuote(a([{ category: 'refrigerator', count: 1 }], 0.25, 0.35), { extras: { refrigerant: 1 } });
  assert.equal(r.display, '$124');
  assert.deepEqual(r.extras.map((e) => [e.key, e.count, e.amount]), [['refrigerant', 1, 35]]);
  assert.deepEqual(r.unconfirmedExtras, []);
});

test('an extra the AI thinks it sees is flagged for Patrick, not charged', () => {
  const r = priceQuote(a([{ category: 'refrigerator', count: 1 }, { category: 'mattress', count: 2 }], 0.6, 0.7), { extras: { mattress: 1 } });
  assert.equal(r.display, '$255', '$240 three-quarter load + one declared mattress');
  assert.deepEqual(r.unconfirmedExtras.map((e) => [e.key, e.seen, e.declared]), [['refrigerant', 1, 0], ['mattress', 2, 1]]);
});

test('a sectional is too big for the single-item price', () => {
  const r = priceQuote(a([{ category: 'sectional_sofa', count: 1 }], 0.8, 1));
  assert.equal(r.status, 'priced');
  assert.equal(r.display, '$300');
});

test('garage pile around half a load gives a tight range', () => {
  const r = priceQuote(a([{ category: 'box', count: 8 }, { category: 'trash_bag', count: 5 }, { category: 'bicycle', count: 1 }, { category: 'grill', count: 1 }], 0.4, 0.6));
  assert.equal(r.status, 'priced');
  assert.equal(r.display, '$175–$240');
});

test('mattress set adds the disposal fee per piece', () => {
  const r = priceQuote(a([{ category: 'mattress', count: 1 }, { category: 'box_spring', count: 1 }, { category: 'bed_frame', count: 1 }], 0.35, 0.45), { extras: { mattress: 2 } });
  assert.equal(r.display, '$205');
  assert.equal(r.extras[0].amount, 30);
});

test('customer-declared extras count when the photos miss them', () => {
  const r = priceQuote(a([{ category: 'chair', count: 3 }], 0.15, 0.2), { extras: { tire: 4 } });
  assert.equal(r.display, '$150');
  assert.equal(r.extras[0].count, 4);
});

test('declared count is charged even when the photos show more', () => {
  const r = priceQuote(a([{ category: 'tire', count: 6 }], 0.25, 0.3), { extras: { tire: 2 } });
  assert.equal(r.extras[0].count, 2);
  assert.equal(r.unconfirmedExtras[0].seen, 6);
});

test('two full loads are instant; more goes to Patrick', () => {
  assert.equal(priceQuote(a([{ category: 'other_large', count: 9 }], 1.8, 2)).display, '$545');
  const big = priceQuote(a([{ category: 'other_large', count: 15 }], 2.5, 3));
  assert.equal(big.status, 'review');
  assert.equal(big.reasons[0], 'too_big');
  assert.match(big.message, /two truckloads/);
});

test('heavy and hazardous material always go to Patrick', () => {
  assert.deepEqual(priceQuote(a([{ category: 'concrete_brick_or_rock', count: 1 }], 0.2, 0.3)).reasons, ['heavy']);
  assert.deepEqual(priceQuote(a([{ category: 'chair', count: 1 }], 0.05, 0.1), { heavy: true }).reasons, ['heavy']);
  assert.deepEqual(priceQuote(a([{ category: 'chair', count: 1 }], 0.05, 0.1, { hazardousMaterial: true })).reasons, ['hazardous']);
  assert.ok(priceQuote(a([{ category: 'piano', count: 1 }], 0.4, 0.5)).reasons.includes('heavy'));
});

test('unclear, partial or empty photos go to Patrick', () => {
  assert.deepEqual(priceQuote(a([{ category: 'chair', count: 1 }], 0.05, 0.1, { photoQuality: 'poor' })).reasons, ['unclear']);
  assert.deepEqual(priceQuote(a([{ category: 'chair', count: 1 }], 0.05, 0.1, { allItemsVisible: false })).reasons, ['not_visible']);
  assert.ok(priceQuote(a([], 0.1, 0.2)).reasons.includes('no_items'));
  assert.ok(priceQuote(a([{ category: 'not_a_category', count: 3 }], 0.1, 0.2)).reasons.includes('no_items'));
});

test('AI volume and item sizes that disagree go to Patrick', () => {
  const r = priceQuote(a([{ category: 'chair', count: 2 }], 0.8, 1));
  assert.equal(r.status, 'review');
  assert.ok(r.reasons.includes('uncertain'));
  assert.equal(priceQuote(a([{ category: 'chair', count: 1 }], 0.05, 0.9)).status, 'review');
});

test('invalid AI numbers fail closed', () => {
  for (const est of [{ min: -1, max: 1 }, { min: 0.5, max: 0.2 }, { min: 'x', max: 1 }, { min: 0.1, max: 50 }, null]) {
    const r = priceQuote({ ...a([{ category: 'chair', count: 1 }], 0, 0), loadEstimate: est });
    assert.equal(r.status, 'review', JSON.stringify(est));
  }
  assert.equal(priceQuote(null).status, 'review');
  assert.equal(priceQuote(a([{ category: 'chair', count: -4 }], 0.1, 0.2)).status, 'review');
});

test('counts are capped so a bad AI answer cannot explode the extras', () => {
  const r = priceQuote(a([{ category: 'tire', count: 5000 }], 0.25, 0.3));
  assert.equal(r.status, 'review');
});

test('item names that are not real categories are ignored, never crash the price', () => {
  for (const category of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf']) {
    const alone = priceQuote(a([{ category, count: 2 }], 0.5, 0.6));
    assert.equal(alone.status, 'review', category);
    assert.deepEqual(alone.reasons.includes('no_items'), true, category);
    const mixed = priceQuote(a([{ category, count: 2 }, { category: 'chair', count: 1 }], 0.05, 0.06));
    assert.equal(mixed.display, '$89', category);
  }
});

test('more than 10 declared special-fee items go to Patrick instead of an instant price', () => {
  assert.equal(PRICING.maxInstantExtras, 10);
  const items = [{ category: 'chair', count: 3 }];
  const ten = priceQuote(a(items, 0.15, 0.2), { extras: { tire: 6, mattress: 4 } });
  assert.equal(ten.status, 'priced');
  assert.equal(ten.display, '$230', '$110 quarter load + 6 tires + 4 mattresses');
  for (const extras of [{ tire: 11 }, { tire: 6, mattress: 5 }, { refrigerant: 20, tire: 20, mattress: 20, screen: 20, stairs: 20 }]) {
    const r = priceQuote(a(items, 0.15, 0.2), { extras });
    assert.equal(r.status, 'review', JSON.stringify(extras));
    assert.deepEqual(r.reasons, ['many_extras']);
    assert.match(r.message, /Patrick will price/);
  }
});

test('every category has a sane load share and known rule', () => {
  for (const [name, info] of Object.entries(CATEGORIES)) {
    assert.ok(info.load >= 0 && info.load <= 1, name);
    if (info.extra) assert.ok(PRICING.extras[info.extra], name);
    if (info.review) assert.ok(['heavy', 'hazardous'].includes(info.review), name);
  }
});

test('admin line items match the shown price', () => {
  const r = priceQuote(a([{ category: 'refrigerator', count: 1 }], 0.25, 0.35), { extras: { refrigerant: 1 } });
  assert.deepEqual(adminLineItems(r), [{ item: 'Single item pickup', price: 89 }, { item: 'Refrigerant removal (fridge, freezer, AC or dehumidifier) × 1', price: 35 }]);
  assert.deepEqual(adminLineItems({ status: 'review' }), []);
});

test('stairs fee: $30 per declared item over 50 lb, never guessed from photos', () => {
  const washer = priceQuote(a([{ category: 'washer', count: 1 }], 0.15, 0.18), { extras: { stairs: 1 } });
  assert.equal(washer.display, '$119');
  assert.deepEqual(washer.extras.map((e) => [e.key, e.count, e.amount]), [['stairs', 1, 30]]);
  assert.equal(priceQuote(a([{ category: 'washer', count: 1 }], 0.15, 0.18)).display, '$89', 'no stairs fee unless declared');
  assert.equal(priceQuote(a([{ category: 'dresser', count: 2 }], 0.4, 0.5), { extras: { stairs: 2 } }).display, '$235');
});
