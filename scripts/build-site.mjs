import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { contentPages, renderContentPage, renderNotFoundPage } from './content-pages.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
await mkdir(new URL('assets/', output), { recursive: true });

// Every public file is listed here once; the same list becomes the .assetsignore allowlist,
// which also keeps stale files from an earlier build out of a deploy.
// assets/quote-form.js is intentionally not published: the online quote form is paused
// until the quote Worker is updated (see docs/quote-flow.md).
const copied = [
  'index.html', 'robots.txt', 'sitemap.xml', 'jps-hero-truck.jpg',
  'assets/site.css', 'assets/site.js',
  'assets/hero-800.webp', 'assets/hero-1200.webp', 'assets/hero-1448.webp',
  'assets/favicon.svg', 'assets/apple-touch-icon.png', 'assets/logo-512.png', 'assets/og-image.jpg',
];
for (const file of copied) await copyFile(new URL(file, root), new URL(file, output));

const generated = {
  ...Object.fromEntries(contentPages.map(page => [`${page.slug}.html`, renderContentPage(page)])),
  '404.html': renderNotFoundPage(),
  _redirects: [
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
    "  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    '/assets/*',
    '  Cache-Control: public, max-age=86400',
    '',
  ].join('\n'),
};
for (const [file, body] of Object.entries(generated)) await writeFile(new URL(file, output), body);

const published = [...copied, ...Object.keys(generated)];
await writeFile(new URL('.assetsignore', output), '*\n!/assets/\n' + published.map(file => `!/${file}\n`).join(''));
console.log(`Built ${published.length} public files in dist/.`);
