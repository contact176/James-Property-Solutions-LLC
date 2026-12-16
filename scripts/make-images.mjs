// One-off image generator. The outputs are committed, so the site build does not need sharp.
// Run again only when the hero photo or the logo changes:
//   node scripts/make-images.mjs [path-to-sharp]
// sharp is not a dependency of this project; by default it is loaded from the parent
// audit folder's node_modules (../node_modules/sharp).
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const require = createRequire(import.meta.url);
const sharp = require(process.argv[2] || fileURLToPath(new URL('../node_modules/sharp', root)));
const out = new URL('assets/', root);
await mkdir(out, { recursive: true });
const file = name => fileURLToPath(new URL(name, out));
const hero = fileURLToPath(new URL('jps-hero-truck.jpg', root));

// Hero photo: WebP at three widths, no upscaling, metadata stripped (sharp's default).
// Quality 50 is enough under the hero's dark overlay; phones always get the 800 px file.
for (const width of [800, 1200, 1448]) {
  await sharp(hero).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 50, effort: 6 }).toFile(file(`hero-${width}.webp`));
}

// "JPS" tile used by the header: favicon (SVG), touch icon and schema logo (PNG).
const tile = size => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#123247"/><stop offset="1" stop-color="#1F5F78"/></linearGradient></defs>
  <rect width="64" height="64" rx="16" fill="url(#g)"/>
  <text x="32" y="40.5" text-anchor="middle" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="21" font-weight="700" fill="#FFFFFF">JPS</text>
</svg>\n`;
await writeFile(file('favicon.svg'), tile(64));
await sharp(Buffer.from(tile(180))).png().toFile(file('apple-touch-icon.png'));
await sharp(Buffer.from(tile(512))).png().toFile(file('logo-512.png'));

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
