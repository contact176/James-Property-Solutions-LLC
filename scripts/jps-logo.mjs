// James Property Solutions logo ("Roof & haul"): a roof over a pickup carrying a box and an armchair.
// Single source of the artwork. scripts/make-images.mjs writes the committed files from it, and
// tests/logo.test.mjs checks those files still match. Brand guide: brand/BRAND-GUIDE.md.
//
// Drawn on a 100-unit grid. Cut-outs (cab window, wheel rings, the gaps that separate the box and
// the chair from the truck) are a mask, so a one-colour version prints as a single ink.

export const PALETTE = { pine: '#103C30', lime: '#C1F554', limeDark: '#8FC21F', white: '#FFFFFF' };

const ROOF = '12,40 50,11 88,40';
// Pickup facing right: bed, cab with a raked windshield, short hood.
const TRUCK = 'M13 60H60V51Q60 48 63 48H76.5Q78.3 48 79.3 49.5L85.5 59H88Q91 59 91 62V71Q91 74 88 74H13Q10 74 10 71V63Q10 60 13 60Z';
const WINDOW = 'M64 51.5H75.6L80.5 59H64Z';
const WHEELS = [27, 75];

// Mask: white shows the truck colour, black cuts through to the background.
function truckMask({ cargo, lift = 0 }) {
  const wheels = WHEELS.map((cx) => `<circle cx="${cx}" cy="74" r="10.2" fill="black"/><circle cx="${cx}" cy="74" r="7.6" fill="white"/><circle cx="${cx}" cy="74" r="2.7" fill="black"/>`).join('');
  const goods = cargo ? `<g id="cargo">`
    // Box with a tape strip, sitting in the bed.
    + `<rect x="17" y="44.5" width="17" height="14.1" rx="1.6" fill="white"/><rect x="24.7" y="44.5" width="1.6" height="6" fill="black"/>`
    // Armchair: back, seat, then arms outlined in black so they read as separate pieces.
    + `<rect x="41.6" y="42.4" width="12.8" height="10.6" rx="3.4" fill="white"/>`
    + `<rect x="41.6" y="52.9" width="12.8" height="5.7" rx="1.1" fill="white"/><rect x="41.6" y="51.7" width="12.8" height="1.2" fill="black"/>`
    + `<rect x="36.6" y="47.2" width="5.8" height="11.4" rx="2.7" fill="white" stroke="black" stroke-width="1.5"/>`
    + `<rect x="53.6" y="47.2" width="5.8" height="11.4" rx="2.7" fill="white" stroke="black" stroke-width="1.5"/></g>` : '';
  // The bed rim (a thin cut at y 58.6-60) keeps the cargo from merging into the truck.
  return `<g transform="translate(0 ${lift})">${goods}<rect x="10" y="58.6" width="51" height="1.4" fill="black"/>`
    + `<path d="${TRUCK}" fill="white"/><path d="${WINDOW}" fill="black"/><rect x="59.3" y="61" width="1.4" height="9" fill="black"/>${wheels}</g>`;
}

function svg({ size, body, roof, roofWidth, cargo, lift, shift, id, background = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">`
    + `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">${truckMask({ cargo, lift })}</mask></defs>`
    + background
    + `<g transform="translate(0 ${shift})"><polyline points="${ROOF}" fill="none" stroke="${roof}" stroke-width="${roofWidth}" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<rect x="0" y="0" width="100" height="100" fill="${body}" mask="url(#${id})"/></g></svg>\n`;
}

/** Full mark with cargo, for 40 px and up (header, footer, shirt, print). */
export const markSvg = ({ roof, body, size }) =>
  svg({ size, body, roof, roofWidth: 8, cargo: true, lift: 0, shift: 6, id: 'jps-cut' });

/** Small mark for 16-32 px: roof and truck only, heavier roof, truck raised into the space. */
export const smallMarkSvg = ({ roof, body, size }) =>
  svg({ size, body, roof, roofWidth: 10, cargo: false, lift: -6, shift: 9, id: 'jps-cut-s' });

/** App tile (favicon, touch icon, schema logo, content-page header): pine square, lime roof, white truck.
 *  square: true for the phone home-screen icon, which the phone rounds itself. */
export function tileSvg(size, { square = false } = {}) {
  const inner = svg({ size: 100, body: PALETTE.white, roof: PALETTE.lime, roofWidth: 10, cargo: false, lift: -6, shift: 9, id: 'jps-cut-t' })
    .replace(/^<svg [^>]*>/, '').replace(/<\/svg>\n$/, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">`
    + `<rect width="100" height="100" rx="${square ? 0 : 22}" fill="${PALETTE.pine}"/><g transform="translate(8.5 7) scale(0.83)">${inner}</g></svg>\n`;
}
