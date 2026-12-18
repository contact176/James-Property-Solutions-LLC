# Site build, shared shell and release checks

Updated 2026-12-16 (Phase 4). Supersedes the route checklist in `seo-404-release-plan.md`
where they differ: `/assets/quote-form.js` is intentionally no longer published (404).

## How the site is built

- `index.html` is the hand-written homepage. The other pages are generated from
  `contentPages` in `scripts/content-pages.mjs`.
- The homepage uses the Haulroost header, footer and hero from the original site. Edit its markup in `index.html`, its styles in `assets/haulroost.css`, and its navigation and service selection in `assets/haulroost.js`.
- The secondary pages use the business navigation, footer and metadata from `scripts/site-shell.mjs` and styles from `assets/site.css`. Shared contact analytics use `assets/site.js`.
- The homepage photo form uses `assets/instant-quote.js` and the existing same-origin `/api/quote` endpoint. Website photo quotes appear in the JPS admin. Team login goes through `/desk` to the original Haulroost owner workspace, which retains its own sign-in and job records.
- `scripts/build-site.mjs` copies or generates every public file into `dist/` from one
  list and writes the same list as the `.assetsignore` allowlist. A new public file must
  be added to that list or it will not be deployed.
- Generated files: the content pages, `404.html` (branded, `noindex`; served for any
  unknown URL with status 404 via `not_found_handling` in `wrangler.jsonc`),
  `_redirects` (the seven retired city URLs and the team desk handoff) and `_headers`.

## Images

`scripts/make-images.mjs` is a one-off generator; its outputs in `assets/` are committed.
Rerun it only when `jps-hero-truck.jpg` or the logo changes. It needs `sharp`, which is
not a dependency here; it loads `../node_modules/sharp` by default.

- The Haulroost hero uses the original PNG and a 1000-pixel JPEG of the same image at viewport widths through 640 pixels. The matching image is preloaded.
- Legacy JPS hero assets: WebP at 800, 1200 and 1448 px, quality 50, metadata stripped. Phones (≤980 px)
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

1. `node --test --test-concurrency=1` (one file at a time; several test files rebuild `dist/` and race in parallel)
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
