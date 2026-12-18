// The published price list, the homepage form and the browser script stay in step with src/pricing.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { PRICING, priceForQuarters } from '../src/pricing.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
execFileSync(process.execPath, ['scripts/build-site.mjs'], { cwd: root });

test('pricing page publishes exactly the engine prices', async () => {
  const html = await read('dist/pricing-faq.html');
  assert.match(html, new RegExp(`Single item: \\$${PRICING.singleItem}\\.`));
  for (const [q, name] of [[1, 'Quarter'], [2, 'Half'], [3, 'Three-quarter'], [4, 'Full']]) {
    assert.match(html, new RegExp(`${name} truckload: \\$${priceForQuarters(q)}\\.`), name);
  }
  assert.match(html, new RegExp(`Each additional truckload: \\$${PRICING.extraLoadPrice}\\.`));
  const e = PRICING.extras;
  assert.match(html, new RegExp(`\\$${e.refrigerant.price} for each fridge`));
  assert.match(html, new RegExp(`\\$${e.tire.price} per tire, \\$${e.mattress.price} per mattress or box spring, and \\$${e.screen.price} per TV`));
  assert.ok(html.includes(`over 50 lb that must be carried up or down stairs are $${e.stairs.price} each`));
  const share = (q) => priceForQuarters(4 + q) - priceForQuarters(4);
  assert.ok(html.includes(`$${share(1)} for a quarter, $${share(2)} for half and $${share(3)} for three quarters`));
  assert.doesNotMatch(html, /no extra charge for stairs/i);
  assert.match(html, /id="prices"/);
  assert.match(html, /priced by weight/);
});

test('homepage price list and form fees match the engine', async () => {
  const html = await read('dist/index.html');
  const list = html.slice(html.indexOf('class="price-list"'), html.indexOf('</dl>'));
  assert.match(list, new RegExp(`Single item</dt>\\s*<dd class="price">\\$${PRICING.singleItem}<`));
  assert.match(list, new RegExp(`Half truckload</dt>\\s*<dd class="price">\\$${priceForQuarters(2)}<`));
  assert.match(list, new RegExp(`Full truckload</dt>\\s*<dd class="price">\\$${priceForQuarters(4)}<`));
  assert.match(list, new RegExp(`quarter load is \\$${priceForQuarters(1)}`));
  assert.ok(list.includes(`Three quarters is $${priceForQuarters(3)}. Each extra load is $${PRICING.extraLoadPrice}.`));
  assert.ok(html.includes(`Each truckload after the first is $${PRICING.extraLoadPrice}`));
  assert.ok(html.includes(`Items over 50 lb carried on stairs are $${PRICING.extras.stairs.price} each.`));
  assert.doesNotMatch(html, /no extra charge for stairs/i);
  for (const [key, extra] of Object.entries(PRICING.extras)) {
    assert.match(html, new RegExp(`name="extra_${key}"`), key);
    assert.ok(html.includes(`$${extra.price} each`), `form shows ${key} fee`);
  }
  assert.doesNotMatch(html, /\$400|verification code|Verify Your Phone/i);
});

test('form fields are labelled and the script is published', async () => {
  const html = await read('dist/index.html');
  for (const id of ['q-photos', 'q-name', 'q-phone', 'q-address', 'q-description']) assert.match(html, new RegExp(`<label for="${id}">`), id);
  assert.match(html, /<form class="quote-form" id="quote-form" data-sitekey="[^"]+" novalidate hidden>/);
  assert.match(html, /name="consent" type="checkbox" value="yes" required/);
  assert.match(html, /<script src="\/assets\/instant-quote\.js\?v=[0-9a-f]{10}" defer><\/script>/);
  assert.match(html, /href="sms:\+14634656704/, 'text option stays available');
  const ignore = await read('dist/.assetsignore');
  assert.match(ignore, /!\/assets\/instant-quote\.js/);
  assert.doesNotMatch(ignore, /quote-form\.js/);
  const headers = await read('dist/_headers');
  assert.match(headers, /script-src 'self' [^;]*https:\/\/challenges\.cloudflare\.com/);
  assert.match(headers, /frame-src https:\/\/challenges\.cloudflare\.com/);
  assert.match(headers, /img-src 'self' data: blob:/);
});

test('without a site key the form stays hidden; a bad key stops the build', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'jps-build-'));
  const config = join(dir, 'site.config.json');
  const build = (key, extraEnv = {}) => {
    writeFileSync(config, JSON.stringify({ turnstileSitekey: key }));
    return execFileSync(process.execPath, ['scripts/build-site.mjs'], { cwd: root, stdio: 'pipe', env: { ...process.env, JPS_OUT_DIR: join(dir, 'out'), JPS_SITE_CONFIG: config, ...extraEnv } });
  };
  const home = () => readFileSync(join(dir, 'out', 'index.html'), 'utf8');
  try {
    build('');
    assert.match(home(), /data-sitekey="__TURNSTILE_SITEKEY__"/);
    assert.throws(() => build('"><script>'));
    build('0x4AAAAAAAAAAAAAAAAAAAAAAA');
    assert.match(home(), /data-sitekey="0x4AAAAAAAAAAAAAAAAAAAAAAA"/);
    assert.throws(() => build('', { JPS_DEV_SITEKEY: '0xNOTATESTKEY' }), 'only Cloudflare test keys may override');
    build('', { JPS_DEV_SITEKEY: '1x00000000000000000000AA' });
    assert.match(home(), /data-sitekey="1x00000000000000000000AA"/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

// Minimal DOM, enough for the script's helpers.
function fakeDocument(sitekey) {
  const make = (tag) => {
    const node = { tagName: tag, children: [], attrs: {}, hidden: true, _text: '',
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
      appendChild(c) { this.children.push(c); return c; },
      addEventListener() {},
      get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); },
      set textContent(v) { this._text = String(v); this.children = []; } };
    return node;
  };
  const form = make('form');
  form.attrs['data-sitekey'] = sitekey;
  return { readyState: 'complete', createElement: make, getElementById: (id) => (id === 'quote-form' ? form : null), head: make('head'), form };
}

async function loadScript(sitekey) {
  const document = fakeDocument(sitekey);
  const window = { document, crypto: { randomUUID: () => '11111111-1111-4111-8111-111111111111' } };
  vm.runInNewContext(await read('assets/instant-quote.js'), { window, document, URL, Promise, Object, Array, String, encodeURIComponent });
  return { window, document };
}

test('browser script: stays inert without a real site key', async () => {
  const { window, document } = await loadScript('__TURNSTILE_SITEKEY__');
  assert.equal(document.form.hidden, true);
  assert.equal(document.head.children.length, 0, 'no Turnstile script loaded');
  assert.ok(window.JPSQuote);
});

test('browser script: validation mirrors the server', async () => {
  const { window } = await loadScript('__TURNSTILE_SITEKEY__');
  const v = window.JPSQuote.validate;
  assert.deepEqual(Object.keys(v({ photos: [], name: 'A', phone: '555', address: '', consent: false })).sort(), ['address', 'consent', 'name', 'phone', 'photos']);
  assert.deepEqual(Object.keys(v({ photos: [1], name: 'Sam', phone: '317-555-0142', address: '100 Example St', consent: true })), []);
  assert.ok(v({ photos: [1, 2, 3, 4, 5], name: 'Sam', phone: '3175550142', address: '100 Example St', consent: true }).photos);
});

test('browser script: results render as text with a prefilled booking text', async () => {
  const { window, document } = await loadScript('__TURNSTILE_SITEKEY__');
  const box = document.createElement('div');
  window.JPSQuote.renderResult(box, { status: 'priced', ref: 'ABCD1234', display: '$175–$240', lines: [{ label: '<img src=x onerror=1>', amount: '$175' }], sms: "Hi Patrick, I'd like to book quote ABCD1234 ($175–$240)." });
  const text = box.textContent;
  assert.match(text, /Your estimate\$175–\$240/);
  assert.match(text, /<img src=x onerror=1>/, 'markup is shown as text, not parsed');
  const book = box.children.find((c) => c.className === 'quote-actions').children[0];
  assert.equal(book.attrs.href, 'sms:+14634656704?&body=' + encodeURIComponent("Hi Patrick, I'd like to book quote ABCD1234 ($175–$240)."));
  window.JPSQuote.renderResult(box, { status: 'review', ref: 'ABCD1234', message: 'Heavy material is priced by weight.', sms: 'Hi' });
  assert.match(box.textContent, /Patrick will price this one himself/);
  assert.doesNotMatch(box.textContent, /\$175/);
});

test('browser script: blank or unreadable photos are caught before upload', async () => {
  const { window, document } = await loadScript('__TURNSTILE_SITEKEY__');
  const canvasWith = (pixels) => {
    document.createElement = (tag) => (tag === 'canvas'
      ? { width: 0, height: 0, getContext: () => ({ drawImage() {}, getImageData: (x, y, w, h) => ({ data: pixels(w * h) }) }) }
      : { children: [], attrs: {}, appendChild() {}, setAttribute() {} });
    return {};
  };
  const flat = (n) => new Uint8ClampedArray(n * 4).fill(250);
  const varied = (n) => Uint8ClampedArray.from({ length: n * 4 }, (_, i) => (i * 37) % 256);
  assert.equal(window.JPSQuote.looksBlank(canvasWith(flat)), true, 'one flat colour is blank');
  assert.equal(window.JPSQuote.looksBlank(canvasWith(varied)), false, 'a real picture is not');
  document.createElement = () => ({ getContext: () => ({ drawImage() {}, getImageData() { throw new Error('blocked'); } }) });
  assert.equal(window.JPSQuote.looksBlank({}), true, 'a browser that blocks reading counts as blank');
});
