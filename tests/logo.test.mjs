import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { markSvg, smallMarkSvg, tileSvg, PALETTE } from '../scripts/jps-logo.mjs';

const site = new URL('../', import.meta.url);
const allowed = new Set(['#103C30', '#C1F554', '#8FC21F', '#FFFFFF']);
const colours = svg => [...svg.matchAll(/#[0-9A-Fa-f]{6}\b/g)].map(([c]) => c.toUpperCase());
const shapes = svg => (svg.match(/<(path|rect|circle|polyline|polygon|ellipse)\b/g) || []).length;
const onWhite = { roof: PALETTE.limeDark, body: PALETTE.pine, size: 96 };

test('every logo version is a shapes-only SVG on the 100-unit grid', () => {
  for (const svg of [markSvg(onWhite), smallMarkSvg(onWhite), tileSvg(64)]) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.match(svg, /viewBox="0 0 100 100"/);
    assert.doesNotMatch(svg, /<text\b/, 'no font dependency');
  }
});

test('logos use only the brand palette', () => {
  for (const svg of [markSvg(onWhite), smallMarkSvg(onWhite), tileSvg(64), markSvg({ roof: PALETTE.lime, body: PALETTE.lime, size: 400 })]) {
    for (const c of colours(svg)) assert.ok(allowed.has(c), c);
  }
  assert.deepEqual(PALETTE, { pine: '#103C30', lime: '#C1F554', limeDark: '#8FC21F', white: '#FFFFFF' });
});

test('the small mark drops the cargo so it stays clear at tab size', () => {
  assert.ok(shapes(smallMarkSvg(onWhite)) < shapes(markSvg(onWhite)));
  assert.doesNotMatch(smallMarkSvg(onWhite), /id="cargo"/);
  assert.match(markSvg(onWhite), /id="cargo"/);
  assert.match(tileSvg(64), /#103C30/);
  assert.doesNotMatch(tileSvg(64), /id="cargo"/);
});

test('the phone home-screen tile is full-bleed (iOS rounds it and blackens transparent corners)', () => {
  assert.match(tileSvg(180, { square: true }), /<rect width="100" height="100" rx="0"/);
  assert.match(tileSvg(64), /<rect width="100" height="100" rx="22"/);
});

test('one-colour version is truly one colour (cut-outs are transparent)', () => {
  const svg = markSvg({ roof: PALETTE.lime, body: PALETTE.lime, size: 400 });
  assert.deepEqual([...new Set(colours(svg).filter(c => c !== '#FFFFFF'))], ['#C1F554']);
  assert.match(svg, /<mask\b/);
});

test('committed logo files match the logo module', async () => {
  assert.equal(await readFile(new URL('assets/favicon.svg', site), 'utf8'), tileSvg(64));
  assert.equal(await readFile(new URL('assets/jps-mark.svg', site), 'utf8'), markSvg(onWhite));
  assert.equal(await readFile(new URL('brand/jps-mark-lime.svg', site), 'utf8'), markSvg({ roof: PALETTE.lime, body: PALETTE.lime, size: 400 }));
});
