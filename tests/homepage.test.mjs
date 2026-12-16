import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { contentPages } from '../scripts/content-pages.mjs';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../assets/site.css', import.meta.url), 'utf8');
const siteJs = await readFile(new URL('../assets/site.js', import.meta.url), 'utf8');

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
  for (const href of ['#services', '/pricing-faq', '#area', '#quote', 'tel:+14634656704']) assert.ok(menu.includes(`href="${href}"`), href);
  assert.match(css, /\.mobile-menu\[hidden\] \{ display: none; \}/);
});

test('desktop header shows the phone number; skip link targets main content', () => {
  assert.match(html, /<a class="nav-phone" href="tel:\+14634656704"[^>]*>\(463\) 465-6704<\/a>/);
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
  // Light text colours are only used on dark backgrounds (hero, how-it-works band, footer).
  assert.doesNotMatch(css, /#F3B18E/);
  assert.match(css, /\.how \{ background: var\(--marine\); color: var\(--white\);/);
});

test('trust strip lists only confirmed facts', () => {
  const strip = html.match(/<ul class="trust-list">([\s\S]*?)<\/ul>/)[1];
  const items = [...strip.matchAll(/<li>([^<]+)<\/li>/g)].map(m => m[1]);
  assert.deepEqual(items, ['Owner-operated', 'Price before pickup', 'Veteran-owned', 'Cash, card, or app payments']);
});

test('service-area chips match the service-area page and have no empty rows', () => {
  const towns = [...html.match(/<ul class="town-list"[\s\S]*?<\/ul>/)[0].matchAll(/<li(?: class="town-home")?>([^<]+)<\/li>/g)].map(m => m[1]).filter(t => t !== 'Indianapolis').sort();
  assert.match(html, /<li class="town-home">Indianapolis<\/li>/);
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
  const menuScript = siteJs.slice(0, siteJs.indexOf('(() => {\n  const CTA_PATTERN'));
  assert.ok(menuScript.includes('menu-toggle'));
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

test('how-it-works comes right after the trust strip and is a real ordered sequence', () => {
  const order = ['class="trust-strip"', 'id="how"', 'id="services"', 'id="area"', 'id="quote"', 'id="faq"'].map(m => html.indexOf(m));
  assert.ok(order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), `section order ${order}`);
  const steps = html.match(/<ol class="how-steps">([\s\S]*?)<\/ol>/)[1];
  assert.deepEqual([...steps.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]), ['Text a photo', 'Get a price', 'Patrick hauls it']);
});

test('no all-caps label sits above section headings, and headings have no trailing period', () => {
  assert.doesNotMatch(html, /section-label|class="kicker"/);
  for (const m of html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)) assert.doesNotMatch(m[1], /\.$/, m[1]);
});
