// Runs the real Workers AI photo model on a folder of test photos and prints the resulting quote.
// Usage: CF_TOKEN=... CF_ACCOUNT=... node scripts/eval-vision.mjs <folder> [file ...]
// Uses the same prompt, schema and pricing as the live API. Photos never leave your machine except
// to Cloudflare Workers AI. Do not commit test photos.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildRequest, parseAssessment, VISION_MODEL } from '../src/vision.mjs';
import { priceQuote } from '../src/pricing.mjs';

const [folder, ...only] = process.argv.slice(2);
const token = process.env.CF_TOKEN; const account = process.env.CF_ACCOUNT;
if (!folder || !token || !account) throw new Error('Usage: CF_TOKEN=... CF_ACCOUNT=... node scripts/eval-vision.mjs <folder> [file ...]');
const files = only.length ? only : (await readdir(folder)).filter((f) => /\.jpe?g$/i.test(f) && !f.startsWith('sheet')).sort();
for (const file of files) {
  const bytes = new Uint8Array(await readFile(join(folder, file)));
  const started = Date.now();
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${VISION_MODEL}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(buildRequest([{ type: 'image/jpeg', bytes }], ''))
  });
  const data = await res.json();
  let line;
  try {
    const a = parseAssessment(data.result);
    const q = priceQuote(a);
    line = `${q.status === 'priced' ? q.display : 'PATRICK: ' + q.reasons.join(',')} | load ${a.loadEstimate.min}-${a.loadEstimate.max} | ${a.photoQuality} | ${a.items.map((i) => `${i.count} ${i.category}`).join(', ')}${a.heavyMaterial ? ' | HEAVY' : ''}${a.hazardousMaterial ? ' | HAZ' : ''} | usage ${JSON.stringify(data.result?.usage || {})}`;
  } catch (error) {
    line = `PARSE FAIL (${error.message}) status=${res.status} ${JSON.stringify(data.errors || '').slice(0, 200)}`;
  }
  console.log(`${file}: ${line} | ${Date.now() - started} ms`);
}
