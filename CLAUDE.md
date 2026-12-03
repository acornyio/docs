# CLAUDE.md

This file adds Help Center specifics on top of the repository-wide `AGENTS.md` / `CLAUDE.md` at the monorepo root. Workflow rules (worktrees, branches, PRs, review, checkpoints) come from the root `AGENTS.md`; nothing here overrides them.

## What this is

Source for the Acorny Help Center public docs site at <https://docs.acorny.io/>. Astro 6 + Starlight static site, deployed on Vercel. Package name `@readwise/help-docs` (private, ESM). It was the standalone repo `acornyio/docs` until 2026-12-01 and was merged into the monorepo with its full history.

When to update it: any user-facing behavior change ships its help page update in the same PR, English page and its `zh/` counterpart together (root `AGENTS.md` §9.5).

## Commands

Run from the monorepo root (one shared `pnpm-lock.yaml`; there is no lockfile in this package):

```bash
pnpm install                                   # install deps for the whole workspace
pnpm --filter @readwise/help-docs dev          # astro dev (local docs server with HMR)
pnpm --filter @readwise/help-docs build        # astro build + scripts/inject-structured-data.mjs (post-build JSON-LD injection)
pnpm --filter @readwise/help-docs preview      # astro preview against ./dist
pnpm --filter @readwise/help-docs lint         # astro check (type-checks Starlight virtual modules via src/starlight.d.ts)
pnpm --filter @readwise/help-docs test         # build, then node --test the scripts/*.test.mjs files
```

There is no `--watch` test mode — `pnpm test` is the only test entry point and it always rebuilds first. Tests read files from `./dist/`, so any build failure will surface as a test failure. To run a single test file directly (skip the rebuild) use `node --test ./scripts/<file>.test.mjs` — the unit-test files `scripts/inject-structured-data.test.mjs` and `scripts/git-history.test.mjs` do not need a fresh build.

### "Last updated" dates and shallow clones

`lastUpdated` comes from `git log` at build time. In a shallow clone the boundary commit looks like a root commit, so every page it contains appears "added" there and gets a wrong, too-recent date. `astro.config.mjs` therefore calls `scripts/git-history.mjs` → `hasReliableGitDates()` and turns git-based dates off (with a build-log warning) when this directory's history is truncated. Vercel clones with `--depth=10` (per Vercel's build docs), so production builds show no git-based dates unless the clone is deep. CI's build job checks out with `fetch-depth: 0` because `docs-site.test.mjs` asserts `Last updated:` on the homepage. A `lastUpdated:` date in frontmatter always wins and does not depend on git.

## Architecture

### Content pipeline

1. Markdown in `src/content/docs/<section>/<page>.md` is loaded by Starlight via `docsLoader()` (see `src/content.config.ts`) and rendered to static HTML at the matching `/<section>/<page>/index.html` route. The site URL is hard-coded with `trailingSlash: 'always'` in `astro.config.mjs` — every internal link must end with `/`.
2. `astro build` emits the static site into `./dist/` along with Starlight's `robots.txt`, `sitemap-index.xml`, `llms.txt`, and `404.html`.
3. `scripts/inject-structured-data.mjs` (chained after `astro build`) walks `src/content/docs/**/*.md`, parses frontmatter `title` / `description`, builds a JSON-LD `@graph` (Organization + WebSite + WebPage, plus BreadcrumbList for non-root pages and HowTo for procedural pages), and inserts a `<script type="application/ld+json">` tag immediately before `</head>` in each matching `dist/.../index.html`.

### Custom Starlight overrides

Configured via `astro.config.mjs → integrations.starlight({ components: { ... } })`:

- `src/components/Head.astro` — wraps Starlight's default `Head` and appends `@vercel/analytics`.
- `src/components/Header.astro` — wraps the Starlight header (SiteTitle / Search / SocialIcons / ThemeSelect / LanguageSelect) with a custom layout grid and a "Back to Acorny" link to <https://acorny.io>. Uses `virtual:starlight/*` imports — these are declared in `src/starlight.d.ts` so `astro check` can resolve them.
- `src/components/MobileMenuFooter.astro` — mobile menu footer variant of the header.

`social: []` is intentionally empty — SocialIcons renders nothing in this build, but the slot is still wired up so the header grid reserves space for it.

### Sidebar & structured-data parity

The sidebar in `astro.config.mjs` and the `sectionBreadcrumbs` map in `scripts/inject-structured-data.mjs` are the two hand-maintained registries that must stay in sync with the markdown on disk:

- Every `.md` file under `src/content/docs/` (except `404.md` and `index.md`) should appear in the sidebar.
- Every section directory should have a matching entry in `sectionBreadcrumbs` so nested pages emit a `BreadcrumbList`. The current build has no section-index pages, so each section's breadcrumb points to its first real page.

When adding a new page: add the file, add a sidebar entry, and (if it introduces a new section) add a breadcrumb entry. Tests in `scripts/docs-site.test.mjs` enumerate the required pages and will fail if the sidebar, sitemap, or dist output drifts.

### Test layout

- `scripts/inject-structured-data.test.mjs` — pure unit tests for the injector's helpers (`insertBeforeClosingHead`, `injectStructuredData`) using `node:test` and `tmpdir()` for isolated fixtures.
- `scripts/docs-site.test.mjs` — end-to-end tests that read from `./dist/` after a build and assert on robots, llms.txt, sitemap, JSON-LD presence, required pages, and provider-guide specifics (Cubox exporter URL, Moon+ Reader API path, Readest custom URL, etc.). Add new assertions here when adding pages that need SEO coverage guarantees.

### Vercel and the public mirror

Vercel does not build from the monorepo: a Hobby team cannot deploy from a private repository in a GitHub organization (https://vercel.com/docs/deployments/git#using-hobby-teams). `.github/workflows/help-docs-mirror.yml` runs `scripts/help-docs-mirror-sync.sh` on every `main` push that touches this package. It tests the site, exports this directory at that commit with `git archive`, derives a standalone `pnpm-lock.yaml` from the shared lockfile (failing if any direct dependency version drifts), and fast-forward pushes to the public `acornyio/docs`. Vercel deploys from there. Never commit to `acornyio/docs` directly. Setup and recovery: `docs/guides/HELP_DOCS_SITE.md`.

`vercel.json` adds `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` (camera/microphone/geolocation disabled). Build command and output directory match the README defaults; no framework preset is overridden.