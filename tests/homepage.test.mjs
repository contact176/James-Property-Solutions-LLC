import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { contentPages } from '../scripts/content-pages.mjs';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../assets/haulroost.css', import.meta.url), 'utf8');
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

test('Haulroost navigation and all service cards reach real destinations', () => {
  assert.match(html, /aria-expanded="false" aria-label="Menu" aria-controls="navigation"/);
  assert.match(html, /<nav id="navigation" aria-label="Primary navigation">/);
  assert.match(html, /<a class="skip-link" href="#main">/);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
  assert.equal((html.match(/class="service-card" href="#quote"/g) || []).length, 6);
  assert.match(html, /class="call" href="tel:\+14634656704"/);
});

test('homepage retains the confirmed service area, brand, steps and accessible color contrast', async () => {
  const places = contentPages.find(page => page.slug === 'service-area').sections.flatMap(section => section.places || []);
  for (const town of ['Indianapolis', ...places]) assert.ok(html.includes(town), town);
  const order = ['class="hero"', 'class="assure"', 'id="services"', 'id="how"', 'id="area"', 'id="faq"', 'id="quote"'].map(key => html.indexOf(key));
  assert.ok(order.every((v, i) => v > 0 && (!i || v > order[i - 1])));
  for (const step of ['Describe the job', 'Confirm the plan', 'Enjoy the space']) assert.ok(html.includes(`<h3>${step}</h3>`));
  // The steps describe the same photo-estimate flow as the quote form.
  assert.ok(html.includes('Get an estimate from your photos in about a minute'));
  assert.doesNotMatch(html, /reviews your request with you by phone/);
  for (const fact of ['Veteran-owned', 'Price confirmed by text', 'Same-day options', 'Pay when the job is done']) assert.ok(html.includes(fact));
  assert.ok(contrast(token('pine'), token('lime')) >= 4.5);
  assert.ok(contrast(token('ink'), '#FFFFFF') >= 4.5);
  const redirects = await readFile(new URL('../dist/_redirects', import.meta.url), 'utf8');
  assert.ok(redirects.includes('/desk https://haulroost.peachy-moon-3512.chatgpt.site/desk 302'));
});

test('visible Haulroost FAQs match the structured data', () => {
  const questions = [...html.matchAll(/<summary>([^<]+)<svg/g)].map(match => match[1]);
  const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1])).find(object => object['@type'] === 'FAQPage');
  assert.equal(questions.length, 5);
  assert.deepEqual(schema.mainEntity.map(question => question.name), questions);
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

test('homepage headline font is self-hosted with its licence', async () => {
  const ignore = await readFile(new URL('../dist/.assetsignore', import.meta.url), 'utf8');
  for (const file of ['assets/barlow-condensed-bold.ttf', 'assets/barlow-condensed-license.txt']) assert.ok(ignore.includes(`!/${file}\n`), file);
  assert.match(css, /@font-face\s*{[^}]*font-family:\s*"Barlow Condensed";[^}]*src:\s*url\("\/assets\/barlow-condensed-bold\.ttf"\) format\("truetype"\);[^}]*font-display:\s*swap;/);
  const licence = await readFile(new URL('../assets/barlow-condensed-license.txt', import.meta.url), 'utf8');
  assert.match(licence, /SIL Open Font License/);
  const font = await readFile(new URL('../assets/barlow-condensed-bold.ttf', import.meta.url));
  assert.deepEqual([...font.subarray(0, 4)], [0, 1, 0, 0]);
});

test('illustrated hero: plain headline, lime strip, the two actions and only confirmed trust facts', () => {
  assert.ok(html.includes('<h1>Junk removal for<br/><span>Indianapolis homes</span></h1>'));
  assert.doesNotMatch(html, /Junk gone/);
  assert.ok(html.indexOf('<div class="top-strip"></div>') > 0 && html.indexOf('<div class="top-strip"></div>') < html.indexOf('<header'));
  const hero = html.slice(html.indexOf('<section class="hero">'), html.indexOf('</section>', html.indexOf('<section class="hero">')));
  assert.match(hero, /<a class="btn quote-cta" href="#quote" data-photos>/);
  assert.match(hero, /<a class="call" href="tel:\+14634656704">/);
  const assure = html.slice(html.indexOf('<div class="assure">'), html.indexOf('<section id="services"'));
  const facts = [...assure.matchAll(/<\/svg>([^<]+)<\/div>/g)].map(([, text]) => text.trim());
  assert.deepEqual(facts, ['Veteran-owned', 'Price confirmed by text', 'Same-day options', 'Pay when the job is done']);
  assert.doesNotMatch(html, /insured|years of experience|financing/i);
  assert.match(css, /\.hero h1\s*{[^}]*font-family:\s*"Barlow Condensed",\s*DM,/);
  assert.match(css, /\.top-strip\s*{[^}]*background:\s*var\(--lime\)/);
});

const section = (start, end) => html.slice(html.indexOf(start), html.indexOf(end, html.indexOf(start)));

test('hero offers the $89 price, a text-photos button and the no-charge guarantee', () => {
  const hero = section('<section class="hero">', '</section>');
  assert.match(hero, /<a class="offer" href="#prices"><strong>Single items from \$89\.<\/strong>/);
  assert.match(hero, /<a class="text-photos" href="sms:\+14634656704\?&amp;body=[^"]+" data-placement="hero-text">/);
  assert.match(hero, /<p class="guarantee">[\s\S]*say no, with no charge\./);
  assert.match(css, /\.hero \.text-photos\s*{\s*display:\s*none/);
});

test('Meet Patrick shows his photo and only confirmed facts', async () => {
  const meet = section('<section id="patrick"', '</section>');
  assert.match(meet, /<img src="\/assets\/patrick\.jpg" width="200" height="200" loading="lazy" alt="Patrick, owner of James Property Solutions LLC">/);
  assert.match(meet, /veteran-owned, owner-operated/);
  assert.doesNotMatch(meet, /insured|years|army|navy|marine|air force/i);
  const photo = await readFile(new URL('../assets/patrick.jpg', import.meta.url));
  assert.ok(!photo.includes('Exif'), 'no photo metadata (location, device) is published');
});

test('price cards are visible above the quote form', () => {
  const at = html.indexOf('<dl class="price-list">');
  assert.ok(at > html.indexOf('id="quote"') && at < html.indexOf('id="quote-form"'));
  assert.ok(html.indexOf('id="prices"') < html.indexOf('id="quote-form"'));
  const before = html.slice(0, at);
  assert.equal(before.split('<details').length, before.split('</details>').length, 'not hidden in a collapsed section');
});

test('the photo button opens the picker when the form is ready, and stays a plain link when it is not', async () => {
  const { runInNewContext } = await import('node:vm');
  const script = await readFile(new URL('../assets/haulroost.js', import.meta.url), 'utf8');
  for (const hidden of [false, true]) {
    let clicked = 0, scrolled = 0, prevented = 0, handler;
    const input = { click: () => clicked++ };
    const form = { hidden, scrollIntoView: () => scrolled++ };
    const link = { addEventListener: (type, fn) => { handler = fn; } };
    const stub = { classList: { toggle() {}, contains: () => false }, addEventListener() {}, setAttribute() {} };
    const document = {
      getElementById: id => ({ navigation: stub, 'quote-form': form, 'q-photos': input }[id]),
      querySelector: () => stub,
      querySelectorAll: selector => (selector === '[data-photos]' ? [link] : []),
      addEventListener() {},
    };
    runInNewContext(script, { document });
    handler({ preventDefault: () => prevented++ });
    assert.deepEqual([clicked, scrolled, prevented], hidden ? [0, 0, 0] : [1, 1, 1]);
  }
});
