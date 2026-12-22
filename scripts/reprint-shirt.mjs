// One-off retouch: replaces the "Haulroost" shirt print in the hero photo with the one-colour JPS logo,
// screen-print style. Run only when the logo changes:
//   git show 015b7cb:assets/haulroost.png > original.png      (the untouched photo)
//   node scripts/reprint-shirt.mjs <dir-containing-node_modules/sharp> original.png assets/haulroost.png assets/haulroost-mobile.jpg
// Method: remove only the old lime letters, rebuild them from the surrounding shirt and copy the weave
// back in; render the lime mark, tilted like the old print, and let the shirt's light, folds and weave
// shade the ink. Pixels outside the print area are left untouched. The phone image is a resize.
import { createRequire } from 'node:module';
import { markSvg } from './jps-logo.mjs';

const [sharpDir, origPath, outPng, outJpg] = process.argv.slice(2);
if (!outJpg) throw new Error('usage: node scripts/reprint-shirt.mjs <sharp-dir> <original.png> <out.png> <out-mobile.jpg>');
const sharp = createRequire(sharpDir.replace(/[\\/]?$/, '/') + 'package.json')('sharp');

// Geometry of this photo (1942 x 809): the old print and where the new one goes.
const OLD_BOX = { x0: 1105, x1: 1375, y0: 270, y1: 348 };
const PRINT = { cx: 1239, cy: 322, size: 170, tilt: 3 };
const INK = [204, 233, 46];          // the original print's lime under average light

const { data: src, info } = await sharp(origPath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, N = W * H;
if (W !== 1942 || H !== 809) throw new Error(`expected the 1942x809 hero photo, got ${W}x${H}`);
const img = Float32Array.from(src);
const at = (x, y) => y * W + x;

// sharp widens 1-channel raw input to 3 channels on output; keep one so indexes line up.
async function blur(chan, sigma) {
  const u8 = Buffer.alloc(N); for (let i = 0; i < N; i++) u8[i] = Math.max(0, Math.min(255, Math.round(chan[i])));
  const out = await sharp(u8, { raw: { width: W, height: H, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer();
  if (out.length !== N) throw new Error('blur channel mismatch');
  return Float32Array.from(out);
}
const luminance = (rgb) => { const L = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2]; return L; };

// 1. Old letters: lime-ish pixels in the old box, dilated 5 px to take the soft edges too.
let old = new Uint8Array(N);
for (let y = OLD_BOX.y0; y <= OLD_BOX.y1; y++) for (let x = OLD_BOX.x0; x <= OLD_BOX.x1; x++) {
  const i = at(x, y) * 3; if (src[i + 1] - src[i + 2] > 32 && src[i + 1] > 78 && src[i] > 45) old[at(x, y)] = 1;
}
for (let pass = 0; pass < 5; pass++) {
  const next = old.slice();
  for (let y = OLD_BOX.y0 - 6; y <= OLD_BOX.y1 + 6; y++) for (let x = OLD_BOX.x0 - 6; x <= OLD_BOX.x1 + 6; x++)
    if (!old[at(x, y)] && (old[at(x - 1, y)] || old[at(x + 1, y)] || old[at(x, y - 1)] || old[at(x, y + 1)])) next[at(x, y)] = 1;
  old = next;
}

// 2. Fill them with a weighted blur of the surrounding shirt only (normalised convolution), which keeps
//    the folds' smooth shading, then copy the weave from plain shirt below.
//    Bold letters are wider than a small blur reaches, so fill in passes of growing radius; each pass
//    fills only pixels with enough surrounding shirt (weight >= 12 of 255) for an accurate average.
const knownW = new Float32Array(N); for (let i = 0; i < N; i++) knownW[i] = old[i] ? 0 : 255;
const pending = old.slice();
const sigmas = [4, 9, 18, 36];
for (const sigma of sigmas) {
  const weight = await blur(knownW, sigma);
  const last = sigma === sigmas[sigmas.length - 1];
  const take = new Uint8Array(N); for (let i = 0; i < N; i++) take[i] = pending[i] && (weight[i] >= 12 || (last && weight[i] > 0)) ? 1 : 0;
  for (let c = 0; c < 3; c++) {
    const chan = new Float32Array(N); for (let i = 0; i < N; i++) chan[i] = old[i] ? 0 : src[i * 3 + c];
    const spread = await blur(chan, sigma);
    for (let i = 0; i < N; i++) if (take[i]) img[i * 3 + c] = (spread[i] / weight[i]) * 255;
  }
  for (let i = 0; i < N; i++) if (take[i]) pending[i] = 0;
}
if (pending.some(Boolean)) throw new Error('some old-letter pixels could not be rebuilt');
const L0 = luminance(Float32Array.from(src)), L0soft = await blur(L0, 1.6);
for (let y = OLD_BOX.y0 - 8; y <= OLD_BOX.y1 + 8; y++) for (let x = OLD_BOX.x0 - 8; x <= OLD_BOX.x1 + 8; x++) {
  const p = at(x, y); if (!old[p]) continue;
  const q = at(x, y + 78); const weave = (L0[q] - L0soft[q]) * 0.9;
  for (let c = 0; c < 3; c++) img[p * 3 + c] = Math.max(0, Math.min(255, img[p * 3 + c] + weave));
}

// 3. The mark as an ink mask: rendered at 3x, tilted, scaled to size, softened like ink on cotton.
const big = PRINT.size * 3;
const mark = await sharp(Buffer.from(markSvg({ roof: '#FFFFFF', body: '#FFFFFF', size: big })))
  .ensureAlpha().rotate(PRINT.tilt, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
const meta = await sharp(mark).metadata();
const w = Math.round(meta.width / 3), h = Math.round(meta.height / 3);
const markAlpha = await sharp(mark).resize(w, h, { kernel: 'lanczos3' }).extractChannel(3).raw().toBuffer();
const left = Math.round(PRINT.cx - w / 2), top = Math.round(PRINT.cy - h / 2);
const alphaFull = Buffer.alloc(N);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) alphaFull[at(left + x, top + y)] = markAlpha[y * w + x];
const soft = await sharp(alphaFull, { raw: { width: W, height: H, channels: 1 } }).blur(0.55).extractChannel(0).raw().toBuffer();

// 4. Ink follows the shirt: broad light and folds, plus the weave showing through the print.
const L = luminance(img), Lbroad = await blur(L, 7), Lfine = await blur(L, 1.2);
let sum = 0, count = 0;
for (let i = 0; i < N; i++) if (soft[i] > 128) { sum += Lbroad[i]; count++; }
const mean = sum / count;
for (let i = 0; i < N; i++) {
  const a = (soft[i] / 255) * 0.96; if (a <= 0.002) continue;
  const f = Math.pow(Math.max(0.55, Math.min(1.4, Lbroad[i] / mean)), 0.85) + ((L[i] - Lfine[i]) / mean) * 0.55;
  for (let c = 0; c < 3; c++) img[i * 3 + c] = img[i * 3 + c] * (1 - a) + Math.max(0, Math.min(255, INK[c] * f)) * a;
}

const out = Buffer.alloc(N * 3); for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(255, Math.round(img[i])));
const raw = { raw: { width: W, height: H, channels: 3 } };
await sharp(out, raw).png({ compressionLevel: 9, adaptiveFiltering: true, palette: false }).toFile(outPng);
await sharp(out, raw).resize(1000, 417, { kernel: 'lanczos3' }).jpeg({ quality: 84, mozjpeg: true }).toFile(outJpg);
console.log(`Reprinted: mark ${w}x${h} at ${left},${top}; ${old.reduce((s, v) => s + v, 0)} old-letter pixels rebuilt.`);
