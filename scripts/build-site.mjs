import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { contentPages, renderContentPage, renderNotFoundPage } from './content-pages.mjs';

const root = new URL('../', import.meta.url);
// Tests may build into a separate folder with a separate config so they never touch dist/.
const output = process.env.JPS_OUT_DIR ? pathToFileURL(process.env.JPS_OUT_DIR.replace(/[\\/]?$/, '/')) : new URL('dist/', root);
await mkdir(new URL('assets/', output), { recursive: true });

// Every public file is listed here once; the same list becomes the .assetsignore allowlist,
// which also keeps stale files from an earlier build out of a deploy.
const copied = [
  'robots.txt', 'sitemap.xml', 'jps-hero-truck.jpg',
  'assets/haulroost.css', 'assets/haulroost.js', 'assets/jps-mark.svg', 'assets/hero-scene.svg', 'assets/hero-scene-phone.svg', 'assets/patrick.jpg',
  'assets/haulroost.png', 'assets/haulroost-mobile.jpg', 'assets/haulroost-dm.ttf', 'assets/haulroost-font-license.txt',
  'assets/barlow-condensed-bold.ttf', 'assets/barlow-condensed-license.txt',
  'assets/site.css', 'assets/site.js', 'assets/instant-quote.js',
  'assets/hero-800.webp', 'assets/hero-1200.webp', 'assets/hero-1448.webp',
  'assets/favicon.svg', 'assets/apple-touch-icon.png', 'assets/logo-512.png', 'assets/og-image.jpg',
];
for (const file of copied) await copyFile(new URL(file, root), new URL(file, output));

// The Turnstile site key is public. Without one the quote form stays hidden (text/call/email only).
const config = JSON.parse(await readFile(process.env.JPS_SITE_CONFIG ? pathToFileURL(process.env.JPS_SITE_CONFIG) : new URL('site.config.json', root), 'utf8'));
// For local testing only, JPS_DEV_SITEKEY may name one of Cloudflare's documented always-pass/fail test keys.
const testKeys = ['1x00000000000000000000AA', '2x00000000000000000000AB', '3x00000000000000000000FF'];
const devKey = process.env.JPS_DEV_SITEKEY || '';
if (devKey && !testKeys.includes(devKey)) throw new Error('JPS_DEV_SITEKEY must be a Cloudflare Turnstile test key');
const sitekey = devKey || String(config.turnstileSitekey || '');
if (sitekey && !devKey && !/^0x[0-9A-Za-z_-]{16,40}$/.test(sitekey)) throw new Error('site.config.json turnstileSitekey is not a Turnstile site key');
const homepage = (await readFile(new URL('index.html', root), 'utf8')).replace('data-sitekey="__TURNSTILE_SITEKEY__"', `data-sitekey="${sitekey || '__TURNSTILE_SITEKEY__'}"`);

const generated = {
  'index.html': homepage,
  ...Object.fromEntries(contentPages.map(page => [`${page.slug}.html`, renderContentPage(page)])),
  '404.html': renderNotFoundPage(),
  _redirects: [
    '/desk https://haulroost.peachy-moon-3512.chatgpt.site/desk 302',
    '/fishers-junk-removal /service-area#fishers 301',
    '/brownsburg-junk-removal /service-area#brownsburg 301',
    '/speedway-junk-removal /service-area#speedway 301',
    '/lebanon-junk-removal /service-area#lebanon 301',
    '/carmel-junk-removal /service-area#carmel 301',
    '/plainfield-junk-removal /service-area#plainfield 301',
    '/greenfield-junk-removal /service-area#greenfield 301',
    '',
  ].join('\n'),
  // The CSP is report-only until live traffic shows no violations (Cloudflare can inject
  // its own scripts); then rename the header to Content-Security-Policy.
  _headers: [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
    '  X-Frame-Options: DENY',
    '  Strict-Transport-Security: max-age=86400',
    "  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self'; img-src 'self' data: blob:; connect-src 'self' https://cloudflareinsights.com; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    '/assets/*',
    '  Cache-Control: public, max-age=86400',
    // Code files are linked with ?v=<content hash>, so each release has new URLs and a long cache is safe.
    ...['site.css', 'site.js', 'instant-quote.js'].flatMap((file) => [`/assets/${file}`, '  ! Cache-Control', '  Cache-Control: public, max-age=31536000, immutable']),
    '',
  ].join('\n'),
};
const contentVersion = async (url) => createHash('sha256').update(await readFile(url)).digest('hex').slice(0, 10);
const addVersion = (text, file, version) => text.split(`/${file}"`).join(`/${file}?v=${version}"`);
// The hero photos are linked from the homepage stylesheet and preloaded by the page. Version both
// links the same way (a preload is only used when its URL matches), so an edited photo is never
// hidden behind the 1-day asset cache. The published stylesheet is rewritten before it is hashed.
let homeCss = await readFile(new URL('assets/haulroost.css', output), 'utf8');
for (const file of ['assets/haulroost.png', 'assets/haulroost-mobile.jpg']) {
  const version = await contentVersion(new URL(file, root));
  homeCss = addVersion(homeCss, file, version);
  generated['index.html'] = addVersion(generated['index.html'], file, version);
}
await writeFile(new URL('assets/haulroost.css', output), homeCss);
// The drawn hero scene is linked and preloaded by the homepage; version both links the same way.
for (const file of ['assets/hero-scene.svg', 'assets/hero-scene-phone.svg', 'assets/patrick.jpg']) {
  generated['index.html'] = addVersion(generated['index.html'], file, await contentVersion(new URL(file, root)));
}
// Code files get a content hash in their links, so a release is not hidden behind the 1-day asset cache.
// Hash the published copies, so the stylesheet's version also changes when a photo version does.
for (const file of ['assets/site.css', 'assets/site.js', 'assets/instant-quote.js', 'assets/haulroost.css', 'assets/haulroost.js']) {
  const version = await contentVersion(new URL(file, output));
  for (const page of Object.keys(generated).filter((name) => name.endsWith('.html'))) {
    generated[page] = generated[page].split(`/${file}"`).join(`/${file}?v=${version}"`);
  }
}
for (const [file, body] of Object.entries(generated)) await writeFile(new URL(file, output), body);

const published = [...copied, ...Object.keys(generated)];
await writeFile(new URL('.assetsignore', output), '*\n!/assets/\n' + published.map(file => `!/${file}\n`).join(''));
console.log(`Built ${published.length} public files in dist/.`);
