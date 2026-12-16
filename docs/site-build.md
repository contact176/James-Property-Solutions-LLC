# Site build, shared shell and release checks

Updated 2026-12-16 (Phase 4). Supersedes the route checklist in `seo-404-release-plan.md`
where they differ: `/assets/quote-form.js` is intentionally no longer published (404).

## How the site is built

- `index.html` is the hand-written homepage. The other pages are generated from
  `contentPages` in `scripts/content-pages.mjs`.
- `scripts/site-shell.mjs` is the single source for the top bar, header, phone menu,
  footer, sticky phone bar and shared `<head>` tags. The homepage carries a copy of the
  same blocks; `tests/site-shell.test.mjs` fails if that copy drifts. To change the
  header or footer, edit `site-shell.mjs`, then paste `siteHeader({ home: true })` /
  `siteFooter()` output into `index.html`.
- All styles are in `assets/site.css` and all scripts in `assets/site.js` (phone menu and
  `cta_click` events). Pages contain no inline CSS or JS, so the CSP can be strict.
- `scripts/build-site.mjs` copies or generates every public file into `dist/` from one
  list and writes the same list as the `.assetsignore` allowlist. A new public file must
  be added to that list or it will not be deployed.
- Generated files: the content pages, `404.html` (branded, `noindex`; served for any
  unknown URL with status 404 via `not_found_handling` in `wrangler.jsonc`),
  `_redirects` (the seven retired city URLs) and `_headers`.

## Images

`scripts/make-images.mjs` is a one-off generator; its outputs in `assets/` are committed.
Rerun it only when `jps-hero-truck.jpg` or the logo changes. It needs `sharp`, which is
not a dependency here; it loads `../node_modules/sharp` by default.

- Hero: WebP at 800, 1200 and 1448 px, quality 50, metadata stripped. Phones (≤980 px)
  always get the 800 px file (about 100 KB); desktops get 1200 or 1448 px.
- `favicon.svg`, `apple-touch-icon.png` (180 px), `logo-512.png` (schema logo) and
  `og-image.jpg` (1200×630 link preview).

## Security headers (`_headers`)

`nosniff`, `strict-origin-when-cross-origin` referrer policy, a restrictive
Permissions-Policy, `X-Frame-Options: DENY`, and HSTS at one day. The Content Security
Policy ships as **report-only**. After deploying, open the live pages with the browser
console open; if no CSP reports appear (watch for Cloudflare-injected scripts such as the
bot challenge or Web Analytics), rename the header to `Content-Security-Policy`. Raise
HSTS `max-age` once HTTPS on apex and `www` is confirmed stable. If the Cloudflare zone
already sends HSTS, keep only one source.

## Release checks

1. `node --test`
2. `node scripts/identity-consistency-guard.mjs --strict --local-only`
3. `npx --yes wrangler@4.156.0 deploy --dry-run`
4. `wrangler dev`, then check: `/` and the six content pages return 200; the seven city
   URLs return 301 to `/service-area#<city>`; `/robots.txt`, `/sitemap.xml` and the
   `/assets/` files return 200; `/assets/quote-form.js`, `/leads.html` and an unknown
   URL return 404 with the branded page; `_headers` values are present on responses.
5. Record the live Worker version as the rollback target before `wrangler deploy`, then
   repeat step 4 against apex and `www`.

Not done in this phase: the `www` → apex redirect (a Cloudflare rule; needs owner
approval) and a before/after Lighthouse run (run PageSpeed Insights on the live site).

## Deployed 2026-12-16

`wrangler deploy` from Git commit `6ee70a1` (branch `design-audit`, which contains the Phase 1,
3 and 4 commits) created version `ef30f774-2825-406e-addd-199c76652ee2`. Rollback target:
`68112422-3f73-43f7-94ee-55e12a6a4d43` (`wrangler rollback 68112422-3f73-43f7-94ee-55e12a6a4d43
--name james-property-solutions-llc`). Live checks on apex and `www` passed: six content pages and
`/` 200, seven city URLs 301, `/assets/quote-form.js`, `/leads.html` and an unknown URL 404 with the
branded page, headers present. Live HTML matched `dist/` except Cloudflare's injected bot-challenge
inline script. That script carries a per-request token, so a hash cannot allow it: do not switch
the CSP to enforcing until it is handled (for example a nonce-capable setup or turning off
Cloudflare JavaScript detections). The branches are not pushed; GitHub `main` is still `098e564`.

### 2026-12-16 price update
`wrangler deploy` of commit `89586b9` (full truckload $300) produced version
`99a08913-e7f9-4e84-bbb6-caa8b82899c1`; rollback target `ef30f774-2825-406e-addd-199c76652ee2`.
Apex and www routes, redirects, 404s and the new price were verified live.
