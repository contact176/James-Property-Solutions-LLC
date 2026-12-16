import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const site = new URL('../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const restored = ['furniture-removal', 'appliance-pickup', 'mattress-removal', 'pricing-faq', 'service-area', 'privacy'];
// Visible copy and JSON-LD text only: CSS and inline JS (e.g. [open] selectors, gradient stops) are not copy.
const visibleCopy = html => html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script>[\s\S]*?<\/script>/g, '');
const cities = ['fishers', 'brownsburg', 'speedway', 'lebanon', 'carmel', 'plainfield', 'greenfield'];

test('built pages have distinct canonical URLs and appear in the sitemap', async () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-site.mjs', site))], { cwd: fileURLToPath(site), stdio: 'pipe' });
  const sitemap = await readFile(new URL('sitemap.xml', dist), 'utf8');
  const home = await readFile(new URL('index.html', dist), 'utf8');
  for (const slug of restored) {
    const html = await readFile(new URL(`${slug}.html`, dist), 'utf8');
    assert.match(html, new RegExp(`<link rel="canonical" href="https://jamespropertysolution\\.com/${slug}">`));
    assert.match(html, /<h1>[^<]+<\/h1>/);
    assert.ok(html.includes('href="sms:+14634656704"'));
    assert.ok(home.includes(`href="/${slug}"`));
    assert.ok(sitemap.includes(`<loc>https://jamespropertysolution.com/${slug}</loc>`));
  }
  for (const city of cities) assert.ok(!sitemap.includes(`/${city}-junk-removal`));
});

test('retired city URLs redirect to matching anchors on the consolidated service-area page', async () => {
  const redirects = await readFile(new URL('_redirects', dist), 'utf8');
  const areaPage = await readFile(new URL('service-area.html', dist), 'utf8');
  for (const city of cities) {
    assert.ok(redirects.includes(`/${city}-junk-removal /service-area#${city} 301`));
    assert.ok(areaPage.includes(`id="${city}"`));
  }
});

test('published terms match the owner policy and the old automated-quote terms are gone', async () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-site.mjs', site))], { cwd: fileURLToPath(site), stdio: 'pipe' });
  const home = await readFile(new URL('index.html', dist), 'utf8');
  const pricing = await readFile(new URL('pricing-faq.html', dist), 'utf8');
  const ignore = await readFile(new URL('.assetsignore', dist), 'utf8');
  for (const html of [home, pricing]) {
    assert.match(html, /24 hours/);
    assert.match(html, /\$50/);
    for (const method of ['cash', 'check', 'card', 'Venmo', 'Zelle', 'Cash App']) assert.match(html, new RegExp(method, 'i'));
  }
  assert.match(pricing, /id="terms"/);
  assert.doesNotMatch(visibleCopy(home), /30%|Instant Quote|instant quote/);
  assert.doesNotMatch(home, /quote-form\.js/);
  assert.doesNotMatch(ignore, /quote-form\.js/, 'the paused quote script must not be published');
});

test('pages make no claims the owner has not confirmed', async () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-site.mjs', site))], { cwd: fileURLToPath(site), stdio: 'pipe' });
  for (const page of ['index', ...restored]) {
    const html = await readFile(new URL(`${page}.html`, dist), 'utf8');
    const copy = visibleCopy(html);
    assert.doesNotMatch(copy, /\binsured\b|\blicensed\b|\bbonded\b/i, `${page} must not claim insurance or licensing`);
    assert.doesNotMatch(copy, /\[[A-Za-z $]+\]/, `${page} must not contain unfilled [placeholder] copy`);
  }
});
