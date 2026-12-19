# Siftwake

[Visit the landing page](https://siftwake.vercel.app/) · [Explore a sample](https://siftwake.vercel.app/#brief) · [Open the studio](https://siftwake-app.vercel.app/) · [Application source](https://github.com/mechguy13245/siftwake-app)

The site presents Siftwake and a fictional, interactive video editing study. It contains no private workspace data, account secrets, live analytics or calls to research providers. All six quoted examples come from the fictional fixtures in the app. Only the private studio requires an access key.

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
