# Missing service and city URLs

Prepared and deployed November 21, 2026. This change has not been committed or pushed to GitHub.

## Deployment receipt

Patrick explicitly authorized publishing the site. `wrangler deploy` ran from this checkout and published Worker version `68112422-3f73-43f7-94ee-55e12a6a4d43` at `2026-11-21T15:54:05Z`. Wrangler reported eight new or modified static assets uploaded; Cloudflare's deployment list subsequently showed this version receiving 100% of traffic. Previous active version `6a28d497-1eef-433f-9b2d-b007a1d6fa64` is the rollback target.

Post-deployment HTTP checks passed on both apex and `www`: five content URLs returned 200 with their canonical URLs, seven city URLs returned 301 to matching `/service-area` anchors, and an unrelated missing URL returned 404. The homepage exposed the new links, the sitemap contained six indexable URLs, and the live quote script matched the tested source. No customer quote submission or Search Console recrawl was tested. The current GitHub `main` remains at the baseline commit; do not assume `wrangler deploy` synchronized source control.

## Source and behavior

This candidate starts from GitHub `main` commit `098e5649ef36517e2162782b05be210b7a4c32ed`. The original `index.html` and `assets/quote-form.js` were compared byte for byte with the active public Cloudflare assets after excluding a transient Cloudflare-injected challenge script. The active `james-property-solutions-llc` Worker version observed before this change was `6a28d497-1eef-433f-9b2d-b007a1d6fa64` (deployed November 3, 2026). Recheck both before release because production may change.

The reported service URLs (`/furniture-removal`, `/appliance-pickup`, `/mattress-removal`, `/pricing-faq`) now build as indexable pages. `/service-area` lists the confirmed central Indiana communities. Seven old city URLs use 301 redirects to matching anchors on that consolidated page. The sitemap lists only the homepage and the five content pages. The public quote script and Worker configuration are unchanged.

## Release checks

Before any push or deploy:

1. Confirm the active Cloudflare Worker version and GitHub `main` HEAD still match the baseline above, or rebase this change and repeat validation.
2. Run `node --test --test-concurrency=1`, `node scripts/build-site.mjs`, `npx --yes wrangler@4.156.0 deploy --dry-run`, and `node scripts/identity-consistency-guard.mjs --strict --local-only`. A push will also run these in GitHub Actions. The Wrangler config runs `node scripts/build-site.mjs` automatically during CLI `wrangler deploy`, so a manual deploy includes the current edited pages rather than stale `dist` files.
3. Run Wrangler locally and check the five content paths return 200; the seven city paths return 301 to `/service-area#<city>`; an unrelated path returns 404; the sitemap and quote script return 200. Inspect the sitemap and canonical URLs.
4. Confirm the site's quote form and its API dependency still work in the intended production flow. This SEO change does not modify either, but a public release must not replace them with an older asset.
5. Confirm whether Workers Builds Git integration is connected before pushing. If it is, a push may publish automatically. A plain `wrangler deploy` publishes the local Worker bundle to Cloudflare; it does not create a Git commit or push to GitHub. Cloudflare Workers Builds has its own build-command setting and does not honor Wrangler custom-build configuration, so configure its build command explicitly if Git integration is used.

## Publish and rollback

Publish only after the release checks and owner approval. Use the reviewed Git revision as the source of truth, and record its SHA with the Cloudflare deployment version. After deployment, verify all 11 reported URLs, `/`, `/sitemap.xml`, `/robots.txt`, `/assets/quote-form.js`, and an unrelated 404 on both apex and `www`. Inspect affected URLs in Google Search Console and request validation after the live responses are correct; Google may continue displaying old crawl results until recrawl.

If the homepage, quote flow, or routing regresses, run `wrangler rollback 6a28d497-1eef-433f-9b2d-b007a1d6fa64 --name james-property-solutions-llc` from a configured Wrangler environment, then verify the homepage, quote script, sitemap, and affected routes. This restores the pre-SEO version, so the 11 reported URLs would return 404 again until a corrected release is deployed.

## Security and residual risk

These routes are static HTML and redirect rules. They add no authentication, database access, input handling, third-party scripts, secrets, or new runtime bindings. The HTML generator escapes content. The CI change grants `issues: write` only to the scheduled/live identity alert job. The main risks are a stale baseline, an unverified automatic deployment on Git push, and inaccurate business copy. Patrick confirmed the named cities and broader central Indiana service area; timing and final prices remain subject to confirmation.
