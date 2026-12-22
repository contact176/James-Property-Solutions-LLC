# James Property Solutions logo — design (2026-12-21)

## Intent
Patrick wants one professional, high-quality logo for James Property Solutions LLC that shows what the
business does (junk removal, furniture and appliance pickup, property and garage cleanouts, debris
hauling), used everywhere, and the hero photo's shirt lettering replaced by that logo. Result must look
like a professional designer and retoucher did it. The relettered shirt text looked fake (owner feedback).

## Goals
- One mark, direction **A "Roof & haul"**: a roof chevron over a pickup carrying a box and an armchair.
  Chosen by Claude at Patrick's request ("most wise and logical"): it is the only option that reads as
  junk removal to a stranger, and its simple solid shapes print believably on fabric.
- Replace every logo: homepage header and footer (the Haulroost bird), content-page header (old navy
  "JPS" tile), browser-tab icon, phone home-screen icon, and the search-engine logo (schema `logo`).
- Shirt in the hero photo: remove all lettering, then a one-colour lime screen-print of the mark on the
  upper back, following the fabric's folds, light and weave; phone image resized from the desktop one.

## Non-goals
- No colour, layout, text, price or photo changes beyond the logo and the shirt print.
- The link-preview image (og-image.jpg, a real photo of Patrick's truck) stays as it is.
- The live business name stays HTML text next to the mark (not baked into an image), so it stays
  readable, accessible and searchable.

## Anti-goals
- Lettering or fine detail on the shirt (that is what looked fake).
- A mark that turns to mush at browser-tab size.
- Anything implying a service or claim the owner has not confirmed.

## Approaches considered
- A Roof & haul (picked), B Clean sweep (house + check: calmer but says little about hauling),
  C JPS badge (shield + initials: official, but reads as initials when small). Concept sheet:
  scratchpad `logo/concepts.png`.

## Design
- Artwork: hand-built SVG on a 100-unit grid, geometric, rounded joins matching DM Sans; colours from
  the site: pine #103C30, lime #C1F554 (a darker lime #8FC21F where lime sits on white for contrast).
- Versions: full-colour mark (pine truck, lime roof); one-colour lime (shirt, dark backgrounds);
  small-size mark for 16–32 px (roof + truck, cargo dropped, thicker strokes); app tile (pine rounded
  square with the mark in lime/white) for favicon, touch icon, schema logo and the navy content pages,
  where a self-contained tile sits well on any background.
- Files: `assets/jps-mark.svg` (homepage header/footer), regenerate `favicon.svg`,
  `apple-touch-icon.png`, `logo-512.png` through `scripts/make-images.mjs` (the existing generator);
  content-page header shows the mark instead of the "JPS" text tile.
- Shirt: inpaint the old print from the original photo in Git (only the old letters, fabric grain
  restored), render the one-colour mark ~150 px wide on the upper back with ~3° tilt matching the back,
  ink shaded by the shirt's light and folds with weave showing through, soft ink edges.
- Tests updated for the new files; screenshots at phone/tablet/desktop; owner reviews before deploy.

## Left to the builder
Exact curves and proportions, small-size simplification, shirt print size within the stated range.
