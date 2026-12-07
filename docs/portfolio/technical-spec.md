# Technical specification — Astro + Quartz

Status: implementation baseline, 2026-12-07. Product/design decisions approved; architecture to implement and verify on a feature branch. This is not a claim of deployment or successful testing.

## Baseline and migration
Existing public repo is configuration-only; main workflow clones private the-vault with VAULT_REPO_PAT, builds Quartz v5 at commit 2a5e3ae57452fefea3ee6cb0a49b558855cfb181 into dist-public/vault, copies root index.html, and deploys Pages. Triggers: main push, manual, six-hour schedule. Preserve the current Quartz pin, note-properties parser and explicit-publish=true/remove-draft=false guard. Current YAML actually enables canvas-page and bases-page and permits .base/.canvas; docs say otherwise. This is a real configuration discrepancy, not proof of current leakage. Do not expand exposure or silently remove dashboard functionality. See security gate below. Historical root spec.md remains historical; update README and CLAUDE.md when implementation changes behavior.

## ADR-001: separate static renderers, one artifact
Astro (static output, TypeScript, content collections, plain CSS and minimal client JS) owns root, Writing, Projects, About. Quartz owns /vault/. One site repo, one private content repo, one trusted deployment workflow, no SSR or server. Reject forcing editorial layouts into Quartz (coupling), separate hosting (complexity), and client-only Markdown rendering (SEO/accessibility). Trade-off: two build systems and explicit artifact composition. Keep Node 22 if compatible with chosen Astro release; verify engine constraints and pin exact tested Node/npm and dependency versions using package-lock.json. Do not invent versions before installation. Pin Quartz and its theme/plugin dependencies where supported. Do not change the Quartz version during migration.

## Proposed tree
    docs/portfolio/ (these specifications)
    portfolio/
      package.json, package-lock.json, astro.config.mjs, tsconfig.json
      src/content.config.ts
      src/components/, layouts/, styles/
      src/pages/index.astro, about/index.astro, 404.astro
      src/pages/writing/index.astro, writing/[slug].astro
      src/pages/projects/index.astro, projects/[slug].astro
      src/pages/rss.xml.ts
      generated/ (ignored; public-only input)
      public/ (reviewed static site assets only)
    scripts/export-content.mjs
    scripts/verify-artifact.mjs
    tests/fixtures/ (synthetic only)
    quartz.config.yaml
    .github/workflows/deploy.yml
    .github/workflows/validate.yml
    .gitignore

Build against generated public inputs via Astro build-time collections and getStaticPaths; output static directory routes with trailing slash. Build Astro into separate stage, Quartz into separate stage; assemble dist-public/ from Astro then copy Quartz stage into dist-public/vault/. Reject collisions, require both index files, never overwrite one renderer's routes. Keep root index.html until tested migration; remove only when replacement is ready. No private source in public repo, output, caches, logs or artifacts.

## Content source and schema
Vault: editorial/articles/, editorial/projects/, editorial/assets/ (create only during implementation); templates/editorial/ stays private. Read only these editorial directories for Astro. Parse YAML safely and strictly (boolean true required; reject duplicate keys, malformed metadata, unexpected sensitive fields). Approved entries require publish: true AND publication status: published, valid schema, no draft flag. Missing approval is excluded; malformed opted-in entries fail build. Separate project lifecycle from publication state.

Common required fields on public entries: title, slug (unique within collection, lowercase ASCII kebab-case), description, language (en|pt), type (article|project), publish (boolean true), publication (published), topics (approved taxonomy), featured (boolean, default false). Article: format (approved enum), publishedAt (ISO date), optional updatedAt >= publishedAt, tags, projectSlugs, relatedArticleSlugs, cover. Project: category, status (lifecycle enum), technologies, optional repository/demo HTTPS URLs, relatedArticleSlugs, cover. Arrays default empty; references must resolve to exported public entries. Dates must not be future at build time. Project and article slugs may match across collections; no accidental path collision. Stable slugs; explicit redirects for future changes.

Example draft (never public):
    ---
    title: "Engineering decision example"
    slug: engineering-decision-example
    description: "A sample metadata contract."
    language: en
    type: article
    format: engineering-decision
    topics: [software-architecture]
    publish: false
    publication: draft
    featured: false
    ---

Use explicit per-entry asset list (relative paths under editorial/assets); only copy referenced, declared, reviewed images or PDFs; reject symlinks, path traversal, hidden files, executable/HTML/SVG unless separately reviewed and sanitized, oversized files and private note references. Markdown links to public garden paths must resolve to approved public notes; no unresolved wikilinks or transclusions can expose private titles. Prefer standard Markdown. Support fenced code (Shiki), GFM tables, headings, captions, Mermaid diagrams (render safely with strict security; no arbitrary scripts/HTML). Raw HTML/MDX execution from notes disabled. Review diagrams for confidentiality. Validate links and accessibility; compute reading time at build time. No article is emitted twice in Quartz: exclude editorial and its assets from garden input.

## Security: default deny, two public exports
Clone private source into temporary isolated staging, not directly into either renderer. Export Astro inputs and Quartz inputs separately. For Quartz retain explicit-publish as defense in depth and allow only notes with boolean publish:true and reviewed public asset references. Prevent publishing private links, transclusions and metadata. Existing .base/.canvas dashboard exception requires explicit owner review of allowed filenames, generated rows and references; disable automatic inclusion of all others. If the existing dashboard cannot be safely reproduced, stop migration before deployment and require a reviewed safe alternative; never silently drop approved existing functionality. Audit current public output before claiming privacy. Use synthetic leakage canaries, inspect HTML, search/graph indexes, RSS, sitemaps and assets. No copying arbitrary non-Markdown files. Fail closed on validation errors.
PAT: fine-grained Contents:Read for vault only, secret only in trusted build; no token embedded in clone URL logs, remove credentials and git metadata. Use checkout with persist-credentials:false or equivalent. PR validation uses synthetic fixtures and no private secrets; no pull_request_target execution. Separate build job read-only permissions from deploy job pages:write/id-token:write. Only trusted main/schedule/manual deploy after validation. Keep previous live site until successful deploy; do not upload full source or caches. Treat public content as permanent disclosure even after removal.

## CI sequence
1. Checkout trusted site commit, setup verified pinned runtime.
2. npm ci and install verified Quartz dependencies/plugins; fetch pinned Quartz.
3. Read-only checkout private vault once, record commit SHA without content logs.
4. Export both allowlisted subsets into clean staging and validate schemas/references.
5. Build Astro and Quartz independently; keep guard and Quartz plugin bootstrap.
6. Compose artifact; run tests and leakage checks; validate links, canonical URLs and expected routes.
7. Upload only dist-public; deploy via existing configure-pages/upload-pages-artifact/deploy-pages workflow (verify supported action versions).
8. Smoke-test deployed endpoints. Keep six-hour schedule/manual trigger; event-driven rebuild later.
Local Windows/PowerShell and CI Linux: provide npm scripts and documented local source path; default local preview uses synthetic fixtures; no PAT needed for fixtures. Never commit generated exports.

## Domain and migration
Canonical target https://jandersoncampelo.dev; Astro site config and Quartz baseUrl (jandersoncampelo.dev/vault) must agree. Until cutover use current github.io hostname consistently; no pointing canonical to unverified domain. GitHub Pages remains Actions source. Verify domain ownership with GitHub TXT, inspect existing Cloudflare records before changes, configure Pages custom apex domain then GitHub-documented apex records and optional www CNAME to user github.io host; use DNS-only initially, wait for certificate, enforce HTTPS. Do not overwrite unrelated DNS/email records. No DNS writes in implementation PR; owner coordinates cutover separately. Verify old github.io URLs redirect with path preserved; compare existing public vault URL inventory and maintain routes/aliases. If not, implement tested redirect plan where possible; do not promise unsupported server redirects. Rollback: restore prior known-good workflow/site artifact and canonical/DNS settings as needed, without reintroducing private content.

## Discovery and quality
Canonical per page, unique title/description, Open Graph/twitter card with approved absolute image or default branded image, language and dates, semantic HTML, RSS only exported articles, sitemap only exported routes, robots.txt references both sitemaps; noindex is not privacy. Add favicon JC. Validate mobile at 320/768/1440, keyboard navigation and contrast, no broken local links, build reproducibility, no browser console errors. Prefer no JS except theme/menu/filter/diagram functionality. No third-party analytics in MVP.

## Implementation slices and gates
- S1: feature branch scaffold, static home/navigation/theme, fixture-based build, design tokens, responsive checks. Existing deploy unchanged.
- S2: validated content exporter, schemas, fixtures, Writing/Projects/detail/About/404, RSS/sitemap, code and diagrams.
- S3: Quartz selective staging, audit dashboard, preserve public routes and theme, unified build in non-deploy CI.
- S4: trusted deploy changes, docs and rollback runbook; owner reviews preview and approves merge.
- S5: separately configure domain/DNS & HTTPS, verify canonical/old links, publish first approved article.
Each slice includes automated tests plus brief verification notes. No production deployment until privacy checks pass and owner approves merge. No mock articles or placeholder claims published.

## Acceptance tests
- Approved article/project generates exactly one route; unapproved, draft, missing or false publish flags do not.
- Malformed approved entries, duplicate slugs, invalid dates/references, symlinks, undeclared assets and private wikilinks fail closed.
- Private canary text, filenames and metadata absent from all staged public output, graph/search, RSS and sitemaps.
- Existing approved Quartz pages and assets, including reviewed dashboard behavior, remain available; editorial paths absent in Quartz.
- Root and vault indexes coexist; no staging collisions; sitemap/RSS/canonical use correct active hostname.
- Reading, navigation, dark default/light persistence and mobile behavior pass; diagrams and code remain readable.
- No secrets in logs/artifacts; PR builds need no PAT; deploy only trusted validated main.
- After separately authorized cutover, HTTPS and old URL behavior verified.
- Owner-approved real content and contact links before promotion.

## References
- https://docs.astro.build/en/guides/content-collections/
- https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https
- Existing repository deploy.yml, quartz.config.yaml, README.md and CLAUDE.md (reviewed baseline).
