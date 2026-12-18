import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { siteHeader, siteFooter } from '../scripts/site-shell.mjs';

const site = new URL('../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const read = path => readFile(new URL(path, dist), 'utf8');
const home = (await readFile(new URL('index.html', site), 'utf8')).replace(/\r\n/g, '\n');
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-site.mjs', site))], { cwd: fileURLToPath(site), stdio: 'pipe' });
const pages = (await readdir(dist)).filter(file => file.endsWith('.html'));

test('homepage header and footer match the shared shell exactly', () => {
  assert.ok(home.includes(siteHeader({ home: true })), 'index.html header drifted from scripts/site-shell.mjs');
  assert.ok(home.includes(siteFooter()), 'index.html footer drifted from scripts/site-shell.mjs');
});

test('every page uses the shared stylesheet, script, icons and share image, with no inline CSS or JS', async () => {
  assert.ok(pages.length >= 8);
  for (const file of pages) {
    const html = await read(file);
    assert.match(html, /<link rel="stylesheet" href="\/assets\/site\.css\?v=[0-9a-f]{10}">/, file);
    assert.match(html, /<script src="\/assets\/site\.js\?v=[0-9a-f]{10}" defer><\/script>/, file);
    for (const tag of [
      '<link rel="icon" href="/assets/favicon.svg"', '<meta property="og:image" content="https://jamespropertysolution.com/assets/og-image.jpg">',
      'class="menu-toggle"', 'class="mobile-sticky"', 'href="/privacy"']) assert.ok(html.includes(tag), `${file}: ${tag}`);
    assert.doesNotMatch(html, /<style|style="|<script>|\son[a-z]+="/i, `${file} has inline CSS or JS, which the CSP would block`);
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  }
});

test('content pages carry breadcrumbs; service pages carry Service schema and the published starting prices', async () => {
  for (const slug of ['furniture-removal', 'appliance-pickup', 'mattress-removal']) {
    const html = await read(`${slug}.html`);
    assert.match(html, /"@type": "Service"/);
    assert.match(html, /"@id": "https:\/\/jamespropertysolution\.com\/#business"/);
    assert.match(html, /\$75[\s\S]*\$300/);
    assert.doesNotMatch(html, /\$400/);
  }
  for (const slug of ['pricing-faq', 'privacy', 'service-area']) assert.match(await read(`${slug}.html`), /"@type": "BreadcrumbList"/);
  assert.match(await read('furniture-removal.html'), /<a href="\/pricing-faq" aria-current="page">|<li aria-current="page">Furniture Removal in Indianapolis<\/li>/);
});

test('404 page is branded, not indexed, and enabled in wrangler.jsonc', async () => {
  const notFound = await read('404.html');
  assert.match(notFound, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(notFound, /rel="canonical"/);
  assert.match(notFound, /href="sms:\+14634656704/);
  const config = await readFile(new URL('wrangler.jsonc', site), 'utf8');
  assert.match(config, /"not_found_handling": "404-page"/);
});

test('security headers are generated and every referenced asset is published', async () => {
  const headers = await read('_headers');
  for (const h of ['X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin', "frame-ancestors 'none'", 'Strict-Transport-Security: max-age=']) assert.ok(headers.includes(h), h);
  const ignore = await read('.assetsignore');
  for (const file of pages) {
    const html = await read(file);
    for (const m of html.matchAll(/(?:href|src|srcset)="(\/assets\/[^"\s?]+)/g)) assert.ok(ignore.includes(`!${m[1]}\n`), `${file} references unpublished ${m[1]}`);
    for (const m of html.matchAll(/(\/assets\/hero-\d+\.webp)/g)) assert.ok(ignore.includes(`!${m[1]}\n`), m[1]);
  }
  assert.doesNotMatch(ignore, /quote-form/);
});

test('phones get the small hero image; the hero image loads with high priority', () => {
  assert.match(home, /<source media="\(max-width: 980px\)" srcset="\/assets\/hero-800\.webp">/);
  assert.match(home, /<img class="hero-img"[^>]*fetchpriority="high"/);
  assert.match(home, /<img class="hero-img"[^>]*width="1448" height="1086"/);
});

test('logo link is named by its visible text (voice control and screen readers agree)', () => {
  const brand = home.match(/<a href="\/" class="brand"[^>]*>[\s\S]*?<\/a>/)[0];
  assert.doesNotMatch(brand, /aria-label=/, 'no label that differs from the visible text');
  assert.match(brand, /<span class="brand-mark" aria-hidden="true">JPS<\/span>/);
  assert.match(brand, /<strong>James Property Solutions LLC<\/strong>/);
});
