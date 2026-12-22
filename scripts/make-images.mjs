// One-off image generator. The outputs are committed, so the site build does not need sharp.
// Run again only when the hero photo or the logo changes:
//   node scripts/make-images.mjs [--logo-only] [path-to-sharp]
// --logo-only rewrites just the logo files (hero WebPs and og-image.jpg are left alone).
// sharp is not a dependency of this project; by default it is loaded from the parent
// audit folder's node_modules (../node_modules/sharp).
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { markSvg, tileSvg, PALETTE } from './jps-logo.mjs';

const root = new URL('../', import.meta.url);
const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const logoOnly = args.includes('--logo-only');
const sharpPath = args.find((a) => a !== '--logo-only');
const sharp = require(sharpPath || fileURLToPath(new URL('../node_modules/sharp', root)));
const out = new URL('assets/', root);
await mkdir(out, { recursive: true });
const file = name => fileURLToPath(new URL(name, out));
const hero = fileURLToPath(new URL('jps-hero-truck.jpg', root));

// Logo files from scripts/jps-logo.mjs: tab icon (SVG), touch icon and schema logo (PNG),
// the homepage mark, and the one-colour print master in brand/.
await mkdir(new URL('brand/', root), { recursive: true });
await writeFile(file('favicon.svg'), tileSvg(64));
await sharp(Buffer.from(tileSvg(180, { square: true }))).png().toFile(file('apple-touch-icon.png'));
await sharp(Buffer.from(tileSvg(512))).png().toFile(file('logo-512.png'));
await writeFile(file('jps-mark.svg'), markSvg({ roof: PALETTE.limeDark, body: PALETTE.pine, size: 96 }));
await writeFile(fileURLToPath(new URL('brand/jps-mark-lime.svg', root)), markSvg({ roof: PALETTE.lime, body: PALETTE.lime, size: 400 }));
if (logoOnly) { console.log('Logo files written.'); process.exit(0); }

// Hero photo: WebP at three widths, no upscaling, metadata stripped (sharp's default).
// Quality 50 is enough under the hero's dark overlay; phones always get the 800 px file.
for (const width of [800, 1200, 1448]) {
  await sharp(hero).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 50, effort: 6 }).toFile(file(`hero-${width}.webp`));
}

// Link-preview image, 1200x630: the hero photo with the headline over a dark gradient.
const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><linearGradient id="d" x1="0" x2="1"><stop offset="0" stop-color="#08131B" stop-opacity="0.94"/><stop offset="0.55" stop-color="#08131B" stop-opacity="0.72"/><stop offset="1" stop-color="#08131B" stop-opacity="0.05"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#d)"/>
  <g font-family="Segoe UI, Arial, Helvetica, sans-serif" fill="#FFFFFF">
    <text x="72" y="118" font-size="26" font-weight="700" letter-spacing="3" fill="#F3B18E">JAMES PROPERTY SOLUTIONS LLC</text>
    <text x="72" y="218" font-size="66" font-weight="800">Junk removal in</text>
    <text x="72" y="294" font-size="66" font-weight="800">Indianapolis, priced</text>
    <text x="72" y="370" font-size="66" font-weight="800">from a photo.</text>
    <text x="72" y="470" font-size="32" font-weight="600" fill="#E6EEF2">Owner-operated · Veteran-owned</text>
    <text x="72" y="540" font-size="38" font-weight="800">Text (463) 465-6704</text>
  </g>
</svg>`;
await sharp(hero).rotate().resize(1200, 630, { fit: 'cover', position: 'right' })
  .composite([{ input: Buffer.from(overlay) }]).jpeg({ quality: 82, mozjpeg: true }).toFile(file('og-image.jpg'));

console.log('Images written to assets/.');
