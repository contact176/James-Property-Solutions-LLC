import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const site = new URL('../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const restored = ['furniture-removal', 'appliance-pickup', 'mattress-removal', 'pricing-faq', 'service-area'];
const cities = ['fishers', 'brownsburg', 'speedway', 'lebanon', 'carmel', 'plainfield', 'greenfield'];

test('built pages have distinct canonical URLs and appear in the sitemap', async () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-site.mjs', site))], { cwd: fileURLToPath(site), stdio: 'pipe' });
  const sitemap = await readFile(new URL('sitemap.xml', dist), 'utf8');
  const home = await readFile(new URL('index.html', dist), 'utf8');
  for (const slug of restored) {
    const html = await readFile(new URL(`${slug}.html`, dist), 'utf8');
    assert.match(html, new RegExp(`<link rel="canonical" href="https://jamespropertysolution\\.com/${slug}">`));
    assert.match(html, /<h1>[^<]+<\/h1>/);
    assert.ok(html.includes('href="sms:+14633249549"'));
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
