import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { heroSceneSvg } from '../scripts/hero-scene.mjs';

const scene = heroSceneSvg();

test('the hero scene is one self-contained SVG on a 1440 x 760 canvas', () => {
  assert.match(scene, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 1440 760"/);
  assert.match(scene, /<\/svg>\n$/);
  assert.doesNotMatch(scene, /<text\b/, 'no lettering in the picture');
  assert.doesNotMatch(scene, /<image\b|href=|url\(\s*["']?(?:https?:|\/|data:)/i, 'no external or embedded files');
  for (const [ref] of scene.matchAll(/url\([^)]*\)/g)) assert.match(ref, /^url\(#[a-z0-9-]+\)$/, ref);
});

test('the truck carries the one-colour lime JPS logo, with ids that cannot clash', () => {
  assert.ok(scene.includes('#103C30') && scene.includes('#C1F554'));
  assert.match(scene, /<mask id="scene-logo-cut"/);
  assert.doesNotMatch(scene, /id="jps-cut"|id="cargo"/);
  const ids = [...scene.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(new Set(ids).size, ids.length, 'every id is unique');
  for (const [, ref] of scene.matchAll(/url\(#([a-z0-9-]+)\)/g)) assert.ok(ids.includes(ref), `defined: ${ref}`);
});

test('the scene stays small', () => {
  assert.ok(Buffer.byteLength(scene) < 40 * 1024, `${Buffer.byteLength(scene)} bytes`);
});

test('the committed scene file matches the module', async () => {
  const file = (await readFile(new URL('../assets/hero-scene.svg', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
  assert.equal(file, scene);
});
