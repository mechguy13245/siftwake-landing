# Siftwake

[Visit the landing page](https://siftwake.vercel.app/) · [Explore a sample](https://siftwake.vercel.app/#brief) · [Open the studio](https://siftwake-app.vercel.app/) · [Application source](https://github.com/mechguy13245/siftwake-app)

The site presents Siftwake and a fictional, interactive video editing study. It contains no private workspace data, account secrets, live analytics or calls to research providers. All six quoted examples come from the fictional fixtures in the app. Only the private studio requires an access key.

The `#pricing` section shows the planned USD monthly subscriptions: Starter $99, Business $499 and Enterprise $999. Keep these aligned with `components/Pricing.tsx` in the app repository. Checkout is unavailable; plan-specific allowances are not yet offered and hosted access remains invite only. The pricing link opens the app's public `/pricing` page without requiring a key.

## Development

Serve the contents of `public/` as a static site. The production deployment uses Vercel. It requires no build step or environment variables.

To run the browser and accessibility checks on Node 22, install the development dependencies and Playwright engines.

```sh
npm ci
npx playwright install chromium firefox webkit
npm test -- --browser=all
```

The tests intercept requests inside the browser and serve local assets with the production security headers. They run at six widths from 320 to 1440 pixels. Set `CAPTURE_BRAND=1` for home page screenshots in the test output directory.

## Identity

Read [the brand guide](BRAND.md). Keep the files in `public/brand/` identical in both repositories. The three self-hosted fonts and their licenses live in `public/fonts/`. Run `node scripts/social.mjs` to regenerate the share card, then copy `public/share.png` into the app's public directory.

## Public research pages

The [review analysis guide](https://siftwake.vercel.app/guides/competitor-app-review-analysis) and the homepage are the two canonical pages. Vercel serves extensionless HTML. Update the canonical and social URLs, structured data, robots sitemap reference and sitemap together if the domain changes. Only public URLs belong in the sitemap. The separate studio remains private.

All three findings, quotes and experiments are present in HTML. Their fragment links work without scripts. When updating the fictional brief, verify the split of reports, praise, neutral accounts, releases and events against the app fixtures and tests. Do not use real workspace material in public examples.
