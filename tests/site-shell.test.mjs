import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { siteFooter } from '../scripts/site-shell.mjs';

const site = new URL('../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const read = path => readFile(new URL(path, dist), 'utf8');
const home = (await readFile(new URL('index.html', site), 'utf8')).replace(/\r\n/g, '\n');
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-site.mjs', site))], { cwd: fileURLToPath(site), stdio: 'pipe' });
const pages = (await readdir(dist)).filter(file => file.endsWith('.html'));

test('content pages use the business shell and the homepage uses the Haulroost design under the LLC name', async () => {
  assert.ok(home.includes('alt=""/>James Property Solutions LLC</a>'));
  assert.ok(home.includes('<p>Veteran-owned junk removal in Indianapolis</p>'));
  assert.match(home, /<title>James Property Solutions LLC \|/);
  // Owner decision 2026-12-21: customers see the LLC name, never "Haulroost" (asset file names excepted).
  assert.doesNotMatch(home.replace(/\/assets\/haulroost[\w.-]*/g, ''), /haul\s?roost/i);
  // Team login is bookmarked by the owner, not linked publicly; /desk still redirects.
  assert.doesNotMatch(home, /href="\/desk"|Team login/);
  for (const file of pages.filter(name => name !== 'index.html')) {
    assert.ok((await read(file)).includes(siteFooter()), file);
  }
});

test('every page publishes its stylesheet, navigation, share image and CSP-compatible markup', async () => {
  assert.ok(pages.length >= 8);
  for (const file of pages) {
    const html = await read(file);
    const homepage = file === 'index.html';
    const stylesheet = homepage ? 'haulroost' : 'site';
    assert.match(html, new RegExp(`/assets/${stylesheet}\\.css\\?v=[0-9a-f]{10}"`), file);
    assert.match(html, /<script src="\/assets\/site\.js\?v=[0-9a-f]{10}" defer><\/script>/, file);
    const icon = 'favicon.svg';
    const menu = homepage ? 'aria-controls="navigation"' : 'class="menu-toggle"';
    for (const tag of [`<link rel="icon" href="/assets/${icon}"`, menu,
      '<meta property="og:image" content="https://jamespropertysolution.com/assets/og-image.jpg">', 'href="/privacy"']) {
      assert.ok(html.includes(tag), `${file}: ${tag}`);
    }
    assert.doesNotMatch(html, /<style|style="|<script>|\son[a-z]+="/i);
    for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(match[1]);
  }
});

test('every page shows the JPS logo: the mark on the homepage, the app tile on content pages', async () => {
  for (const file of pages) {
    const html = await read(file);
    assert.doesNotMatch(html, /haulroost-mark\.svg/, file);
    if (file === 'index.html') {
      const marks = [...html.matchAll(/<a class="brand" href="\/"><img src="\/assets\/jps-mark\.svg" width="48" height="48" alt=""\/>/g)];
      assert.equal(marks.length, 2, 'header and footer');
    } else {
      assert.ok(html.includes('<img class="brand-mark" src="/assets/favicon.svg" width="46" height="46" alt="">'), file);
      assert.doesNotMatch(html, /<span class="brand-mark"[^>]*>JPS<\/span>/, file);
    }
  }
  const ignore = await read('.assetsignore');
  assert.ok(ignore.includes('!/assets/jps-mark.svg\n'));
  assert.ok(!ignore.includes('!/assets/haulroost-mark.svg\n'));
});

test('content pages carry breadcrumbs; service pages carry Service schema and the published starting prices', async () => {
  for (const slug of ['furniture-removal', 'appliance-pickup', 'mattress-removal']) {
    const html = await read(`${slug}.html`);
    assert.match(html, /"@type": "Service"/);
    assert.match(html, /"@id": "https:\/\/jamespropertysolution\.com\/#business"/);
    assert.match(html, /\$89[\s\S]*\$300/);
    assert.doesNotMatch(html, /\$400/);
  }
  const reprice = /If the items don(?:\\?'|\u2019|&rsquo;|&#39;)t match your photos, Patrick re-prices before loading anything, and you can say no with no charge/g;
  assert.equal((await read('index.html')).match(reprice)?.length, 2, 'homepage price note and pricing list');
  assert.equal((await read('pricing-faq.html')).match(reprice)?.length, 1, 'pricing FAQ');
  assert.equal((await read('assets/instant-quote.js')).match(reprice)?.length, 1, 'instant quote result');
  for (const file of ['index.html', 'pricing-faq.html', 'assets/instant-quote.js']) assert.doesNotMatch(await read(file), /never at your door/, file);
  const couches = /Couches, loveseats and sectionals are priced by the space they take/;
  assert.match(await read('pricing-faq.html'), couches);
  assert.match(await read('furniture-removal.html'), couches);
  assert.match(await read('index.html'), couches);
  assert.doesNotMatch(await read('index.html'), /like a couch, chair or dresser/);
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

test('the hero shows the drawn scene, versioned and preloaded; the old hero photos stay published for cached pages', async () => {
  const css = await read('assets/haulroost.css');
  const built = await read('index.html');
  const hash = async (file) => createHash('sha256').update(await readFile(new URL(file, site))).digest('hex').slice(0, 10);
  const version = await hash('assets/hero-scene.svg');
  const phoneVersion = await hash('assets/hero-scene-phone.svg');
  // Phones get the tighter 16:10 crop; each screen size preloads only the file it shows.
  assert.ok(built.includes(`<picture class="scene"><source media="(max-width: 640px)" srcset="/assets/hero-scene-phone.svg?v=${phoneVersion}" width="1600" height="1000"><img src="/assets/hero-scene.svg?v=${version}" width="1920" height="760" alt="" fetchpriority="high"></picture>`));
  assert.ok(built.includes(`<link rel="preload" as="image" href="/assets/hero-scene.svg?v=${version}" media="(min-width: 641px)" fetchpriority="high">`));
  assert.ok(built.includes(`<link rel="preload" as="image" href="/assets/hero-scene-phone.svg?v=${phoneVersion}" media="(max-width: 640px)" fetchpriority="high">`));
  assert.doesNotMatch(built, /rel="preload"[^>]*haulroost(-mobile)?\.(png|jpg)/);
  assert.doesNotMatch(css, /haulroost(-mobile)?\.(png|jpg)/);
  for (const photo of ['haulroost.png', 'haulroost-mobile.jpg']) await readFile(new URL(`assets/${photo}`, dist));
  const ignore = await read('.assetsignore');
  for (const file of ['assets/hero-scene.svg', 'assets/hero-scene-phone.svg', 'assets/haulroost.png', 'assets/haulroost-mobile.jpg']) assert.ok(ignore.includes(`!/${file}\n`), file);
  const cssVersion = createHash('sha256').update(await readFile(new URL('assets/haulroost.css', dist))).digest('hex').slice(0, 10);
  assert.ok(built.includes(`/assets/haulroost.css?v=${cssVersion}"`));
});

test('logo links use their visible brand name as the accessible name', () => {
  const brands = [...home.matchAll(/<a class="brand" href="\/">(.*?)<\/a>/g)];
  assert.equal(brands.length, 2);
  for (const [, content] of brands) assert.match(content, /<img [^>]*alt=""\/>James Property Solutions LLC$/);
});
