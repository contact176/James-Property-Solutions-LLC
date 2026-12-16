// In-process stress test for the instant quote API. Uses an in-memory copy of the production
// schema, fake photos, a fake AI and a fake email sender: no network, no cost, no real records.
//   node scripts/stress-quote.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { handleQuote, LIMITS } from '../src/quote-api.mjs';

const ORIGIN = 'https://jamespropertysolution.com';
const fixtures = new URL('../tests/fixtures/', import.meta.url);
const jpeg = (size) => { const b = new Uint8Array(size); b.set([0xff, 0xd8, 0xff, 0xe0]); return b; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const good = { notes: 'couch and bags', photo_quality: 'good', items: [{ category: 'sofa', count: 1 }, { category: 'trash_bag', count: 5 }], load_estimate: { min: 0.5, max: 0.6 }, all_items_visible: true, heavy_material: false, hazardous_material: false };

async function makeEnv({ aiFailRate = 0, emailFailRate = 0, aiDelay = 20 } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(await readFile(new URL('schema-baseline.sql', fixtures), 'utf8'));
  for (const stmt of (await readFile(new URL('schema-expansion.sql', fixtures), 'utf8')).split(/;\s*\n(?=CREATE|ALTER|DROP)/)) db.exec(stmt);
  const stats = { ai: 0, emails: 0, puts: 0, deletes: 0 };
  const stored = new Map();
  const env = {
    TURNSTILE_SECRET_KEY: 's', TURNSTILE_HOSTNAMES: 'jamespropertysolution.com',
    QUOTES_DB: { prepare(sql) { let v = []; return {
      bind(...a) { v = a; return this; },
      async first() { await sleep(Math.random() * 3); return db.prepare(sql).get(...v) ?? null; },
      async all() { return { results: db.prepare(sql).all(...v) }; },
      async run() { await sleep(Math.random() * 3); const r = db.prepare(sql).run(...v); return { success: true, meta: { changes: Number(r.changes) } }; } }; } },
    QUOTE_IMAGES: {
      async put(k, b) { stats.puts++; stored.set(k, b.byteLength ?? b.length); },
      async delete(keys) { for (const k of [].concat(keys)) { stats.deletes++; stored.delete(k); } }
    },
    AI: { async run() { stats.ai++; await sleep(aiDelay * Math.random()); if (Math.random() < aiFailRate) throw new Error('AI down'); return { response: JSON.stringify(good) }; } },
    EMAIL: { async send() { stats.emails++; if (Math.random() < emailFailRate) throw new Error('mail down'); return { messageId: 'x' }; } }
  };
  return { env, db, stats, stored };
}

function request({ ip = '198.51.100.1', key = crypto.randomUUID(), photos = 1, photoSize = 3000, body } = {}) {
  if (!body) {
    body = new FormData();
    for (const [k, v] of Object.entries({ name: 'Load Test', phone: '3175550100', address: '1 Test Way, Indianapolis', request_key: key, consent: 'yes', 'cf-turnstile-response': 't' })) body.set(k, v);
    for (let i = 0; i < photos; i++) body.append('photos', new File([jpeg(photoSize)], `p${i}.jpg`, { type: 'image/jpeg' }));
  }
  return new Request(ORIGIN + '/api/quote', { method: 'POST', headers: { Origin: ORIGIN, 'CF-Connecting-IP': ip }, body });
}
const turnstile = async () => new Response(JSON.stringify({ success: true, hostname: 'jamespropertysolution.com', action: 'quote' }));
async function send(env, req) {
  const waits = [];
  const res = await handleQuote(req, env, { waitUntil: (p) => waits.push(p) }, { fetchImpl: turnstile });
  const body = await res.json().catch(() => null);
  await Promise.all(waits);
  return { status: res.status, body };
}
const tally = (rs) => rs.reduce((m, r) => ((m[r.status] = (m[r.status] || 0) + 1), m), {});
const results = [];
async function scenario(name, fn) {
  const t = performance.now();
  try { const note = await fn(); results.push({ name, ok: true, ms: Math.round(performance.now() - t), note }); }
  catch (e) { results.push({ name, ok: false, ms: Math.round(performance.now() - t), note: e.message.split('\n')[0] }); }
}

await scenario('300 customers at once, different addresses', async () => {
  const { env, db, stats } = await makeEnv();
  const rs = await Promise.all(Array.from({ length: 300 }, (_, i) => send(env, request({ ip: `10.0.${i >> 8}.${i & 255}` }))));
  assert.deepEqual(tally(rs), { 200: 300 });
  assert.equal(db.prepare('SELECT COUNT(*) n FROM quotes').get().n, 300);
  assert.equal(new Set(rs.map((r) => r.body.ref)).size, 300, 'refs unique');
  assert.equal(stats.emails, 300);
  return `300 saved, 300 emails, ${stats.ai} AI calls`;
});

await scenario('flood from one address is capped at the hourly limit', async () => {
  const { env, db } = await makeEnv();
  const rs = await Promise.all(Array.from({ length: 40 }, () => send(env, request({ ip: '198.51.100.77' }))));
  assert.deepEqual(tally(rs), { 200: LIMITS.perIpPerHour, 429: 40 - LIMITS.perIpPerHour });
  assert.equal(db.prepare('SELECT COUNT(*) n FROM quotes').get().n, LIMITS.perIpPerHour);
  return `${LIMITS.perIpPerHour} accepted, ${40 - LIMITS.perIpPerHour} refused`;
});

await scenario('double-tap: same request sent 10 times at once', async () => {
  const { env, db, stored } = await makeEnv();
  const key = crypto.randomUUID();
  const rs = await Promise.all(Array.from({ length: 10 }, (_, i) => send(env, request({ key, ip: `10.9.0.${i}` }))));
  assert.deepEqual(tally(rs), { 200: 10 }, `statuses ${JSON.stringify(tally(rs))}`);
  assert.equal(new Set(rs.map((r) => r.body.ref)).size, 1, 'every tap shows the same quote');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM quotes').get().n, 1);
  assert.equal(stored.size, 1, 'no orphaned photos from the losing taps');
  return '1 quote saved, all 10 taps got the same answer';
});

await scenario('AI failing 30% and email failing 20% under load', async () => {
  const { env, db } = await makeEnv({ aiFailRate: 0.3, emailFailRate: 0.2 });
  const rs = await Promise.all(Array.from({ length: 200 }, (_, i) => send(env, request({ ip: `10.1.${i >> 8}.${i & 255}` }))));
  assert.deepEqual(tally(rs), { 200: 200 });
  const s = Object.fromEntries(db.prepare('SELECT status, COUNT(*) n FROM quotes GROUP BY status').all().map((r) => [r.status, r.n]));
  const n = Object.fromEntries(db.prepare('SELECT status, COUNT(*) n FROM quote_owner_notifications GROUP BY status').all().map((r) => [r.status, r.n]));
  assert.equal((s.quote_sent || 0) + (s.pending_review || 0), 200);
  assert.ok(s.pending_review > 0 && rs.filter((r) => r.body.status === 'review').length === s.pending_review);
  assert.equal((n.accepted || 0) + (n.failed || 0), 200, 'every email outcome recorded');
  return `priced ${s.quote_sent}, sent to Patrick ${s.pending_review}; emails ok ${n.accepted}, failed-and-recorded ${n.failed}`;
});

await scenario('large uploads: 25 customers x 4 photos x 2 MB', async () => {
  const { env, db, stored } = await makeEnv();
  const before = process.memoryUsage().rss;
  const rs = await Promise.all(Array.from({ length: 25 }, (_, i) => send(env, request({ ip: `10.2.0.${i}`, photos: 4, photoSize: LIMITS.maxPhotoBytes }))));
  assert.deepEqual(tally(rs), { 200: 25 });
  assert.equal(stored.size, 100);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM quotes').get().n, 25);
  return `200 MB processed, memory grew ${Math.round((process.memoryUsage().rss - before) / 1e6)} MB`;
});

await scenario('over-limit and junk requests never crash or save', async () => {
  const { env, db, stats } = await makeEnv();
  const junk = [];
  for (let i = 0; i < 60; i++) junk.push(request({ ip: `10.3.0.${i}`, photos: 5 }));
  for (let i = 0; i < 20; i++) junk.push(request({ ip: `10.4.0.${i}`, photoSize: LIMITS.maxPhotoBytes + 1 }));
  for (let i = 0; i < 60; i++) junk.push(new Request(ORIGIN + '/api/quote', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'multipart/form-data; boundary=zz' }, body: crypto.getRandomValues(new Uint8Array(4096)) }));
  for (let i = 0; i < 60; i++) junk.push(new Request(ORIGIN + '/api/quote', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' }, body: '{"a":1}' }));
  for (let i = 0; i < 20; i++) { const f = new FormData(); f.set('photos', new File(['GIF89a not a jpeg'], 'x.jpg', { type: 'image/jpeg' })); junk.push(request({ ip: `10.5.0.${i}`, body: f })); }
  const rs = await Promise.all(junk.map((r) => send(env, r)));
  assert.ok(rs.every((r) => r.status >= 400 && r.status < 500), `statuses ${JSON.stringify(tally(rs))}`);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM quotes').get().n, 0);
  assert.equal(stats.ai, 0, 'junk never reaches the paid AI');
  return `${rs.length} refused ${JSON.stringify(tally(rs))}, 0 saved, 0 AI calls`;
});

await scenario('sustained: 2,000 requests in waves of 100', async () => {
  const { env, db } = await makeEnv({ aiDelay: 5 });
  const t = performance.now();
  for (let w = 0; w < 20; w++) {
    const rs = await Promise.all(Array.from({ length: 100 }, (_, i) => send(env, request({ ip: `10.${10 + w}.0.${i}` }))));
    assert.deepEqual(tally(rs), { 200: 100 }, `wave ${w}`);
  }
  assert.equal(db.prepare('SELECT COUNT(*) n FROM quotes').get().n, 2000);
  return `${Math.round(2000 / ((performance.now() - t) / 1000))} requests/second through the full flow`;
});

for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}  (${r.ms} ms)  ${r.note ?? ''}`);
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
