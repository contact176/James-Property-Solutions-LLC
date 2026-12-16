import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { contentPages, renderContentPage } from './content-pages.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
await mkdir(output, { recursive: true });
const files = ['index.html', 'robots.txt', 'sitemap.xml', 'jps-hero-truck.jpg'];
for (const file of files) await copyFile(new URL(file, root), new URL(file, output));
for (const page of contentPages) {
  await writeFile(new URL(`${page.slug}.html`, output), renderContentPage(page));
}
await writeFile(new URL('_redirects', output), [
  '/fishers-junk-removal /service-area#fishers 301',
  '/brownsburg-junk-removal /service-area#brownsburg 301',
  '/speedway-junk-removal /service-area#speedway 301',
  '/lebanon-junk-removal /service-area#lebanon 301',
  '/carmel-junk-removal /service-area#carmel 301',
  '/plainfield-junk-removal /service-area#plainfield 301',
  '/greenfield-junk-removal /service-area#greenfield 301',
  '',
].join('\n'));
// Explicit allowlist also excludes any stale files left in a prior build directory.
// assets/quote-form.js is intentionally not published: the online quote form is paused
// until the quote Worker is updated (see docs/quote-flow.md).
await writeFile(new URL('.assetsignore', output), '*\n!/index.html\n!/robots.txt\n!/sitemap.xml\n!/_redirects\n!/jps-hero-truck.jpg\n' + contentPages.map(({ slug }) => `!/${slug}.html\n`).join(''));
console.log(`Built ${files.length + contentPages.length} public assets and redirects in dist/.`);
