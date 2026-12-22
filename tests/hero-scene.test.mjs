import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { heroSceneSvg } from '../scripts/hero-scene.mjs';

const scene = heroSceneSvg();

test('the hero scene is one self-contained SVG, wide enough for 1920 px screens without zooming', () => {
  assert.match(scene, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="-480 0 1920 760"/);
  assert.match(scene, /<rect x="-480" width="1920" height="760" fill="url\(#scene-sky\)"\/>/, 'sky reaches the left edge');
  for (const band of ['scene-field', 'scene-rows', 'scene-lawn']) assert.match(scene, new RegExp(`<path d="M-480 [^"]+" fill="url\\(#${band}\\)"`), band);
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
