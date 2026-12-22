// Homepage hero scene: a drawn Indiana house with the JPS pickup (lime logo on the door) in the drive.
// One self-contained SVG: no text, no external files. The canvas runs from x -480 to 1440: the left is
// calm sky and fields for the headline (wide screens see all of it, 1440 px screens crop it), and
// phones crop to the right (house and truck). Design: docs/superpowers/specs/2026-12-22-illustrated-hero-design.md
//   node scripts/hero-scene.mjs   writes assets/hero-scene.svg (tests/hero-scene.test.mjs checks it matches)
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { markSvg, PALETTE } from './jps-logo.mjs';

const C = {
  pine: PALETTE.pine, pineDark: '#0A2820', lime: PALETTE.lime, door: '#2E7D32',
  leaf: '#3F7A45', leafLight: '#4E8F50', far: '#7FA36B', farDark: '#6A9459', bark: '#6B4A2E',
  slate: '#2E4D47', slateDark: '#25403B', siding: '#F6F1E4', sidingLine: '#E2D8C1', gable: '#EAE2CF',
  glass: '#9FC7D8', brick: '#A8553A', brickDark: '#8E4630', sun: '#F7B44C', flower: '#F28C38',
  drive: '#DCD6C8', driveEdge: '#C9C1AF', step: '#DCD5C5', stepDark: '#CFC7B5', stone: '#B7AE9B',
  box: '#C99A5B', boxTape: '#A97B42', chair: '#C8643B', shade: '#F7E6B4', tyre: '#1E2A27', hub: '#C9CFCB',
  head: '#FFE7A3', tail: '#E0573A'
};

/** The one-colour lime logo, nested for the truck door, with ids renamed so they cannot clash. */
function doorLogo(x, y, size) {
  return markSvg({ roof: C.lime, body: C.lime, size })
    .trim()
    .replace(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+"/, `<svg x="${x}" y="${y}" width="${size}" height="${size}"`)
    .replaceAll('id="jps-cut"', 'id="scene-logo-cut"').replaceAll('url(#jps-cut)', 'url(#scene-logo-cut)')
    .replace(' id="cargo"', '');
}

const circles = (fill, list) => `<g fill="${fill}">${list.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('')}</g>`;

function window4(x, y) {
  return `<rect x="${x}" y="${y}" width="70" height="78" rx="3" fill="#fff"/><rect x="${x + 6}" y="${y + 6}" width="58" height="66" fill="${C.glass}"/>`
    + `<path d="M${x + 35} ${y + 6}V${y + 72}M${x + 6} ${y + 39}H${x + 64}" stroke="#fff" stroke-width="3.5"/>`
    + `<rect x="${x - 8}" y="${y}" width="8" height="78" fill="${C.slate}"/><rect x="${x + 70}" y="${y}" width="8" height="78" fill="${C.slate}"/>`;
}

function window2(x, y) {
  return `<rect x="${x}" y="${y}" width="42" height="58" rx="2" fill="#fff"/><rect x="${x + 4}" y="${y + 4}" width="34" height="50" fill="${C.glass}"/>`
    + `<path d="M${x + 21} ${y + 4}V${y + 54}" stroke="#fff" stroke-width="3"/>`;
}

export function heroSceneSvg() {
  const defs = '<defs>'
    + '<linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE8F3"/><stop offset=".62" stop-color="#E9F4F1"/><stop offset="1" stop-color="#F4F8E6"/></linearGradient>'
    + '<linearGradient id="scene-lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9CC6E"/><stop offset="1" stop-color="#7FAF4E"/></linearGradient>'
    + '<linearGradient id="scene-field" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9DDA0"/><stop offset="1" stop-color="#B4D083"/></linearGradient>'
    + '<radialGradient id="scene-glow"><stop offset="0" stop-color="#FFD98A" stop-opacity=".75"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient>'
    + `<pattern id="scene-siding" width="10" height="13" patternUnits="userSpaceOnUse"><rect width="10" height="13" fill="${C.siding}"/><rect y="11.5" width="10" height="1.5" fill="${C.sidingLine}"/></pattern>`
    + `<pattern id="scene-shingle" width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill="${C.slate}"/><path d="M0 11.5H18M9 0V6" stroke="${C.slateDark}" stroke-width="1.2"/></pattern>`
    + '<pattern id="scene-rows" width="22" height="8" patternUnits="userSpaceOnUse"><path d="M0 7H22" stroke="#A3C276" stroke-width="2"/></pattern>'
    + '</defs>';

  const sky = '<rect x="-480" width="1920" height="760" fill="url(#scene-sky)"/>'
    + '<circle cx="1190" cy="168" r="150" fill="url(#scene-glow)"/>'
    + `<circle cx="1190" cy="168" r="68" fill="${C.sun}"/>`
    + '<g fill="#fff" opacity=".85"><ellipse cx="930" cy="118" rx="90" ry="15"/><ellipse cx="985" cy="104" rx="52" ry="16"/><ellipse cx="1330" cy="250" rx="80" ry="13"/><ellipse cx="1060" cy="300" rx="60" ry="10"/></g>'
    + `<g fill="none" stroke="${C.slate}" stroke-width="2.4" stroke-linecap="round"><path d="M1040 210q8-8 15 0q7-8 15 0"/><path d="M1085 186q6-6 11 0q6-6 11 0"/><path d="M1015 240q5-5 10 0q5-5 10 0"/></g>`;

  const land = '<path d="M-480 598Q-120 590 0 596Q360 584 720 590T1440 588V640H-480Z" fill="url(#scene-field)"/>'
    + '<path d="M-480 602Q-120 594 0 600Q360 588 720 594T1440 592V640H-480Z" fill="url(#scene-rows)" opacity=".7"/>'
    + circles(C.far, [[-430, 591, 14], [-404, 587, 18], [-300, 592, 11], [-196, 589, 16], [-172, 593, 11], [-70, 590, 13], [40, 588, 13], [62, 584, 17], [88, 590, 11], [210, 586, 15], [232, 590, 11], [380, 584, 18], [405, 589, 12], [430, 586, 15], [560, 590, 12], [640, 585, 16], [662, 590, 11]])
    + `<g fill="${C.farDark}"><rect x="60" y="590" width="3" height="10"/><rect x="402" y="592" width="3" height="10"/><rect x="638" y="590" width="3" height="10"/></g>`
    + '<path d="M-480 628Q-200 636 0 632Q500 618 900 626T1440 618V760H-480Z" fill="url(#scene-lawn)"/>';

  const trees = `<rect x="1366" y="300" width="30" height="340" fill="${C.bark}"/><path d="M1380 420Q1350 380 1320 372" stroke="${C.bark}" stroke-width="12" fill="none"/>`
    + circles(C.leaf, [[1395, 210, 95], [1310, 300, 72], [1430, 330, 80], [1330, 180, 60]])
    + circles(C.leafLight, [[1360, 250, 58], [1290, 340, 40], [1420, 140, 52]])
    + `<rect x="742" y="470" width="14" height="150" fill="${C.bark}"/>`
    + circles(C.leafLight, [[748, 445, 56], [712, 480, 38], [786, 478, 40]]);

  const house = `<rect x="1124" y="236" width="34" height="96" fill="${C.brick}"/><rect x="1120" y="230" width="42" height="10" fill="${C.brickDark}"/>`
    + '<polygon points="808,356 1010,212 1212,356" fill="url(#scene-shingle)"/>'
    + `<polygon points="808,356 1010,212 1212,356" fill="none" stroke="${C.siding}" stroke-width="7" stroke-linejoin="round"/>`
    + '<rect x="834" y="352" width="352" height="262" fill="url(#scene-siding)"/>'
    + `<polygon points="904,352 1010,276 1116,352" fill="${C.gable}"/>`
    + `<rect x="986" y="306" width="48" height="38" rx="4" fill="#fff"/><rect x="991" y="311" width="38" height="28" fill="${C.glass}"/><path d="M1010 311V339M991 325H1029" stroke="#fff" stroke-width="3"/>`
    + window4(864, 386) + window4(1086, 386)
    + '<polygon points="900,494 1010,450 1120,494" fill="url(#scene-shingle)"/>'
    + `<rect x="896" y="492" width="228" height="12" fill="${C.siding}"/><rect x="910" y="504" width="12" height="102" fill="#fff"/><rect x="1098" y="504" width="12" height="102" fill="#fff"/>`
    + `<rect x="984" y="516" width="52" height="90" rx="3" fill="${C.door}"/><rect x="992" y="524" width="36" height="22" rx="2" fill="${C.glass}"/><circle cx="1026" cy="566" r="3" fill="${C.sun}"/>`
    + window2(932, 524) + window2(1046, 524)
    + '<path d="M922 584H982M1038 584H1098" stroke="#fff" stroke-width="5"/>'
    + `<g fill="#fff">${[928, 944, 960, 1056, 1072, 1088].map((x) => `<rect x="${x}" y="584" width="4" height="22"/>`).join('')}</g>`
    + `<rect x="826" y="604" width="368" height="14" fill="${C.stone}"/><rect x="970" y="604" width="80" height="10" fill="${C.step}"/><rect x="962" y="614" width="96" height="10" fill="${C.stepDark}"/>`
    + circles(C.leaf, [[850, 606, 22], [884, 612, 18], [1140, 610, 20], [1176, 606, 23]])
    + circles(C.flower, [[846, 596, 4], [862, 604, 3.5], [880, 600, 4], [1146, 598, 4], [1170, 594, 3.5], [1184, 604, 4]]);

  const drive = `<path d="M1080 760L1150 628H1340L1440 700V760Z" fill="${C.drive}"/><path d="M1150 628H1340L1440 700" fill="none" stroke="${C.driveEdge}" stroke-width="3"/>`;

  const wheel = (cx) => `<circle cx="${cx}" cy="168" r="30" fill="${C.tyre}"/><circle cx="${cx}" cy="168" r="14" fill="${C.hub}"/><circle cx="${cx}" cy="168" r="5" fill="${C.tyre}"/>`;
  // Pickup facing left; a box, an armchair and a lamp in the bed.
  const truck = '<g transform="translate(1012 512)">'
    + '<ellipse cx="190" cy="186" rx="190" ry="12" fill="#000" opacity=".12"/>'
    + `<rect x="186" y="56" width="70" height="56" rx="3" fill="${C.box}"/><path d="M186 74H256M221 56V74" stroke="${C.boxTape}" stroke-width="3"/>`
    + `<g fill="${C.chair}"><rect x="262" y="46" width="62" height="54" rx="14"/><rect x="256" y="86" width="76" height="30" rx="8"/><rect x="250" y="70" width="16" height="46" rx="7"/><rect x="322" y="70" width="16" height="46" rx="7"/></g>`
    + `<path d="M300 28l20 26h-40z" fill="${C.shade}"/><rect x="298" y="54" width="4" height="12" fill="${C.bark}"/>`
    + `<path d="M22 104H66L96 54Q102 46 112 46H166Q176 46 176 56V112H362Q372 112 372 122V156Q372 166 362 166H20Q10 166 10 156V116Q10 104 22 104Z" fill="${C.pine}"/>`
    + `<rect x="176" y="106" width="196" height="12" fill="${C.pineDark}"/>`
    + `<path d="M80 102L106 62Q109 57 116 57H160Q165 57 165 62V102Z" fill="${C.glass}"/><path d="M138 57V102" stroke="${C.pine}" stroke-width="6"/>`
    + doorLogo(94, 106, 56)
    + `<rect x="2" y="138" width="20" height="16" rx="4" fill="${C.hub}"/><rect x="14" y="116" width="12" height="10" rx="2" fill="${C.head}"/><rect x="362" y="122" width="10" height="16" rx="2" fill="${C.tail}"/>`
    + wheel(80) + wheel(300)
    + '</g>';

  const front = `<g fill="${C.leaf}"><path d="M1380 760q10-60 30-80q-6 40-10 80z"/><path d="M1408 760q4-50 26-70q-8 36-12 70z"/></g>`
    + circles(C.sun, [[1396, 706, 7], [1424, 694, 6], [1366, 726, 6]]);

  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-480 0 1920 760" preserveAspectRatio="xMaxYMax slice">'
    + defs + sky + land + trees + house + drive + truck + front + '</svg>\n';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await writeFile(new URL('../assets/hero-scene.svg', import.meta.url), heroSceneSvg());
  console.log(`Wrote assets/hero-scene.svg (${Buffer.byteLength(heroSceneSvg())} bytes)`);
}
