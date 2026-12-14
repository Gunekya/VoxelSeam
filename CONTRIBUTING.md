# Contributing to VoxelSeam

Use Node.js 24 or newer. The editor runs without a framework. Edit the sources under `dist/`, where GitHub Pages serves the app. Edit `site.mjs` for descriptions, guides and structured data. Change the version in `package.json` before a release.

```sh
npm ci
npm run build
npm run lint
npm test
npx playwright install chromium firefox webkit
npm run browser
BROWSER=firefox npm run browser
BROWSER=webkit npm run browser
```

The example uses a POSIX shell. Set `BROWSER_PATH` to an existing compatible executable to override Playwright's browser path. The browser suite uses a temporary browser profile and a local HTTP server. It also opens the portable HTML. Browser emulation does not cover real stylus pressure or installation on a physical phone.

Keep labels available in English and Russian. Never use real private references in screenshots or fixtures. Test both Slim and Classic on changes to UVs or export. For project format changes, preserve a reader for old versions. Check import as a copy and failure with storage unavailable.

Include the generated files in commits. Running the build a second time should leave the tree unchanged. After deploying, verify the Pages URL in a fresh browser, wait for the service worker to take control and reload offline. Package the tagged tree with a top-level VoxelSeam directory and publish SHA256SUMS alongside the ZIP.

The optional GitHub Actions configuration is in `tests/check.yml.example`. A maintainer with workflow write access can install it as `.github/workflows/check.yml`. The Pages deployment runs separately.
