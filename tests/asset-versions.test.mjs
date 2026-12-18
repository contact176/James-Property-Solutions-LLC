// Code files are linked with a content hash (?v=…), so a release reaches every phone at once instead of
// after the 1-day asset cache. The stamp must change exactly when the file's content changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, ['scripts/build-site.mjs'], { cwd: root });
const stamp = async (file) => createHash('sha256').update(await readFile(new URL(file, root))).digest('hex').slice(0, 10);

test('every page links code files with their current content hash', async () => {
  const pages = (await readdir(new URL('dist/', root))).filter((f) => f.endsWith('.html'));
  assert.ok(pages.length >= 8);
  for (const file of ['assets/site.css', 'assets/site.js', 'assets/instant-quote.js']) {
    const versioned = `/${file}?v=${await stamp(file)}"`;
    let uses = 0;
    for (const page of pages) {
      const html = await readFile(new URL(`dist/${page}`, root), 'utf8');
      assert.doesNotMatch(html, new RegExp(`/${file.replace('.', '\\.')}"`), `${page} links ${file} without a version`);
      uses += html.split(versioned).length - 1;
    }
    assert.ok(uses > 0, `${file} is linked with ?v=${await stamp(file)}`);
  }
});

test('versioned code files may be cached for a year; everything else keeps the 1-day cache', async () => {
  const headers = await readFile(new URL('dist/_headers', root), 'utf8');
  for (const file of ['site.css', 'site.js', 'instant-quote.js']) {
    const rule = headers.split(/\n(?=\/)/).find((block) => block.startsWith(`/assets/${file}\n`));
    assert.ok(rule, `rule for ${file}`);
    assert.match(rule, /^ {2}! Cache-Control$/m, `${file} drops the general asset cache header`);
    assert.match(rule, /^ {2}Cache-Control: public, max-age=31536000, immutable$/m);
  }
  assert.match(headers, /\/assets\/\*\n {2}Cache-Control: public, max-age=86400/);
});
