import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { heroSceneSvg, heroScenePhoneSvg, PHONE_VIEW } from '../scripts/hero-scene.mjs';

const scene = heroSceneSvg();
const phone = heroScenePhoneSvg();

test('the hero scene is one self-contained SVG, wide enough for 1920 px screens without zooming', () => {
  assert.match(scene, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="-480 0 1920 760"/);
  assert.match(scene, /<rect x="-480" width="1920" height="760" fill="url\(#scene-sky\)"\/>/, 'sky reaches the left edge');
  assert.match(scene, /<path d="M-480 [^"]+" fill="url\(#scene-lawn\)"/, 'lawn reaches the left edge');
  for (const svg of [scene, phone]) {
    assert.match(svg, /<\/svg>\n$/);
    assert.doesNotMatch(svg, /<text\b/, 'no lettering in the picture');
    assert.doesNotMatch(svg, /<image\b|href=|url\(\s*["']?(?:https?:|\/|data:)/i, 'no external or embedded files');
    for (const [ref] of svg.matchAll(/url\([^)]*\)/g)) assert.match(ref, /^url\(#[a-z0-9-]+\)$/, ref);
  }
});

test('the scene tells the junk-removal story in an Indianapolis neighbourhood', () => {
  for (const part of ['scene-skyline', 'scene-neighbours', 'scene-street', 'scene-sidewalk', 'scene-patrick', 'scene-chair', 'scene-load', 'scene-couch', 'scene-mattress', 'scene-bags', 'scene-box']) {
    assert.match(scene, new RegExp(`id="${part}"`), part);
  }
  assert.doesNotMatch(scene, /scene-field|scene-rows/, 'no farm fields');
});

test('the sun is small and soft, so the headline and quote button win attention', () => {
  const sun = scene.match(/<circle id="scene-sun" cx="[\d.]+" cy="[\d.]+" r="([\d.]+)" fill="(#[0-9A-F]{6})"/);
  assert.ok(sun, 'sun is drawn');
  assert.ok(Number(sun[1]) <= 40, `sun radius ${sun[1]}`);
  assert.notEqual(sun[2], '#F7B44C', 'not the old saturated orange');
});

test('the truck carries a bigger one-colour lime JPS logo, with ids that cannot clash', () => {
  assert.ok(scene.includes('#103C30') && scene.includes('#C1F554'));
  assert.match(scene, /<mask id="scene-door-logo-cut"/);
  assert.doesNotMatch(scene, /id="jps-cut"|id="cargo"/);
  const door = scene.match(/<svg id="scene-door-logo" x="[-\d.]+" y="[-\d.]+" width="([\d.]+)"/);
  assert.ok(door && Number(door[1]) * 1.25 >= 70, 'door logo drawn at least 70 px (was 56)');
  for (const svg of [scene, phone]) {
    const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
    assert.equal(new Set(ids).size, ids.length, 'every id is unique');
    for (const [, ref] of svg.matchAll(/url\(#([a-z0-9-]+)\)/g)) assert.ok(ids.includes(ref), `defined: ${ref}`);
  }
});

test('the phone picture is the same drawing, cropped 16:10 to Patrick, the truck and the load', () => {
  const { x, y, width, height } = PHONE_VIEW;
  assert.equal(width / height, 1.6);
  assert.match(phone, new RegExp(`^<svg xmlns="http://www\\.w3\\.org/2000/svg" viewBox="${x} ${y} ${width} ${height}"`));
  assert.equal(phone.replace(/^<svg [^>]+>/, ''), scene.replace(/^<svg [^>]+>/, ''), 'same drawing as desktop');
});

test('the scenes stay small', () => {
  for (const svg of [scene, phone]) assert.ok(Buffer.byteLength(svg) < 40 * 1024, `${Buffer.byteLength(svg)} bytes`);
});

test('the committed scene files match the module', async () => {
  const read = async (file) => (await readFile(new URL(`../assets/${file}`, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
  assert.equal(await read('hero-scene.svg'), scene);
  assert.equal(await read('hero-scene-phone.svg'), phone);
});
