import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { contentPages } from '../scripts/content-pages.mjs';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const luminance = rgb => {
  const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [luminance(hex(a)), luminance(hex(b))].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const token = name => css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`))[1];

test('phone menu is a labelled, collapsed toggle with its own navigation', () => {
  assert.match(html, /<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu">/);
  assert.match(html, /<nav id="mobile-menu" class="wrap mobile-menu" aria-label="Mobile navigation" hidden>/);
  const menu = html.match(/<nav id="mobile-menu"[\s\S]*?<\/nav>/)[0];
  for (const href of ['#services', '/pricing-faq', '#area', '#quote', 'tel:+14633249549']) assert.ok(menu.includes(`href="${href}"`), href);
  assert.match(html, /\.mobile-menu\[hidden\] \{ display: none; \}/);
});

test('desktop header shows the phone number; skip link targets main content', () => {
  assert.match(html, /<a class="nav-phone" href="tel:\+14633249549"[^>]*>\(463\) 324-9549<\/a>/);
  assert.match(html, /<a class="skip-link" href="#main">/);
  assert.match(html, /<main id="main">/);
  assert.match(css, /a:focus-visible, button:focus-visible, summary:focus-visible \{ outline: 3px solid/);
});

test('text and button colours meet WCAG AA contrast (4.5:1)', () => {
  const paper = token('paper'), white = token('white'), accentDark = token('accent-dark'), slate = token('slate');
  assert.ok(contrast(accentDark, paper) >= 4.5, 'section labels on paper');
  assert.ok(contrast('#FFFFFF', accentDark) >= 4.5, 'white text on primary buttons');
  assert.ok(contrast(slate, white) >= 4.5, 'body text on white');
  assert.match(css, /\.btn-primary \{ background: var\(--accent-dark\)/);
  assert.match(css, /\.mobile-sticky a:first-child \{ background: var\(--accent-dark\)/);
  // The light peach is only for the kicker on the dark hero photo.
  assert.deepEqual(css.match(/#F3B18E/g), ['#F3B18E']);
  assert.match(css, /\.kicker \{ color: #F3B18E; \}/);
});

test('trust strip lists only confirmed facts', () => {
  const strip = html.match(/<ul class="trust-list">([\s\S]*?)<\/ul>/)[1];
  const items = [...strip.matchAll(/<li>([^<]+)<\/li>/g)].map(m => m[1]);
  assert.deepEqual(items, ['Owner-operated', 'Price before pickup', 'Veteran-owned', 'Cash, card, or app payments']);
});

test('service-area chips match the service-area page and have no empty rows', () => {
  const towns = [...html.match(/<ul class="town-list"[\s\S]*?<\/ul>/)[0].matchAll(/<li>([^<]+)<\/li>/g)].map(m => m[1]).sort();
  const places = contentPages.find(page => page.slug === 'service-area').sections.flatMap(section => section.places || []).sort();
  assert.deepEqual(towns, places);
  assert.doesNotMatch(html, /market-row|agent referrals|Pressure washing/);
});

test('every visible FAQ has a matching FAQPage entry', () => {
  const visible = [...html.matchAll(/<summary class="faq-q">([^<]+)<\/summary>/g)].map(m => m[1].replace(/&rsquo;/g, '’'));
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">\s*(\{\s*"@context": "https:\/\/schema.org",\s*"@type": "FAQPage"[\s\S]*?)<\/script>/)[1]);
  assert.equal(schema.mainEntity.length, visible.length);
  for (const question of ['How do I pay?', 'Can I cancel or reschedule?', 'What happens to the items you haul away?']) {
    assert.ok(visible.includes(question), question);
    assert.ok(schema.mainEntity.some(entry => entry.name === question), question);
  }
});

test('menu script opens, closes on link click, and closes on Escape with focus returned', async () => {
  const { runInNewContext } = await import('node:vm');
  const inline = html.match(/<script>\s*([\s\S]*?)<\/script>\s*<\/body>/)[1];
  const menuScript = inline.slice(0, inline.indexOf('(() => {\n  const CTA_PATTERN') >= 0 ? inline.indexOf('(() => {\n  const CTA_PATTERN') : inline.indexOf('(() => {\r\n  const CTA_PATTERN'));
  const listeners = {};
  const element = () => ({ attrs: {}, handlers: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(e, f) { this.handlers[e] = f; }, focus() { this.focused = true; } });
  const toggle = element(), menu = Object.assign(element(), { hidden: true });
  const document = {
    querySelector: sel => (sel === '.menu-toggle' ? toggle : null),
    getElementById: id => (id === 'mobile-menu' ? menu : null),
    addEventListener: (e, f) => { listeners[e] = f; },
  };
  runInNewContext(menuScript, { document, String });
  toggle.handlers.click();
  assert.equal(menu.hidden, false); assert.equal(toggle.attrs['aria-expanded'], 'true'); assert.equal(toggle.textContent, 'Close');
  menu.handlers.click({ target: { closest: () => ({}) } });
  assert.equal(menu.hidden, true); assert.equal(toggle.attrs['aria-expanded'], 'false');
  toggle.handlers.click();
  listeners.keydown({ key: 'Escape' });
  assert.equal(menu.hidden, true); assert.equal(toggle.focused, true);
});
