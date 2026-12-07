# Portfolio foundation (S1)

Independent static Astro application. This slice is not deployed and does not read the Vault. The existing root landing page, Quartz config and deploy workflow remain untouched.

## Run locally
Tested with Node 24.22.3 and npm 11.19.1 (see .nvmrc and packageManager). Astro supports Node 22; validate the shared Node 22 runtime before integrating with Quartz in S3/S4. Install using the committed lockfile.

```sh
cd portfolio
npm ci
npm run dev
```

Normal builds show truthful empty states. For an explicitly synthetic design preview use `PUBLIC_PORTFOLIO_FIXTURES=true npm run dev` (Bash) or PowerShell:

```powershell
$env:PUBLIC_PORTFOLIO_FIXTURES = "true"
npm run dev
```

Clear the variable before building normal output. The synthetic cards are intentionally not linked to nonexistent detail pages. All pages are noindex during S1; remove only at approved launch. The Vault link currently targets the live github.io garden until integration. No private data, tokens or provider accounts required.

## Test
```sh
npm ci
npx playwright install chromium
npm run build
npm test
PUBLIC_PORTFOLIO_FIXTURES=true npm run build
PUBLIC_PORTFOLIO_FIXTURES=true npm test
npm run build
```

Optionally set CHROMIUM_PATH to a compatible local Chromium binary. Use the same fixture flag for build and tests. On Linux install browser system dependencies if required.

## Verification
- Clean npm ci and static build: passed (5 pages).
- Chromium Playwright: 5/5 normal build and 5/5 synthetic build. Verified navigation, dark default, light persistence across routes/reload, no page errors in navigation test, synthetic isolation, skip link, responsive overflow checks at 320/768/1440 for four routes.
- The environment's system Chromium was missing its executable and its Playwright CDN download was blocked; tests succeeded using a temporary npm-distributed Chromium executable, not a project dependency.
- Fonts are local Fontsource packages, pinned alongside Astro. No third-party font requests.
- Full accessibility audit, real editorial content, contact approval, content schema/export, RSS, sitemap, integrated Quartz build and hosting migration remain subsequent slices. No production deployment.

See ../docs/portfolio/ for approved baseline.
