# Portfolio — S1 foundation + S2 editorial engine

Independent static Astro application, not deployed. The existing landing page, Quartz and deploy workflow are untouched.

## Run
Node 22+; tested with Node 24.22.3 and npm 11.19.1.

```sh
cd portfolio
npm ci
npm run dev
npm run build
```

Default builds export no notes and clear previous staging. Synthetic previews explicitly use `PUBLIC_PORTFOLIO_FIXTURES=true npm run build` (or `npm run dev`). Fixtures are not real work and never enter RSS or sitemap. All pages retain noindex until launch.

## Selective export from Obsidian

Prepare a reviewed local source root outside the portfolio. Only Markdown under `editorial/articles/` and `editorial/projects/` is scanned. Opt in with both boolean `publish: true` and `publication: published`; drafts are skipped. Use the metadata contract in `src/lib/editorial-schema.mjs` and the synthetic Markdown examples in `../tests/fixtures/editorial/`.

```sh
PORTFOLIO_VAULT_SOURCE=/absolute/path/to/reviewed-source npm run build
```

PowerShell: set `$env:PORTFOLIO_VAULT_SOURCE` before running the build and remove it afterward. The explicit source and fixture modes cannot be combined. An export alone is available via `npm run export -- --source /absolute/path/to/reviewed-source`.

The exporter validates metadata, slugs, dates and relationships, rejects HTML/wikilinks, unknown internal links, symlinks and unapproved images, and only copies explicitly declared and used assets from `editorial/assets/`. Refer to these assets with relative Markdown paths (e.g. `../assets/diagram.png`), or use the `cover` field. Supported types: PNG, JPEG, WebP, PDF (PDF links only). Each output filename is content-addressed. Garden links are denied until S3 can validate routes against an actual public manifest. Output is rebuilt in ignored `generated/`; validation failure leaves no generated output. Errors intentionally avoid reproducing source content. This is a selection and structural-validation boundary, not a secret scanner: review all text, external links and binary metadata before approval.

## Verify

```sh
npm run test:export
npx playwright install chromium
npm run build
npm test
PUBLIC_PORTFOLIO_FIXTURES=true npm run build
PUBLIC_PORTFOLIO_FIXTURES=true npm test
npm run build
```

Optionally set CHROMIUM_PATH to a compatible local Chromium executable. Use the same fixture mode for build and browser tests. Mermaid is lazy-loaded, configured for strict rendering, sanitized and retains visible source fallback. No private Vault credentials or provider accounts are needed for tests.

S3/S4 remain responsible for real garden route verification, integrated build, hosting migration and production indexing. See the PR #2 technical specification.
