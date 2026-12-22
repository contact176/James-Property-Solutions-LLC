// Instant-quote pricing for James Property Solutions LLC.
// Prices approved by Patrick on 2026-12-16; single item raised to $89 and couches priced by space on 2026-12-22. Everything here is plain data so it can be tuned
// after real jobs without touching the quote logic.

export const PRICING = Object.freeze({
  version: 'jps-pricing-2026-12-22',
  // One "load" is a 6-foot pickup bed filled level with the top of the bed sides.
  loadCubicYards: 2,
  singleItem: 89,
  // A single item larger than this share of a load is priced by space instead.
  singleItemMaxLoad: 0.5,
  quarterPrices: { 1: 110, 2: 175, 3: 240, 4: 300 },
  // Each load after the first (owner decision 2026-12-16). A partly full extra load pays its share, rounded up to $5.
  extraLoadPrice: 245,
  // Larger jobs are priced by Patrick (walk-through or photos), not instantly.
  maxInstantLoads: 2,
  // Estimates are rounded up to the next quarter load, ignoring tiny overruns.
  quarterTolerance: 0.15,
  // More special-fee items than this (all kinds together) go to Patrick instead of an instant price.
  maxInstantExtras: 10,
  extras: Object.freeze({
    refrigerant: { label: 'Refrigerant removal (fridge, freezer, AC or dehumidifier)', price: 35 },
    tire: { label: 'Tire disposal', price: 10 },
    mattress: { label: 'Mattress or box spring disposal', price: 15 },
    screen: { label: 'TV or monitor recycling', price: 20 },
    // Owner decision 2026-12-16: items over 50 lb carried up or down stairs.
    stairs: { label: 'Stairs carry, item over 50 lb', price: 30 }
  })
});

// Item categories the photo AI may return, with a typical share of one load (assumptions, tunable)
// and any extra fee or review rule. "review" sends the request to Patrick. "bySpace" items never get the
// single-item price (owner decision 2026-12-22: couches are priced by the space they take).
export const CATEGORIES = Object.freeze({
  sofa: { load: 0.45, bySpace: true },
  sectional_sofa: { load: 0.9, bySpace: true },
  loveseat: { load: 0.3, bySpace: true },
  recliner: { load: 0.2 },
  chair: { load: 0.06 },
  mattress: { load: 0.15, extra: 'mattress' },
  box_spring: { load: 0.15, extra: 'mattress' },
  bed_frame: { load: 0.1 },
  dresser: { load: 0.2 },
  nightstand: { load: 0.04 },
  table: { load: 0.15 },
  desk: { load: 0.2 },
  bookshelf: { load: 0.12 },
  cabinet: { load: 0.15 },
  tv_or_monitor: { load: 0.05, extra: 'screen' },
  refrigerator: { load: 0.3, extra: 'refrigerant' },
  freezer: { load: 0.25, extra: 'refrigerant' },
  air_conditioner: { load: 0.05, extra: 'refrigerant' },
  dehumidifier: { load: 0.03, extra: 'refrigerant' },
  washer: { load: 0.18 },
  dryer: { load: 0.18 },
  stove: { load: 0.18 },
  dishwasher: { load: 0.1 },
  water_heater: { load: 0.1 },
  microwave_or_small_appliance: { load: 0.02 },
  grill: { load: 0.12 },
  exercise_equipment: { load: 0.25 },
  bicycle: { load: 0.06 },
  lawn_mower: { load: 0.1 },
  tire: { load: 0.05, extra: 'tire' },
  trash_bag: { load: 0.03 },
  box: { load: 0.025 },
  yard_waste: { load: 0.04 },
  carpet: { load: 0.1 },
  wood_or_building_debris: { load: 0.1 },
  toys_or_clutter: { load: 0.02 },
  other_small: { load: 0.02 },
  other_large: { load: 0.2 },
  // Heavy loads hit the truck's weight limit (about 1,200 lb) long before it is full.
  concrete_brick_or_rock: { load: 0.1, review: 'heavy' },
  dirt_or_gravel: { load: 0.1, review: 'heavy' },
  roofing_shingles: { load: 0.1, review: 'heavy' },
  piano: { load: 0.5, review: 'heavy' },
  hot_tub: { load: 1, review: 'heavy' },
  safe: { load: 0.1, review: 'heavy' },
  // Not accepted or needs special handling: Patrick decides.
  hazardous_material: { load: 0, review: 'hazardous' }
});

export const CATEGORY_NAMES = Object.freeze(Object.keys(CATEGORIES));
export const EXTRA_KEYS = Object.freeze(Object.keys(PRICING.extras));

export const REVIEW_MESSAGES = Object.freeze({
  heavy: 'Heavy material like concrete, dirt, shingles or a piano is priced by weight.',
  hazardous: 'Some items may need special handling, and chemicals, fuel, wet paint or medical waste can\'t be taken.',
  too_big: 'This looks like more than two truckloads, so Patrick will price the whole job himself.',
  unclear: 'The photos don\'t show the items clearly enough for an instant price.',
  uncertain: 'The amount is hard to judge from these photos.',
  not_visible: 'Some items aren\'t in the photos.',
  no_items: 'No items to haul were found in the photos.',
  many_extras: 'That\'s a lot of special items, so Patrick will price the job himself.',
  unavailable: 'The instant price isn\'t available right now.'
});

const money = (n) => Math.round(n);

/** Price for a number of quarter loads (1 quarter = 1/4 of a 6-ft pickup bed). */
export function priceForQuarters(quarters, pricing = PRICING) {
  if (!Number.isSafeInteger(quarters) || quarters < 1) throw new RangeError('quarters must be a positive integer');
  const fullLoads = Math.floor(quarters / 4);
  const rest = quarters % 4;
  let total = 0;
  if (fullLoads === 0) return pricing.quarterPrices[rest];
  total += pricing.quarterPrices[4] + (fullLoads - 1) * pricing.extraLoadPrice;
  if (rest > 0) total += Math.ceil((pricing.extraLoadPrice * rest) / 4 / 5) * 5;
  return total;
}

/** Rounds a share of a load up to whole quarters, forgiving tiny overruns. */
export function quartersFor(load, pricing = PRICING) {
  if (!Number.isFinite(load) || load <= 0) return 0;
  return Math.max(1, Math.ceil(load * 4 - pricing.quarterTolerance));
}

export function describeQuarters(quarters) {
  const full = Math.floor(quarters / 4);
  const rest = quarters % 4;
  const part = ['', 'a quarter', 'half', 'three quarters'][rest];
  if (!full) return `${part} of a truckload`;
  const loads = full === 1 ? '1 truckload' : `${full} truckloads`;
  return rest ? `${loads} and ${part} of another` : loads;
}

function clampCount(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? Math.min(n, 99) : 0;
}

/**
 * Turns a photo assessment into a customer price, or a reason Patrick must price it.
 * assessment: { items:[{category,count}], loadEstimate:{min,max} (share of one load),
 *               photoQuality:'good'|'fair'|'poor', allItemsVisible:boolean,
 *               heavyMaterial:boolean, hazardousMaterial:boolean }
 * declared: customer answers { extras:{refrigerant,tire,mattress,screen}, heavy:boolean }
 */
export function priceQuote(assessment, declared = {}, pricing = PRICING) {
  const reasons = new Set();
  if (!assessment || typeof assessment !== 'object') return review(['unavailable'], pricing);

  const items = [];
  for (const raw of Array.isArray(assessment.items) ? assessment.items : []) {
    // Own keys only: names like "constructor" must not reach Object.prototype.
    const info = Object.hasOwn(CATEGORIES, raw?.category) ? CATEGORIES[raw.category] : undefined;
    const count = clampCount(raw?.count);
    if (!info || !count) continue;
    items.push({ category: raw.category, count, info });
    if (info.review) reasons.add(info.review);
  }
  if (assessment.heavyMaterial === true || declared.heavy === true) reasons.add('heavy');
  if (assessment.hazardousMaterial === true) reasons.add('hazardous');
  if (assessment.photoQuality === 'poor') reasons.add('unclear');
  if (assessment.allItemsVisible === false) reasons.add('not_visible');

  const itemCount = items.reduce((sum, item) => sum + item.count, 0);
  if (!itemCount) reasons.add('no_items');

  // Two independent volume estimates: the AI's direct judgement and the sum of typical item sizes.
  const itemLoad = items.reduce((sum, item) => sum + item.count * item.info.load, 0);
  const min = Number(assessment.loadEstimate?.min);
  const max = Number(assessment.loadEstimate?.max);
  const aiValid = Number.isFinite(min) && Number.isFinite(max) && min > 0 && max >= min && max <= 20;
  if (!aiValid) reasons.add('uncertain');
  const low = aiValid ? Math.min(min, itemLoad || min) : itemLoad;
  const high = aiValid ? Math.max(max, itemLoad) : itemLoad;

  if (high > pricing.maxInstantLoads + pricing.quarterTolerance / 4) reasons.add('too_big');
  const lowQ = quartersFor(low, pricing);
  const highQ = quartersFor(high, pricing);
  if (highQ - lowQ > 1) reasons.add('uncertain');
  const declaredExtras = EXTRA_KEYS.reduce((sum, key) => sum + clampCount(declared.extras?.[key]), 0);
  if (declaredExtras > pricing.maxInstantExtras) reasons.add('many_extras');

  if (reasons.size) return review([...reasons], pricing, { items, itemLoad, low, high });

  // Extra fees come only from what the customer tells us. The photo AI sometimes "sees" a fridge or
  // mattress that is not there, so its sightings are passed to Patrick as a note, never charged.
  const seen = Object.fromEntries(EXTRA_KEYS.map((key) => [key, 0]));
  for (const item of items) if (item.info.extra) seen[item.info.extra] += item.count;
  const lineExtras = [];
  const unconfirmedExtras = [];
  for (const key of EXTRA_KEYS) {
    const count = clampCount(declared.extras?.[key]);
    if (count) lineExtras.push({ key, label: pricing.extras[key].label, count, unit: pricing.extras[key].price, amount: count * pricing.extras[key].price });
    if (seen[key] > count) unconfirmedExtras.push({ key, label: pricing.extras[key].label, seen: seen[key], declared: count });
  }
  const extrasTotal = lineExtras.reduce((sum, line) => sum + line.amount, 0);

  const single = itemCount === 1 && !items[0].info.bySpace && items[0].info.load <= pricing.singleItemMaxLoad && highQ <= 3;
  let base;
  if (single) {
    base = { kind: 'single', label: 'Single item pickup', low: pricing.singleItem, high: pricing.singleItem, quarters: 1 };
  } else {
    base = {
      kind: 'space', quarters: highQ, lowQuarters: lowQ,
      label: lowQ === highQ ? `About ${describeQuarters(highQ)}` : `Between ${describeQuarters(lowQ)} and ${describeQuarters(highQ)}`,
      low: priceForQuarters(lowQ, pricing), high: priceForQuarters(highQ, pricing)
    };
  }
  const total = { low: money(base.low + extrasTotal), high: money(base.high + extrasTotal) };
  return {
    status: 'priced',
    pricingVersion: pricing.version,
    base,
    extras: lineExtras,
    unconfirmedExtras,
    total,
    display: total.low === total.high ? `$${total.low}` : `$${total.low}–$${total.high}`,
    estimate: { itemLoad: round2(itemLoad), low: round2(low), high: round2(high) }
  };
}

function round2(n) { return Math.round(n * 100) / 100; }

function review(reasons, pricing, detail = {}) {
  const order = Object.keys(REVIEW_MESSAGES);
  const sorted = [...new Set(reasons)].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return {
    status: 'review',
    pricingVersion: pricing.version,
    reasons: sorted,
    message: REVIEW_MESSAGES[sorted[0]] || REVIEW_MESSAGES.unavailable,
    estimate: detail.items ? { itemLoad: round2(detail.itemLoad), low: round2(detail.low), high: round2(detail.high) } : null
  };
}

/** Line items in the shape the owner admin already shows. */
export function adminLineItems(result) {
  if (result?.status !== 'priced') return [];
  const lines = [{ item: result.base.label, price: result.base.low === result.base.high ? result.base.low : `${result.base.low}–${result.base.high}` }];
  for (const extra of result.extras) lines.push({ item: `${extra.label} × ${extra.count}`, price: extra.amount });
  return lines;
}
