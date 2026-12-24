// Homepage hero scene: an Indianapolis street. Patrick carries a chair down to the JPS pickup, which is
// parked at the curb with a couch, a mattress, bagged junk and a box spilling over the open tailgate.
// A faint downtown skyline sits on the horizon. One self-contained SVG: no text, no external files.
// The canvas runs from x -480 to 1440: the left is calm sky, rooftops and lawn for the headline (wide
// screens see all of it, 1440 px screens crop it). Phones get the same drawing cropped 16:10 to
// Patrick, the truck and the load (PHONE_VIEW). Earlier design: docs/superpowers/specs/2026-12-22-illustrated-hero-design.md
//   node scripts/hero-scene.mjs   writes assets/hero-scene.svg and assets/hero-scene-phone.svg
//   (tests/hero-scene.test.mjs checks both match)
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { markSvg, PALETTE } from './jps-logo.mjs';

const C = {
  pine: PALETTE.pine, pineDark: '#0A2820', lime: PALETTE.lime, door: '#2E7D32',
  leaf: '#3F7A45', leafLight: '#4E8F50', leafFar: '#8DB07A', bark: '#6B4A2E',
  slate: '#2E4D47', slateDark: '#25403B', siding: '#F6F1E4', sidingLine: '#E2D8C1', gable: '#EAE2CF',
  glass: '#9FC7D8', brick: '#A8553A', brickDark: '#8E4630', sun: '#FBE7B0', flower: '#F28C38', knob: '#F7B44C',
  walk: '#DCD6C8', walkEdge: '#C9C1AF', curb: '#CFC8B8', road: '#8F9895', roadDark: '#7E8784',
  step: '#DCD5C5', stepDark: '#CFC7B5', stone: '#B7AE9B', city: '#C3D8DF',
  box: '#C99A5B', boxTape: '#A97B42', boxFlap: '#B7874C', couch: '#C8643B', couchDark: '#A84E2C',
  mattress: '#E4EDF2', mattressEdge: '#B7C9D5', bag: '#33433F', bagTie: '#4C5D58', shade: '#F7E6B4',
  wood: '#B07A45', woodDark: '#8C5E33', skin: '#B97A56', skinDark: '#9C6343', jeans: '#3D5A73', jeansDark: '#34506A',
  boot: '#4A3424', tyre: '#1E2A27', hub: '#C9CFCB', head: '#FFE7A3', tail: '#E0573A'
};

/** Phones show this part of the canvas: Patrick, the truck and the load, 16:10. */
export const PHONE_VIEW = { x: 728, y: 315, width: 712, height: 445 };

/** The one-colour lime logo as a nested SVG, with its mask id renamed so copies cannot clash. */
function limeLogo(id, x, y, size) {
  return markSvg({ roof: C.lime, body: C.lime, size })
    .trim()
    .replace(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+"/, `<svg id="${id}" x="${x}" y="${y}" width="${size}" height="${size}"`)
    .replaceAll('id="jps-cut"', `id="${id}-cut"`).replaceAll('url(#jps-cut)', `url(#${id}-cut)`)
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

/** A simple gabled house standing on baseY, for the neighbours. */
function neighbour(x, baseY, w, h, { roof, wall, trim = '#fff', glass = C.glass, door }) {
  const top = baseY - h;
  const ridge = top - w * 0.42;
  const win = Math.round(w * 0.2);
  return `<polygon points="${x - 6},${top} ${x + w / 2},${ridge} ${x + w + 6},${top}" fill="${roof}"/>`
    + `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${wall}"/>`
    + `<rect x="${x + w * 0.14}" y="${top + h * 0.22}" width="${win}" height="${win}" fill="${glass}" stroke="${trim}" stroke-width="3"/>`
    + `<rect x="${x + w * 0.86 - win}" y="${top + h * 0.22}" width="${win}" height="${win}" fill="${glass}" stroke="${trim}" stroke-width="3"/>`
    + `<rect x="${x + w / 2 - w * 0.09}" y="${baseY - h * 0.5}" width="${w * 0.18}" height="${h * 0.5}" fill="${door}"/>`;
}

export function heroSceneSvg({ viewBox = '-480 0 1920 760' } = {}) {
  const defs = '<defs>'
    + '<linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE8F3"/><stop offset=".62" stop-color="#E9F4F1"/><stop offset="1" stop-color="#F4F8E6"/></linearGradient>'
    + '<linearGradient id="scene-lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9CC6E"/><stop offset="1" stop-color="#8DBB59"/></linearGradient>'
    + '<linearGradient id="scene-yards" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9DDA0"/><stop offset="1" stop-color="#B4D083"/></linearGradient>'
    + '<radialGradient id="scene-glow"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".7"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></radialGradient>'
    + `<pattern id="scene-siding" width="10" height="13" patternUnits="userSpaceOnUse"><rect width="10" height="13" fill="${C.siding}"/><rect y="11.5" width="10" height="1.5" fill="${C.sidingLine}"/></pattern>`
    + `<pattern id="scene-shingle" width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill="${C.slate}"/><path d="M0 11.5H18M9 0V6" stroke="${C.slateDark}" stroke-width="1.2"/></pattern>`
    + `<pattern id="scene-slabs" width="64" height="20" patternUnits="userSpaceOnUse"><rect width="64" height="20" fill="${C.walk}"/><path d="M63 0V20" stroke="${C.walkEdge}" stroke-width="2"/></pattern>`
    + '</defs>';

  // A small, soft sun above the roofline, so the headline and quote button keep the attention.
  const sky = '<rect x="-480" width="1920" height="760" fill="url(#scene-sky)"/>'
    + '<circle cx="1176" cy="96" r="84" fill="url(#scene-glow)"/>'
    + `<circle id="scene-sun" cx="1176" cy="96" r="34" fill="${C.sun}"/>`
    + '<g fill="#fff" opacity=".85"><ellipse cx="930" cy="118" rx="90" ry="15"/><ellipse cx="985" cy="104" rx="52" ry="16"/><ellipse cx="1330" cy="250" rx="80" ry="13"/><ellipse cx="420" cy="380" rx="70" ry="11"/></g>'
    + `<g fill="none" stroke="${C.slate}" stroke-width="2.4" stroke-linecap="round"><path d="M1040 210q8-8 15 0q7-8 15 0"/><path d="M1085 186q6-6 11 0q6-6 11 0"/></g>`;

  // Downtown Indianapolis, faint on the horizon: towers, a twin-spired tower and the Monument.
  const skyline = `<g id="scene-skyline" fill="${C.city}">`
    + '<rect x="548" y="552" width="26" height="52"/><rect x="576" y="530" width="30" height="74"/><rect x="608" y="508" width="32" height="96"/>'
    + '<rect x="644" y="490" width="36" height="114"/><rect x="650" y="478" width="24" height="14"/><rect x="657" y="462" width="10" height="18"/><rect x="661" y="448" width="2" height="16"/>'
    + '<rect x="684" y="516" width="30" height="88"/><rect x="689" y="500" width="3" height="18"/><rect x="706" y="500" width="3" height="18"/>'
    + '<path d="M724 604V540L729 528L734 540V604Z"/><circle cx="729" cy="523" r="4"/><rect x="716" y="592" width="26" height="12"/>'
    + '<rect x="744" y="540" width="28" height="64"/><rect x="774" y="556" width="24" height="48"/>'
    + '</g>';

  // Rooftops of the rest of the street, pale with distance.
  const far = (x, w, h) => neighbour(x, 612, w, h, { roof: '#AFC5BD', wall: '#E3E9DF', trim: '#EEF2EA', glass: '#C3D9DF', door: '#B9CBBF' });
  const farRow = `<g id="scene-neighbours">${[[-470, 54, 34], [-380, 60, 40], [-280, 50, 32], [-190, 62, 38], [-90, 52, 34], [-10, 58, 40], [86, 50, 32], [176, 60, 38], [276, 54, 34], [366, 58, 40], [456, 50, 32]].map(([x, w, h]) => far(x, w, h)).join('')}`
    + '<path d="M-480 606Q0 598 480 604T1440 600V640H-480Z" fill="url(#scene-yards)"/>'
    + neighbour(560, 628, 104, 76, { roof: '#7D9A91', wall: '#EFE7D6', door: '#9C6B4E' })
    + neighbour(684, 630, 96, 70, { roof: '#8EA79F', wall: '#E7EDF0', door: '#5E8070' })
    + '</g>';

  const lawn = '<path d="M-480 626Q-200 632 0 628Q500 618 900 624T1440 618V700H-480Z" fill="url(#scene-lawn)"/>';

  const streetTree = (x, r) => `<rect x="${x - 6}" y="${640 - r}" width="12" height="${r + 52}" fill="${C.bark}"/>`
    + circles(C.leafLight, [[x, 610 - r, r], [x - r * 0.7, 628 - r * 0.6, r * 0.72], [x + r * 0.7, 628 - r * 0.6, r * 0.72]]);
  const streetTrees = streetTree(-330, 38) + streetTree(28, 34) + streetTree(522, 36);

  // The customer's house, set back a little so Patrick and the truck have room in front of it.
  const house = '<g transform="translate(105 75) scale(.86)">'
    + `<rect x="1124" y="236" width="34" height="96" fill="${C.brick}"/><rect x="1120" y="230" width="42" height="10" fill="${C.brickDark}"/>`
    + '<polygon points="808,356 1010,212 1212,356" fill="url(#scene-shingle)"/>'
    + `<polygon points="808,356 1010,212 1212,356" fill="none" stroke="${C.siding}" stroke-width="7" stroke-linejoin="round"/>`
    + '<rect x="834" y="352" width="352" height="262" fill="url(#scene-siding)"/>'
    + `<polygon points="904,352 1010,276 1116,352" fill="${C.gable}"/>`
    + `<rect x="986" y="306" width="48" height="38" rx="4" fill="#fff"/><rect x="991" y="311" width="38" height="28" fill="${C.glass}"/><path d="M1010 311V339M991 325H1029" stroke="#fff" stroke-width="3"/>`
    + window4(864, 386) + window4(1086, 386)
    + '<polygon points="900,494 1010,450 1120,494" fill="url(#scene-shingle)"/>'
    + `<rect x="896" y="492" width="228" height="12" fill="${C.siding}"/><rect x="910" y="504" width="12" height="102" fill="#fff"/><rect x="1098" y="504" width="12" height="102" fill="#fff"/>`
    + `<rect x="984" y="516" width="52" height="90" rx="3" fill="${C.door}"/><rect x="992" y="524" width="36" height="22" rx="2" fill="${C.glass}"/><circle cx="1026" cy="566" r="3" fill="${C.knob}"/>`
    + window2(932, 524) + window2(1046, 524)
    + '<path d="M922 584H982M1038 584H1098" stroke="#fff" stroke-width="5"/>'
    + `<g fill="#fff">${[928, 944, 960, 1056, 1072, 1088].map((x) => `<rect x="${x}" y="584" width="4" height="22"/>`).join('')}</g>`
    + `<rect x="826" y="604" width="368" height="14" fill="${C.stone}"/><rect x="970" y="604" width="80" height="10" fill="${C.step}"/><rect x="962" y="614" width="96" height="10" fill="${C.stepDark}"/>`
    + circles(C.leaf, [[850, 606, 22], [884, 612, 18], [1140, 610, 20], [1176, 606, 23]])
    + circles(C.flower, [[846, 596, 4], [862, 604, 3.5], [880, 600, 4], [1146, 598, 4], [1170, 594, 3.5], [1184, 604, 4]])
    + '</g>';

  const bigTree = `<rect x="1366" y="300" width="30" height="392" fill="${C.bark}"/><path d="M1380 420Q1350 380 1320 372" stroke="${C.bark}" stroke-width="12" fill="none"/>`
    + circles(C.leaf, [[1395, 210, 95], [1310, 300, 72], [1430, 330, 80], [1330, 180, 60]])
    + circles(C.leafLight, [[1360, 250, 58], [1290, 340, 40], [1420, 140, 52]]);

  const frontWalk = `<path d="M955 612H991L1004 690H942Z" fill="${C.walk}"/>`;
  const sidewalk = '<rect id="scene-sidewalk" x="-480" y="688" width="1920" height="22" fill="url(#scene-slabs)"/>'
    + `<rect x="-480" y="710" width="1920" height="7" fill="${C.curb}"/>`;
  const street = `<g id="scene-street"><rect x="-480" y="717" width="1920" height="43" fill="${C.road}"/><rect x="-480" y="717" width="1920" height="4" fill="${C.roadDark}"/></g>`;

  // Pickup facing right at the curb, tailgate open towards Patrick. Drawn in the truck's own units
  // (scaled 1.25): the load first, so the bed wall hides its lower edge, then the body (mirrored from
  // a left-facing drawing), then the tailgate, the spilling box and the door logo.
  const wheel = (cx) => `<circle cx="${cx}" cy="168" r="30" fill="${C.tyre}"/><circle cx="${cx}" cy="168" r="14" fill="${C.hub}"/><circle cx="${cx}" cy="168" r="5" fill="${C.tyre}"/>`;
  const quilting = [];
  for (let y = -14; y <= 96; y += 22) for (const x of [160, 176]) quilting.push(`<circle cx="${x}" cy="${y}" r="2.6"/>`);
  const load = '<g id="scene-load">'
    + `<g id="scene-mattress" transform="rotate(-5 172 112)"><rect x="148" y="-34" width="48" height="148" rx="12" fill="${C.mattress}" stroke="${C.mattressEdge}" stroke-width="3"/>`
    + `<rect x="154" y="-28" width="36" height="136" rx="8" fill="none" stroke="${C.mattressEdge}" stroke-width="1.6" stroke-dasharray="5 4"/><g fill="${C.mattressEdge}">${quilting.join('')}</g></g>`
    + `<g id="scene-bags" fill="${C.bag}"><path d="M114 112Q104 76 124 64Q132 58 140 64Q158 78 150 112Z"/><path d="M126 66l-6-12h18z" fill="${C.bagTie}"/>`
    + `<path d="M118 70Q110 44 126 34Q134 30 140 36Q152 48 144 70Z"/><path d="M128 36l-5-10h15z" fill="${C.bagTie}"/></g>`
    + `<g id="scene-couch"><rect x="12" y="30" width="96" height="48" rx="13" fill="${C.couch}"/><rect x="6" y="68" width="108" height="44" rx="8" fill="${C.couch}"/>`
    + `<path d="M60 36V72M10 76H110" stroke="${C.couchDark}" stroke-width="3"/>`
    + `<rect x="-2" y="52" width="22" height="60" rx="9" fill="${C.couchDark}"/><rect x="100" y="52" width="22" height="60" rx="9" fill="${C.couchDark}"/></g>`
    + '</g>';
  const body = '<g transform="translate(374 0) scale(-1 1)">'
    + `<path d="M22 104H66L96 54Q102 46 112 46H166Q176 46 176 56V112H362Q372 112 372 122V156Q372 166 362 166H20Q10 166 10 156V116Q10 104 22 104Z" fill="${C.pine}"/>`
    + `<rect x="176" y="106" width="196" height="12" fill="${C.pineDark}"/>`
    + `<path d="M80 102L106 62Q109 57 116 57H160Q165 57 165 62V102Z" fill="${C.glass}"/><path d="M138 57V102" stroke="${C.pine}" stroke-width="6"/>`
    + `<rect x="2" y="138" width="20" height="16" rx="4" fill="${C.hub}"/><rect x="14" y="116" width="12" height="10" rx="2" fill="${C.head}"/><rect x="362" y="122" width="10" height="16" rx="2" fill="${C.tail}"/>`
    + wheel(80) + wheel(300)
    + '</g>';
  const tailgate = `<rect x="-42" y="112" width="46" height="9" rx="2" fill="${C.pineDark}"/><path d="M-38 114L4 104" stroke="#6C7A76" stroke-width="2"/>`
    + `<g id="scene-box" transform="rotate(-12 -18 112)"><rect x="-40" y="70" width="46" height="42" fill="${C.box}"/><path d="M-40 84H6M-17 70V84" stroke="${C.boxTape}" stroke-width="3"/>`
    + `<path d="M-40 70L-52 56L-30 60Z M6 70L18 58L-4 60Z" fill="${C.boxFlap}"/>`
    + `<path d="M-22 40l18 22h-36z" fill="${C.shade}"/><rect x="-24" y="60" width="4" height="12" fill="${C.bark}"/></g>`;
  const truck = '<g transform="translate(967 504.5) scale(1.25)">'
    + '<ellipse cx="190" cy="196" rx="200" ry="10" fill="#000" opacity=".14"/>'
    + load + body + tailgate
    + limeLogo('scene-door-logo', 223, 104, 58)
    + '</g>';

  // Patrick, a friendly cartoon in the dark-green JPS shirt, walking a chair to the truck.
  const patrick = '<g id="scene-patrick" transform="translate(-40 0)">'
    + `<path d="M806 618L822 618L812 700L796 700Z" fill="${C.jeansDark}"/><rect x="786" y="697" width="28" height="10" rx="4" fill="${C.boot}"/>`
    + `<path d="M816 618L832 618L846 698L830 700Z" fill="${C.jeans}"/><rect x="828" y="696" width="30" height="10" rx="4" fill="${C.boot}"/>`
    + `<path d="M812 558L846 590L872 596" stroke="${C.skinDark}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    + `<path d="M798 550Q818 538 838 550L842 624H798Z" fill="${C.pine}"/>`
    + limeLogo('scene-shirt-logo', 810, 562, 22)
    + `<path d="M830 548Q846 552 850 566L838 574Q832 566 826 562Z" fill="${C.pine}"/>`
    + `<path d="M842 570L860 592L878 598" stroke="${C.skin}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    + `<rect x="814" y="534" width="11" height="12" fill="${C.skinDark}"/>`
    + `<circle cx="820" cy="518" r="18" fill="${C.skin}"/><circle cx="837" cy="521" r="4" fill="${C.skin}"/><circle cx="811" cy="521" r="4" fill="${C.skinDark}"/>`
    + `<circle cx="829" cy="515" r="2.1" fill="${C.tyre}"/><path d="M826 527q5 4 10-1" stroke="${C.tyre}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    + `<path d="M802 513Q803 495 821 495Q838 495 839 510Z" fill="${C.pine}"/><path d="M834 508L856 511Q852 517 836 514Z" fill="${C.pineDark}"/>`
    + `<g id="scene-chair"><rect x="866" y="532" width="7" height="62" rx="2" fill="${C.woodDark}"/><rect x="866" y="534" width="34" height="8" rx="2" fill="${C.wood}"/><rect x="866" y="552" width="34" height="6" rx="2" fill="${C.wood}"/>`
    + `<rect x="866" y="590" width="54" height="9" rx="2" fill="${C.wood}"/><rect x="868" y="598" width="6" height="46" fill="${C.woodDark}"/><rect x="912" y="598" width="6" height="46" fill="${C.woodDark}"/><rect x="870" y="624" width="46" height="4" fill="${C.woodDark}"/></g>`
    + circles(C.skin, [[878, 598, 6]])
    + '</g>';

  const front = circles(C.leaf, [[-120, 702, 12], [300, 702, 10], [660, 702, 12]]);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" preserveAspectRatio="xMaxYMax slice">`
    + defs + sky + skyline + farRow + lawn + streetTrees + house + bigTree + frontWalk + sidewalk + street + front + truck + patrick + '</svg>\n';
}

/** The same drawing, cropped for phones to Patrick, the truck and the load. */
export function heroScenePhoneSvg() {
  const { x, y, width, height } = PHONE_VIEW;
  return heroSceneSvg({ viewBox: `${x} ${y} ${width} ${height}` });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await writeFile(new URL('../assets/hero-scene.svg', import.meta.url), heroSceneSvg());
  await writeFile(new URL('../assets/hero-scene-phone.svg', import.meta.url), heroScenePhoneSvg());
  console.log(`Wrote assets/hero-scene.svg (${Buffer.byteLength(heroSceneSvg())} bytes) and assets/hero-scene-phone.svg`);
}
