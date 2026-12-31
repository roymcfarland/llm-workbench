# Changelog

All notable changes to LLM Workbench are documented here. The format is
based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the
project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Package releases from 0.3.0 onward are recorded by Changesets in each package's
own `CHANGELOG.md`; this file records repo-level changes since 0.2.0.

## [Unreleased]

### Added

- `apps/web/DEPLOY.md` gains a "Domain, DNS and uptime" section recording the hosted site's Better Stack health check, the apex CAA records (`letsencrypt.org` and `pki.goog` only, and what to do before adding another certificate authority), the email DNS records, and why `clerk.llmworkbench.io` shows as "Page indexed without content" in Search Console. Docs only. (#323)

- IndexNow ownership key file `apps/web/public/6388e83be90fc55430fc7d2d1641b94e.txt`, served at the site root, so new or changed URLs can be submitted to Bing and the other IndexNow engines (Google does not take part). The key is public by design. (#319)

- An independent `stale-pr-alert` job in `audit-autofix.yml` fails the run when the open autofix PR is older than 48 hours; unevaluable checks (gh failure, invalid JSON or PR dates) fail loudly instead of passing. (#287)

- Tenant-boundary unit tests cover `requireTenant`, signed-out 401s with no store or model access on `api/runs`, `api/runs/[runId]`, and `api/llm`, the server action rejecting before validation, and runs-store queries filtering by `tenant_id`; the `/runs` page inline query remains untested. (#212)

- **`Audit gate autofix` workflow (`.github/workflows/audit-autofix.yml`).**
  Closes the process gap that froze `main` for 21 days (2026-08-03 → 08-24, see
  #181). `audit:check` fails the whole matrix on any high/critical advisory, so
  the first one to land blocks *every* open PR — and because Dependabot only
  opens per-package PRs that each need the same green gate, the fixes get stuck
  behind the problem they fix. Three blog posts and eleven Dependabot PRs were
  frozen behind six advisories that one lockfile refresh cleared. The workflow
  runs daily: if the gate is green it stops in ~90s, and if it is red it runs
  `npm audit fix`, verifies the result from a clean `npm ci` against both
  `audit:check` and the full `npm run ci` pipeline, and only then opens a PR —
  never an unverified one, which would just be another red PR in the queue. It
  reuses a single long-lived branch so a persistently red gate updates one PR
  instead of opening one per day, and it does **not** auto-merge: a verified
  green PR is enough to break the deadlock, while merging a dependency change
  stays a human decision. A genuine advisory result that `npm audit fix` cannot
  clear fails loudly for human triage rather than opening a no-op PR; a known
  registry-infrastructure failure is retried and reported as unevaluated.

- **CodeQL static analysis (`.github/workflows/codeql.yml`).** Closes the one gap
  the existing security gates leave: `audit:check` covers dependency advisories
  and `gitleaks` covers committed secrets, but nothing analyzed first-party code
  for injection, path traversal, or unsafe data flow. Scans two languages —
  `javascript-typescript` across the workspaces, and `actions` for the workflow
  files themselves. The latter is deliberate: the 2026-07-06 blog-autopublish
  failure was a GitHub Actions expression-injection bug (a generated title
  containing `$149.25` expanded into the publish step's shell), which is
  precisely what the `actions` queries flag. Runs on PRs, pushes to `main`, and
  weekly so new queries reach existing code. Uses the default security-focused
  suite rather than `security-and-quality`, and is deliberately not a required
  check yet — both choices follow the same anti-noise principle recorded in
  `audit-ci.jsonc`: establish a clean baseline first, then tighten.
- Documented the production Clerk setup for GitHub and Vercel social sign-in and
  email verification-code login in `apps/web/DEPLOY.md` (no code or env changes —
  the prebuilt Clerk components render whatever is enabled in the dashboard).
- Page-specific OG/Twitter cards for `/faq` and `/docs/protocol` reuse the
  branded index markup, so those pages no longer fall back to the root card.


- **Footer GitHub and npm icon links.** Added compact external icon links for
  the source repository and npm organization under the footer protocol/license
  line.
- **Maintainer demo-run seeding script.** Added
  `apps/web/scripts/seed-demo-runs.mts`, a dev/ops script that builds genuine
  demo run bundles with `WorkbenchRuntime` from the public landing scenarios and
  can seed them into Supabase to populate the public run counter. It is
  maintainer-run only (not wired into the app or CI), dry-run by default,
  idempotent via stable `seed-demo-*` ids and upsert-on-id, and reversible with
  `--clean`.
- **Brand favicon, iOS app icon, and web app manifest.** Added
  `apps/web/app/icon.svg`, `apps/web/app/apple-icon.tsx` (generated via
  `next/og`), and `apps/web/app/manifest.ts` (linked from layout metadata),
  matching the existing OG gradient-orb brand mark. Added `/apple-icon` to the
  `proxy.ts` public-route matcher so the iOS icon is reachable
  unauthenticated. No existing OG/Twitter image route changed.
- **Weekly source-grounded blog auto-publisher.** A scheduled GitHub Actions
  workflow (`.github/workflows/blog-autopublish.yml`) that fetches curated
  AI-news RSS sources, grounds a cited post via the Vercel AI Gateway
  (`anthropic/claude-opus-4-8` by default), validates it against the blog
  front-matter schema + `npm test`/`build:web`, and auto-publishes via an
  auto-merged PR — skipping the week if sources are sparse or the post fails
  validation. Dormant by default (`BLOG_AUTOPUBLISH_ENABLED`); manual dispatch
  supports a safe dry-run. Generator + pure-helper tests live under `scripts/`.
- **Launch announcement blog post.** `apps/web/content/blog/llm-workbench-is-now-open-source.md`
  — announces the MIT/open-source release on npm, what shipped, and the
  engineering it took to make the packages genuinely installable. Dated
  2026-06-16; publishes with the go-live.
- **Publish automation + secret scanning.** Added [changesets](https://github.com/changesets/changesets)
  for coordinated versioning/publishing of the five `@llm-workbench/*` packages
  (`.changeset/config.json`, `access: public`) and a `Release` GitHub Actions
  workflow that opens a "Version Packages" PR and publishes to npm with build
  `--provenance`. The release job is **dormant by default** — gated on a
  `RELEASE_ENABLED` repo variable + an `NPM_TOKEN` secret, both set at go-live.
  Also added a `gitleaks` secret-scan CI gate with a `.gitleaks.toml` allowlist
  for the known-benign CI/e2e test placeholders.
- **Per-package READMEs.** Added README files for `@llm-workbench/runtime`, `ui`,
  `adapters-react`, and `ai-sdk` (npm package pages), each with install, an API
  surface table, and a link to the root README. OSS-ified the existing
  `@llm-workbench/mcp` README (was proprietary-framed and linked the wrong repo
  URL). npm includes each `README.md` in the published tarball.
- **Community / contributor docs.** Adopted the Contributor Covenant 2.1 as the
  project Code of Conduct (the canonical Contributor Covenant 2.1 text as
  `CODE_OF_CONDUCT.md`) and added
  GitHub issue + pull-request templates
  (`.github/ISSUE_TEMPLATE/{bug_report,feature_request}.md`, `config.yml`,
  `.github/PULL_REQUEST_TEMPLATE.md`). Landed the open-source
  `CONTRIBUTING.md` rewrite (from the proprietary "contributions not accepted"
  stance to a contribution guide with dev setup, conventions, and a PR checklist
  incl. `npm run smoke:esm`). Removed the proprietary "paid licensees /
  COMMERCIAL.md" remnant from `SECURITY.md`.
- **Four new blog posts.** Added `Anatomy of a run bundle`, `Why our demo runs
  the One Ring and a DeLorean`, `Hunting unsafe-eval`, and a `Shipping log`
  recap under `apps/web/content/blog`, dated across the prior cadence
  (2026-05-12 → 2026-06-13). Markdown-only; content is validated by the existing
  blog front-matter schema and index tests, and the recap links internally to
  `/blog/hunting-unsafe-eval`.
- **Mobile navigation and FAQ page.** Added a keyboard-accessible mobile
  hamburger menu that exposes Blog, Demo, Protocol, FAQ, and signed-in app
  links on phones, plus a `/faq` page with visible Q&A and FAQPage JSON-LD
  generated from one shared FAQ array.
- **Ajv precompiled validator machinery.** Added build-time standalone Ajv
  validator generation for runtime and landing-demo schemas, plus freshness
  tests and typed generated output for future client wiring. CSP and runtime
  client behavior are unchanged in this slice.
- **Landing hero drifting craft.** The hero background now occasionally launches
  a tiny, low-opacity sci-fi silhouette across the starfield as a separate
  pointer-ignored, reduced-motion-safe overlay behind the content.
- **Beloved-story public demo runs.** `/runs/demo` now rotates through five
  seeded agent traces — Fellowship Logistics Agent, Owl Post Admissions Agent,
  DeLorean Flight Computer, Ultimate Question Solver, and Golden Ticket
  Auditor — with `?s=<id>` pinning for shareable verification links. Scenario
  content and permissive artifact schemas live under `apps/web`; the runtime
  package and job-search reference workflow are unchanged.


- **Reviewer-facing docs.** Added example READMEs for `job-search-demo` and
  `run-repo-server`, plus a live-demo callout, reviewer start-here path, and
  builder/verifier process explainer in the root README.
- **Runtime controller unit coverage (part 2).** Added dedicated unit suites
  for `ArtifactController`, `RuleController`, and `TraceController`,
  completing controller-decomposition coverage with per-method mutation,
  error-code, idempotency, routing, and trace-event assertions.
- **Runtime controller unit coverage (part 1).** Added dedicated unit suites
  for `RunLifecycleController`, `GateController`, and `StepController`,
  pinning controller-local error codes, state mutations, and trace-event
  shapes so future decomposition refactors are safer.
- **`PROJECT.md`** — authoritative source of truth for purpose, scope,
  non-goals, and the rules that automated reviewers enforce on every PR.
- **`@llm-workbench/mcp`** — transport-agnostic Model Context Protocol
  package that exposes the LLM Workbench runtime over MCP. Wire any
  `RunRepository` to `createWorkbenchMcpServer({ runRepository, listRunIds?, name?, version? })`
  to get a configured server with tools (`list_runs`, `get_run`,
  `verify_run_integrity`, `validate_run_bundle`) and `runs://{runId}`
  resources. `createWorkbenchMcpHttpHandler({ server })` returns a
  Web-standard `(req: Request) => Promise<Response>` adapter for Next.js
  Route Handlers, Hono, edge functions, etc.

### Changed

- The moving 2D background now sits behind every page for every visitor, and replaces the 3D stars and rings on the home page. It is one canvas in the root layout, veiled so muted text keeps at least 4.5:1 contrast, hidden in print, and still under reduced motion. It now also repaints on a theme switch under reduced motion. The home page no longer loads three.js; the 3D scene and its packages stay in the repository, unused. (#352)

- **Updated development-only `audit-ci` from 7.1.0 to 8.1.0.** This major
  tooling update leaves the audit gate's high/critical threshold and allowlist
  unchanged. (#344)

- Replace the home hero’s live diagram with a server-rendered workflow example and show its headline and intro immediately, reducing script transfer while preserving the 3D stars and rings. (#341)

- Split `/docs/api` into a symbol index and eight section pages, retaining existing symbol anchors and keeping generated reference pages below crawler size limits. (#340)

- Replaced deprecated `@react-email/components` with local run-completion email
  primitives and retained its MIT notice. Run-completion emails are rendered
  in-app with the web renderer and sent to Resend as HTML, preserving the
  original payload without relying on Resend's optional renderer. The umbrella
  dependency and its renderer override are removed without changing retained
  package versions. (#325)

- Blog topic pages (`/blog/tags/[tag]`) with fewer than three posts now render `noindex, follow` and are left out of the sitemap (previously two or more were listed). Google crawled these thin one- and two-card lists but declined to index them; their links to posts still count. The threshold is `MIN_POSTS_FOR_INDEXED_TAG` in `apps/web/lib/blog`. (#320)

- CI now runs the build and test matrix on Node 26 as well as 22 and 24. The
  coverage, Codecov and Playwright steps remain Node 24 only, and the contributor
  and deployment docs describe the new leg. (#305)

- Dependabot now ignores TypeScript 6.1 and newer: typescript-eslint 8.72.x caps
  its TypeScript peer below 6.1.0 and TypeScript 7 is not adopted yet, so only
  6.0.x patch updates flow through the group. ROADMAP.md records the decision.
  (#303)

- Grouped npm minor/patch bumps, all within-major: `@tailwindcss/postcss` and
  `tailwindcss` 4.3.4 → 4.3.5, `ai` 7.0.163 → 7.0.173, `lucide-react` 1.69.0 →
  1.73.0, `next` and `eslint-config-next` 16.4.5 → 16.4.6, `vite` 8.3.6 → 8.3.8,
  `typescript-eslint` 8.72.1 → 8.72.2, `@vitejs/plugin-react` 6.2.1 → 6.3.0,
  `@clerk/nextjs` 7.9.25 → 7.10.0, `eslint` 10.14.0 → 10.15.0,
  `@playwright/test` 1.65.0 → 1.65.1, `resend` 6.37.0 → 6.38.1 and
  `@react-email/render` 2.2.0 → 2.3.1, plus smaller updates. (#298, #304, #310)

- `jsdom` 30.1.3 → 31.0.0 (dev dependency; 31.0.1 followed in #310) and `hono`
  4.13.14 → 4.13.18. (#299, #306)

- Clarified the private vulnerability reporting scope for the five published
  packages and the hosted reference app. Refreshed the README comparisons and
  linked current provider pricing and deployment limits.

- Audited repository documentation against the workspace, CI, hosting configuration, and runtime, and refreshed contributor setup, web environment requirements, and private vulnerability reporting. (#307)

- Upgraded TypeScript from 5.9.3 to 6.0.3 across the workspace with `~6.0.3` ranges
  because `typescript-eslint` caps TypeScript below 6.1.0. The emitted files in all
  five published packages are byte-identical. (#302)

- Scoped the `@react-email/components` renderer to the existing
  `@react-email/render@2.2.0` to clear four low production audit findings.
  Run-completion email HTML and plain text are byte-identical. (#300)

- Removed the unused Sentry integration from the web app, including its three
  CSP connection sources. Error logging, responses, and the error boundary UI
  stay the same for deployments without a DSN. (#297)

- Grouped npm minor/patch bump — 22 updates, all within-major, including `ai` 7.0.153 → 7.0.163,
  `next` 16.4.3 → 16.4.5, `@clerk/nextjs` 7.9.20 → 7.9.25, `eslint` 10.13.0 → 10.14.0,
  `vitest` 5.0.5 → 5.1.0 and `lighthouse` 13.5.0 → 13.6.0. (#294)

- Grouped npm minor/patch bump — 31 packages, all within-major, including `ai` 7.0.137 → 7.0.153,
  `@sentry/nextjs` 11.6.0 → 11.9.0, `react` 19.3.0 → 19.3.1, `zod` 4.6.6 → 4.6.7,
  `vitest` 5.0.3 → 5.0.5 and `jsdom` 30.1.2 → 30.1.3. (#286)

- Grouped npm minor/patch bump — 8 packages, all within-major, including `ai` 7.0.131 → 7.0.137,
  `zod` 4.6.5 → 4.6.6, `@clerk/nextjs` 7.9.11 → 7.9.14, `@sentry/nextjs` 11.5.0 → 11.6.0,
  `@react-three/postprocessing` 3.1.3 → 3.2.0 and `@playwright/test` 1.63.0 → 1.64.0. (#278)

- **Preserved structured output types through the AI SDK text wrappers.**
  `tracedGenerateText` and `tracedStreamText` infer schema output with AI SDK
  7 `output` and AI SDK 5 `experimental_output`, while calls without an output
  specification retain their existing types. Added compatibility checks for
  both SDK versions without changing tracing or artifact behavior. (#273)

- **Deprecated the AI SDK object wrappers without changing behavior.** Added
  JSDoc deprecations and a tested migration guide for `tracedGenerateText` /
  `tracedStreamText` with `Output.object`, including object artifact projection,
  schema validation, and the AI SDK 5 compatibility caveat. (#271)

- **Migrated resume compilation to `generateText` with `Output.object`.** The
  resume-compile server action no longer uses the deprecated `generateObject`.
  Empty responses now throw `NoOutputGeneratedError` ("No output generated.")
  instead of `NoObjectGeneratedError` ("No object generated: the model did not
  return a response."); invalid-JSON and schema-validation failures are unchanged. (#270)

- Grouped npm minor/patch bump — 19 packages, all within-major, including `next` 16.3.8 → 16.4.0,
  `ai` 7.0.127 → 7.0.131, `@sentry/nextjs` 11.4.0 → 11.5.0, `@modelcontextprotocol/sdk` 1.32.0 → 1.32.1,
  `@radix-ui/react-dialog` 1.1.23 → 1.2.0 and `vite` 8.3.2 → 8.3.3. (#269)

- **Aligned the root Node floor with Vitest 5 and jsdom 30.** The root engine
  range is now `^22.22.2 || ^24.15.0 || >=26.0.0`; removed the ineffective Sentry
  `hideSourceMaps` option from the web configuration. (#266)

- Upgraded `jsdom` 29.1.1 → 30.1.2 (dev dependency), a major bump in `packages/adapters-react` and
  `packages/ui`; updated both manifests and the lockfile. (#265)

- Upgraded `@sentry/nextjs` 10.74.0 → 11.4.0, a major bump in `apps/web`: moved `withSentryConfig` to
  `@sentry/nextjs/config` and explicitly pinned the v10 data-collection baseline in client, server and edge
  initialization to avoid broader tenant-data collection. Added regression tests for all three paths and
  updated the manifest and lockfile. (#263)

- Upgraded `vitest` 4.1.11 → 5.0.3 (dev dependency), a major bump across seven manifests: moved the
  `vitest` ranges from `^4.1.5` to `^5.0.3`, upgraded `@vitest/coverage-v8` 4.1.11 → 5.0.3 in the root and
  `apps/web`, and refreshed the lockfile. (#262)

- Grouped npm minor/patch bump — 5 packages, all within-major: `eslint` 10.11.0 → 10.12.0,
  `react` and `react-dom` 19.2.8 → 19.3.0, `@modelcontextprotocol/sdk` 1.31.0 → 1.32.0 and
  `lucide-react` 1.49.0 → 1.51.0. (#261)

- **Removed the React 19.3 Dependabot hold and the qs override.** Dependabot
  can propose React 19.3 now that Fiber allows React <19.4. The example server's
  Express moved to 4.22.3, which pins `qs ~6.16.0`, so the root qs override is
  no longer needed. (#260)

- Recorded the dev-only `braces` audit allowlist entry as a parked roadmap item with a check for a patched release. (#248)

- **Removed unused Google Fonts hosts from the web CSP.** `style-src` no longer
  allows `fonts.googleapis.com`, and `font-src` no longer allows
  `fonts.gstatic.com`; self-hosted fonts remain covered by `'self'`.
  (#246)
- **Web fonts are loaded from committed local files.** Outfit, JetBrains Mono,
  and Newsreader use Latin variable WOFF2 files with their OFL licenses, so
  production builds no longer depend on Google Fonts network availability.
  (#245)

- Grouped npm minor/patch bump — 22 packages, all within-major, including `ai` 7.0.100 → 7.0.127,
  `@modelcontextprotocol/sdk` 1.30.0 → 1.31.0, `@clerk/nextjs` 7.9.2 → 7.9.10, `vite` 8.3.0 → 8.3.2,
  `eslint` 10.10.0 → 10.11.0 and `lighthouse` 13.4.1 → 13.5.0. (#243)

- **Dependabot ignores `@types/node` majors above the Node 22 floor.**
  Ignores `>=23.0.0` to avoid typing APIs absent from the lowest supported
  runtime; 22.x minor/patch updates remain eligible. Remove the rule when the
  engine floor moves. (#242)

- **Dependabot ignores the `@changesets/cli` v3 major.** Ignores `>=3.0.0`
  pending a coupled CLI/`changesets/action` v2 migration verified by a real
  release run: v2 renames workflow inputs, and CI never exercises `release.yml`.
  CLI v2.x minor/patch updates remain eligible. (#225)

- Grouped npm minor/patch bump — 4 packages, all within-major: `ai` 7.0.99 → 7.0.100, `zod` 4.6.3 → 4.6.5,
  `@upstash/ratelimit` 2.0.8 → 2.1.0 and `lucide-react` 1.45.0 → 1.46.0. (#223)

- Grouped npm minor/patch bump — 16 packages, all within-major, including `ai` 7.0.93 → 7.0.99,
  `zod` 4.5.4 → 4.6.3, `vite` 8.2.2 → 8.3.0, `@clerk/nextjs` 7.9.1 → 7.9.2 and
  `@sentry/nextjs` 10.73.0 → 10.74.0. Also added the Dependabot hold for React and React DOM, including their
  types, pending Fiber peer compatibility. (#218)

- Upgraded `@vitejs/plugin-react` to 6.1.1 (dev dependency): `apps/web` from 5.2.0 — a major bump that requires
  `vite@^8` (already resolved) and drops the Babel JSX-transform plugins and `react-refresh` from the lockfile — and
  `examples/job-search-demo` from 6.0.3. (#187)

- Grouped npm minor/patch bump — 21 packages, all within-major, including `zod` 4.4.3 → 4.5.4, `ai` 7.0.76 →
  7.0.93, `@clerk/nextjs` 7.8.0 → 7.9.1, `@sentry/nextjs` 10.70.0 → 10.73.0, `eslint-config-next` 16.3.2 →
  16.3.4, `typescript-eslint` 8.67.0 → 8.70.0 and `postcss` 8.5.26 → 8.5.28. (#203)

- Grouped npm minor/patch bump — 26 packages, all within-major, including `next` 16.2.12 → 16.3.2, `vite` 8.1.5 →
  8.2.2, `ai` 7.0.37 → 7.0.76, `@clerk/nextjs` 7.6.1 → 7.8.0 and `@sentry/nextjs` 10.68.0 → 10.70.0. (#183)

- **Reduced-motion visitors no longer download the three.js hero bundle.**
  Production measured Performance ~45, LCP 6.3s (6.9 / 6.3 / 6.3), a 1,719ms
  render delay on the text LCP element, and a 329KB transferred / 1,065KB raw
  R3F chunk. The hero slot now decides after hydration and loads `CosmosField`
  directly for `prefers-reduced-motion: reduce`; DevTools emulation recorded
  zero three.js requests, with the existing `landing-mesh` covering the
  decision. An idle-deferral experiment for other visitors was dropped: preview
  LCP was 7.23 / 7.36 / 7.99s (7.36s median), 1.06s slower than the 6.3s
  production median, so non-reduced visitors continue loading the animated hero
  without idle deferral.
- **Anonymous marketing pages no longer mount Clerk.** The production baseline
  was Performance 45, LCP 9.4s, TBT 1,630ms, and about 350KB of Clerk UI despite
  rendering no Clerk components for signed-out visitors. The root provider now
  mounts only for authenticated sessions, while a separate auth route group
  provides Clerk to signed-out sign-in and sign-up flows. The signed-in
  experience, including the interactive `UserButton`, is unchanged. Making
  marketing responses CDN-cacheable remains separately deferred because it
  requires changes to Clerk middleware and the per-request CSP nonce.


- **Grouped minor/patch dependency bump across 22 packages.** All within their
  current major, no API surface changes: `react`/`react-dom` 19.2.7 → 19.2.8,
  `@sentry/nextjs` 10.65.0 → 10.68.0, `@clerk/nextjs` 7.5.20 → 7.6.1,
  `@supabase/supabase-js` → 2.110.9, `ai` 7.0.31 → 7.0.37,
  `@modelcontextprotocol/sdk` 1.29.0 → 1.30.0, `typescript-eslint` → 8.65.0,
  `vite` → 8.1.5, `@playwright/test` → 1.62.0, `lighthouse` 13.4.0 → 13.4.1,
  `@tailwindcss/postcss` → 4.3.3, six `@radix-ui/*` packages, plus
  `lucide-react`, `resend`, `react-virtuoso`, and `@changesets/cli`. The
  `lighthouse` bump incidentally resolved an accepted advisory — see the
  `@opentelemetry/core` entry under Fixed.
- **Upgraded `tailwind-merge` from 2 to 3 to match Tailwind CSS v4.** The pinned
  2.6.1 documents support for "Tailwind v3.0 up to v3.4" only, while this app
  runs Tailwind v4 — tailwind-merge 3.0.0 shipped as the v4 companion nine days
  after `tailwindcss@4.0.0`. Preventive rather than corrective: the rendered
  `class` attributes on `/`, `/faq`, and `/docs/protocol` were compared between
  the preview deployment and production and are byte-identical (757 attributes,
  zero differences), so `cn()` output is unchanged today. The alignment matters
  as the app adopts more v4-specific utilities, which a v3-era class map would
  eventually merge incorrectly. `packages/*` do not use tailwind-merge.
- **Upgraded ESLint from 9 to 10 in the root and web workspaces.** The web flat
  config now supplies the installed React version instead of using the legacy
  plugin auto-detection API and uses the existing `typescript-eslint` parser
  for JS/MJS/MTS-family files that Next's bundled parser cannot yet parse under
  ESLint 10. No lint rules were disabled and no source changes were required.
- **`WorkbenchShell.tsx` split under the 500-line soft cap.** Extracted the
  trace list into `WorkbenchTrace` and rule-row/reorder helpers into
  `WorkbenchRules`, keeping public UI exports and runtime behavior unchanged.
  Refreshed `PROJECT.md` Q3 and armed the 800-line hard-fail now that both named
  files are compliant.
- **Landing hero console alignment tightened.** Aligned the live console to span
  the headline-to-CTA block by lifting the protocol badge and runs-count line
  out of the desktop grid row, stretching the console with `items-stretch` /
  `h-full`, and raising `TRACE_VISIBLE_ROWS` so the trace card fills
  top-to-bottom.
- **Landing hero rings and trace console restored.** Restored the wireframe
  halo rings to the hero atmosphere while keeping the x-wing removed, and
  enlarged the live trace console to span the headline-to-CTA block.
- **Landing and site chrome polished.** Rebalanced the hero to co-equal,
  centered columns; removed the drifting-craft and wire-halo-rings hero
  decorations; and moved the desktop header theme toggle to the far left of the
  nav.
- **Tidied internal process artifacts out of the repo root.** Moved the one-off
  verifier audits (`VERIFIER-AUDIT-PR8.md`, `VERIFIER-AUDIT-PR10.md`) to
  `docs/process/`, and retired the transient root `CLOSEOUT.md` — per-slice
  closeouts now live in their PR descriptions. Updated the `PROJECT.md` and
  `README.md` references accordingly. The repo root now shows only the files a
  visitor expects (README, CHANGELOG, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY,
  ROADMAP, PROJECT); the builder/verifier rigor stays documented in `PROJECT.md`
  and `docs/process/`.
- **Release versioning now keeps `package-lock.json` in sync.** The
  `changeset:version` script runs `npm install --package-lock-only` after
  `changeset version`, so the "Version Packages" PR bumps the lockfile's
  workspace versions alongside `package.json`. Previously the lockfile drifted
  every release (the version step never installed), which surfaced as unrelated
  churn in later feature PRs (fixed once in the #58 resync; this prevents the
  recurrence at the source).
- **Footer attribution and Brightline Labs naming.**
  Updated the footer wording from "under" to "at" and "Attribution:" to "From";
  renamed the shared brand display constant from `Brightline Ltd` to
  `Brightline Labs`, which propagates to the footer, `humans.txt`, and both OG
  image routes; and updated the hardcoded email-footer literal in
  `emails/run-completion.tsx`. `robots.txt` already exists as a route handler
  and was left unchanged.
- **`PROJECT.md` Q2 corrected for the Next.js 16 proxy migration.** Updated the
  stale middleware naming answer to reflect the `middleware.ts` → `proxy.ts`
  migration from #38 and the verifier rule that extensionless `next/og` image
  routes stay public.
- **Resynced `package-lock.json` to the released workspace versions.** The
  changesets "Version Packages" step bumps each `package.json` but does not run
  an install, so the lockfile still recorded the pre-release workspace versions
  (`@llm-workbench/* 0.2.0`, `apps/web 0.1.0`, `examples/* 0.0.0`). Regenerated
  the lockfile with npm 11 so it matches `package.json` (`0.3.0` / `0.1.1` /
  `0.0.1`) and normalized stale `peer` metadata. Lockfile-only — no dependency
  added, removed, or version-bumped; `npm run audit:check` green. Stops every
  future PR from carrying this resync as incidental churn.
- **`PROJECT.md`: authorized automated blog generation as site-ops tooling.**
  Clarified the "not a model provider" non-goal so it scopes the
  `@llm-workbench/runtime` control plane only — the reference deployment
  (`apps/web`) and repository site-ops tooling may call the Vercel AI Gateway
  (as `apps/web` already does). Added resolved **Q5** authorizing a scheduled,
  source-grounded, schema-validated blog publisher, with Verifier behavior so it
  is not mistaken for a runtime model-provider/eval/routing capability. Spec-only
  change that unblocks the publisher slice.
- **Publishing switched to npm OIDC Trusted Publishing (no `NPM_TOKEN`).** The
  `Release` workflow now authenticates to npm with a short-lived OIDC token
  minted from GitHub Actions (`id-token: write`) instead of a long-lived
  `NPM_TOKEN` secret — nothing to rotate or expire. Provenance attestations are
  generated automatically by trusted publishing (dropped the explicit
  `--provenance`/`NPM_CONFIG_PROVENANCE`), and the runner upgrades npm to the
  latest (trusted publishing requires `npm >= 11.5.1`). Requires a one-time
  Trusted Publisher configuration per package on npmjs.com (documented in the
  workflow header).
- **Internal SPDX headers relicensed to MIT.** Swept the remaining
  `LicenseRef-Proprietary` SPDX identifiers to `MIT` across the `scripts/*`
  tooling (build/test/bootstrap + Vercel/Clerk/Supabase/HTTP helpers) and the
  validator generator (`scripts/gen-validators.mts`), then regenerated
  `apps/web/lib/security/precompiled-validators.generated.mjs` and updated its
  hand-maintained `.d.ts`. Internal hygiene completing the MIT relicense — no
  runtime or published-package behavior changes; `npm run test:scripts` green.
- **Web app re-positioned as open source (MIT).** Replaced all proprietary /
  "Authorized Users" / noncommercial / "commercial license" framing across the
  reference app with MIT/open-source language: the footer, the landing-page
  JSON-LD license answer, `llms.txt`, `llms-full.txt`, `agents.md`, `humans.txt`,
  the OpenAPI `license` object, the FAQ, the run-completion email, and
  `DEPLOY.md`. Fixed `GITHUB_URL` (the stale `llmworkbench` org → `roymcfarland`),
  set `LICENSE_NAME` to `MIT`, removed `COMMERCIAL_URL`, and added `NPM_ORG_URL`.
  Restored the five user-facing GitHub links removed in #39 (footer GitHub +
  Security, landing "Source", final-CTA "View on GitHub", protocol-docs "Source
  on GitHub"). Retired `COMMERCIAL.md`.

- **Root README repositioned for open source.** Added npm/CI/license/Node badges,
  an `npm install @llm-workbench/runtime` Install section, and MIT license framing;
  reframed "Quick Start" as "Local Development"; "Contributing" now welcomes
  outside contributions (links `CONTRIBUTING.md` + `CODE_OF_CONDUCT.md`). All
  proprietary/"Authorized Users" language removed. Product content (What You Get,
  Architecture, 60-second integration, Runtime Principles) is unchanged.
- **MIT license + publish-ready package manifests.** Replaced all six `LICENSE`
  files (root + the five packages) with the MIT License; removed the proprietary
  `NOTICE`; set `"license": "MIT"` across every manifest. The five `packages/*`
  are now publishable — removed `"private"`, added `publishConfig.access:"public"`,
  `repository`+`directory`, `homepage`, `bugs`, `author`, `description`, and
  `keywords`. Root, `apps/web`, and `examples/*` keep `"private": true` (never
  published). `npm pack --dry-run` confirms each tarball ships the MIT `LICENSE`
  with no source/test leakage.
- **License posture flipped to open source (MIT) in `PROJECT.md`.** The
  authoritative spec now declares the project MIT-licensed, the `packages/*`
  libraries published to npm under `@llm-workbench/*`, and the repository public.
  Q1 (license) and Q4 (visibility/publishing) and their Verifier-behavior rules
  were inverted accordingly — the loop now *enforces* the open-source posture
  (MIT license fields, publishable packages, a release/publish pipeline) instead
  of forbidding it. This is the keystone change that unblocks the license-file,
  manifest, public-docs, and publishing slices that follow. No code, `LICENSE`
  files, or `package.json` flags change in this slice — those land next, gated on
  this spec.


- **Migrated `middleware.ts` → `proxy.ts` (Next.js 16 file convention).** Renamed
  the file to clear the `middleware` deprecation warning; the auth/CSP/rate-limit
  logic is byte-identical (Clerk public-route gating, per-request nonce + CSP,
  edge rate limiter, JSON 401 for `/api`, same `config.matcher`). Note: `proxy`
  runs on the **Node.js runtime** (`middleware` defaulted to Edge) — Vercel's
  recommended direction and functionally equivalent here. Verified by build:web
  (no warning, `ƒ Proxy`), e2e 5/5, and typecheck/lint/84 unit tests.


- **Landing one-import demo now matches the DeLorean theme.** The code-diff
  sample now uses the DeLorean flight computer, `computePower`, and `88 mph`
  power-planning copy, while the telemetry rain swaps the remaining
  job-search sample keys for `setCircuits`, `flightCard`, and `launch`.
- **Landing hero now previews a DeLorean time-jump trace.** The live workflow
  console and static fallback now show `setCircuits → power → launch` with the
  `claude-sonnet-4-5` power-planning event, and the Three.js wire rings are
  offset around the console so the hero subheading stays unobstructed.
- **Landing hero starfield no longer reacts to the cursor.** Removed the pointer-parallax
  camera follow (Three.js hero) and the mouse-attraction force (canvas fallback). Stars keep
  their ambient drift, nebula glow, sparkles, and ring rotation, but no longer move in response
  to pointer input.
- **Package-wide linting and audit gate.** ESLint now covers all
  `packages/*` sources via a root flat config (`no-console` enforced;
  `_`-prefixed unused values allowed). CI now runs package linting and
  `npm audit --audit-level=high`; three package lint findings were fixed
  (ai-sdk empty interface → type alias, `WorkbenchError` casts
  `Function` → `unknown`, and a dead runtime type import).
- **CI hardening against Playwright CDN wedges.** The `build & test` job now
  has a 20-minute job timeout; the Chromium install and smoke steps have
  step timeouts (10/8 min); Playwright browsers are cached keyed on the
  installed Playwright version, so warm runs skip the CDN download entirely.
  The root cause was Playwright < 1.60's yauzl extraction hang on Node 24.16+;
  `@playwright/test` is now bumped to `^1.60.0`.
- **License — proprietary.** The repository is now governed by a single
  proprietary license (see `LICENSE` and `PROJECT.md`). The previous
  dual-licensed (Apache 2.0 / PolyForm Noncommercial 1.0.0) posture has
  been retired. No packages were published to npm under the prior posture,
  so the change is forward-looking only. Outside contributions are no
  longer accepted; see `CONTRIBUTING.md`. Tag-driven release publishing
  (`.github/workflows/release.yml`) and DCO enforcement
  (`.github/workflows/dco.yml`) have been removed.
- **`apps/web/proxy.ts` → `apps/web/middleware.ts`.** Renamed to match
  Next.js's standard middleware filename convention.
- **`docs/HANDOFF.md` removed.** Superseded by `PROJECT.md` as the
  authoritative spec.


- **`apps/web` MCP route.** `apps/web/app/api/mcp/route.ts` now imports
  from `@llm-workbench/mcp`. Clerk auth happens at the route boundary
  (returns `401` when unauthenticated) and a tenant-scoped
  `RunRepository` adapter feeds the package server. The reference
  deployment continues to register `start_run` / `resolve_gate` /
  `write_artifact` / `export_bundle` on top of the package's read-only
  surface.

### Fixed

- Numbered lists in blog posts and docs show as lists. Ten of them, in six blog posts, ran together as one paragraph each. (#355)

- List items that wrap onto indented lines stay in one piece in the docs and API reference, instead of breaking off into a separate paragraph. (#354)

- The home page's code samples, their trace events and the demo run's notice are readable in the light theme. The dark theme looks the same as before. (#354)

- Body text and links in blog posts and docs are readable in the light theme. They used colors made for the dark theme, which looks the same as before. Browser tests check their contrast. (#353)

- The home page no longer turns into "Something went wrong" when the browser cannot start WebGL. The hero falls back to the 2D background, with a browser regression test. (#351)

- `/docs` now redirects to `/docs/getting-started` instead of sending signed-out visitors to sign-in. (#347)

- Load a single copy of three.js on the home page by updating `postprocessing` to 6.39.6, add a browser regression guard, and hold three.js 0.188+ until stable `postprocessing` supports it. (#342)

- Shrink `/docs/api` below Googlebot's 2 MB HTML limit with opt-in compact markdown and scoped styles, preserving its content, heading ids, and URLs. (#336)

- The `tenant_isolation` policy on `public.runs` wraps `current_setting('request.jwt.claim.tenant_id', true)` in `(select ...)` in both `using` and `with check`, so Postgres reads the claim once per query instead of once per row (Supabase advisor lint 0003). Rows visible to each tenant are unchanged; the hosted policy updates when `0001_init.sql` is re-run. (#330)

- The AI SDK 7 type test (`packages/ai-sdk/tsconfig.types.json`) no longer inherits declaration output from the root config. It emits nothing, and with `declaration` on, `ai` 7.0.179 made it fail with TS2883 because the inferred result types reference `ResponseMessage`, which that release keeps in an internal chunk and does not export. The published `@llm-workbench/ai-sdk` types are unaffected; this unblocks the grouped Dependabot update (#314).

- Updated the roadmap and audit notes for the November dependency changes and backfilled missing changelog entries. (#296)

- Backfilled the missing dependency entries for #218, #223, #243, #261, #262, #263, #265, #269, #278, #282 and #286
  under Changed and Security to match the contributor changelog policy. (#289)

- Corrected qs, @sentry/node, postcss and sharp claims in audit comments and the roadmap, added the AI SDK 5/7 type compatibility CI step to contributor and README lists, and documented `LIGHTHOUSE_PORT` and `LIGHTHOUSE_HOST`. (#288)

- **Completed run endpoint OpenAPI responses.** Documented handler errors,
  rate-limit responses and retry headers, missing-run deletion, and Clerk
  session-token authentication; added structural and real-handler drift tests. (#277)

- **Documented AI SDK 5 upstream audit findings.** Added a dated note to the
  `@llm-workbench/ai-sdk` README covering the affected releases, dependency
  path, and upgrade to supported AI SDK 7; AI SDK 5 support and the peer range
  are unchanged. (#276)

- **Corrected `agents.md` authentication guidance.** Removed advice to use
  Clerk M2M/JWT-template tokens and documented Bearer session tokens, their
  refresh requirement, and session-based tenancy. (#268)

- Backfilled missing changelog entries and PR numbers and clarified where Changesets records package release history. (#259)

- **Corrected runtime and UI README claims.** Documented explicit schema
  validation helpers and SHA-256 integrity hashes, corrected both `esm-smoke`
  messages, and documented the UI rule-reorder helpers. (#258)

- **Corrected governance, web README, deploy and config-comment claims.**
  Documented Upstash as required in production unless explicitly bypassed,
  commented out optional keys in `.env.example`, and corrected dotted-path
  and proxy-bypass notes. (#257)

- **Corrected shipped bundle integrity and replay copy.** Also corrected
  deployment storage wording, landing counts to exclude seeded demos and hide
  absent metrics, landing JSON-LD, MCP tool discovery, the application name,
  and the humans.txt update claim. (#255)

- **Unmatched dotted-path requests render the normal 404 page.** Requests
  such as `/.env` no longer cause a Clerk `auth()` error. (#254)

- Preview deployments now allow the Vercel toolbar's frame, realtime connection,
  and fonts in the CSP; the production policy is unchanged.
  (#252)

- **Deduplicated three.js in the web app.** A lockfile-only update to
  `postprocessing` 6.39.5 removes the duplicate `three` copy that triggered the
  console warning; `stats-gl` (a `drei` dependency) keeps its own nested
  0.170.0. (#249)

- Updated the web E2E README to cover the font and style CSP smoke check and removed the outdated test count. (#247)

- **Corrected `ROADMAP.md` against live state and backfilled missing dependency-bump changelog rows.** Removed
  the closed signed-in-E2E priority (#160), recorded the declined Changesets v3 majors (#178, #189), fixed the
  `postcss` override description, and added the missing rows for #183, #203 and #187. (#215)

- **Corrected site copy, agent descriptors and code comments against the live code.** `llms-full.txt` no longer claims every API response carries the `Link` header. `agents.md` lists all eight MCP tools, describes public MCP discovery and the other public routes, and points at `proxy.ts`. The FAQ no longer claims spans, an in-browser demo or a hosted-only Langfuse. The wire format is attributed to `HttpRunRepository.save()` in `agents.md`, `openapi.json` and the runs-store comment. Also corrected: the markdown renderer header, the runtime README quick-start and the e2e README script names. (#214)

- **Corrected contributor, deploy and automation docs against the live repository.** The PR template checklist now matches CONTRIBUTING. Also corrected: the npm floor (root overrides need 8.3+), the changelog rule for dependency PRs, CI push triggers, the Supabase security-note pointer, DEPLOY.md's `KV_REST_API_*` aliases and untracked org fan-out, stale lockfile versions in `audit-ci.jsonc`, the autofix PR body, and the release/blog gating comments. Private vulnerability reporting was enabled in repository settings, so the advisory links in SECURITY.md, the issue template and security.txt now work. (#213)

- Link URLs containing a code span, bold or italics now render as literal text instead of emitting markup inside `href`; corrected the runtime 0.3.3 changelog text. (#211)

- **Corrected agent-facing rate-limit documentation against the proxy matcher and limiter.** Documented per-IP limits, excluded routes and production configuration requirements; corrected governance, MCP auth, planning, contributor guidance, and deployment comments, preserving historical decisions and implementation behavior.

- **Corrected package docs, site copy, and AI SDK comments against the live code.** The `/docs/protocol` page now describes explicit artifact validation and migrations that re-validate bundles without recomputing integrity; corrected SDK versions, peer installs, UI usage, README examples, route/auth coverage, proxy links, smoke tests, and CI/security notes.

- **Corrected security and automation documentation against the live repository.**
  Clarified required checks, audit registry-outage behavior, autofix verification
  and PR updates, resolved advisory notes, blog modes/retries and shared-token
  failure, package security scope, secret allowlisting and API authentication.
  Added the missing #191 and #200 lockfile security entries retroactively.

- **Audit-autofix can now update its existing PR branch.** The single-branch
  update path never worked: a bare `--force-with-lease` had no remote-tracking
  ref in the single-ref checkout, causing the 2026-09-10 run (34443555608) to
  fail with `stale info` after verification passed. The push now leases the
  explicit remote SHA, supporting both branch creation and updates while still
  rejecting a concurrent push.

- **Audit-gate modes are now strict at both entry points.** CLI flags and direct
  `main()` calls reject unknown, missing, or incorrectly cased modes instead of
  silently falling back to autofix behavior, preventing a typo such as
  `--mode=GATE` from turning the merge gate into a passing no-op.

- **CI now distinguishes dependency advisories from npm-registry outages.** The
  high/critical merge gate uses the audit classifier on both Node matrix legs:
  real advisory findings fail the gate, while an unavailable advisory registry
  warns and passes because the audit was not evaluated. The daily autofix and
  every subsequent push retry the check, avoiding false-red PRs without ever
  treating an advisory finding as green.

- **Audit-gate registry failures no longer masquerade as advisories.** The daily
  autofix workflow now distinguishes a real `audit-ci` report from an explicit
  allowlist of transient registry errors, retries only the infrastructure path,
  and warns without attempting a no-op fix when the advisory registry remains
  unavailable. Unrecognised failures still fail loudly by default.

- **Documentation refreshed against the live repository.** Four workflows shipped
  without ever being described: `codeql.yml`, `audit-autofix.yml`, `gitleaks.yml`,
  and `release.yml` appeared in no descriptive doc, and the terms `audit:check`,
  `audit-ci`, `CodeQL`, `gitleaks`, and `Dependabot` appeared nowhere at all.
  README now lists the full workflow surface; SECURITY.md documents what each
  security gate actually enforces; CONTRIBUTING's PR checklist now points at
  `npm run ci` and `npm run audit:check` — the commands CI really runs — instead
  of a partial list. Also corrected a stale claim: the README described "a
  production-scoped audit gate", which described the retired
  `npm audit --omit=dev` step. The `audit-ci` gate that replaced it scans the
  **full** dependency graph and is scoped by severity (high/critical).
  ROADMAP.md, previously a pointer with no content, now records the standing
  priorities, the dependency-major policy with the reasoning for each declined
  upgrade, and the parked items — so decisions are not re-litigated whenever
  Dependabot reopens them.

- **Transient blog-generation schema failures now retry and skip cleanly.** The
  2026-08-31 scheduled run failed when one generated response missed the
  structured-output schema even after the AI SDK repair pass; an otherwise
  identical 2026-09-01 dry-run succeeded, confirming the stochastic failure.
  Generation now retries up to three times and logs the Zod issue path plus a
  bounded raw-output excerpt. Only exhaustion made entirely of schema-class
  `AI_NoObjectGeneratedError` failures becomes a visible, Q5-compliant skip;
  infrastructure, unknown, and mixed failures still fail loudly. The
  `generatedPostSchema` constraints were not relaxed.
- **`@opentelemetry/core` advisory `GHSA-8988-4f7v-96qf` resolved upstream; its
  accepted-advisory entry removed.** `lighthouse@13.4.1` (via the #153 group
  bump) dropped its bundled `@sentry/node` entirely, which removed all 11
  `@opentelemetry/instrumentation-*` packages and all 12 nested
  `@opentelemetry/core@1.30.1` copies. A single hoisted `@opentelemetry/core@2.10.0`
  remains, from this repo's own `@sentry/nextjs`. Moderate-affected packages drop
  from 21 to 3 (`dompurify`, `monaco-editor`, `@hono/node-server`). The entry
  added one PR earlier had predicted this needed a lighthouse release carrying a
  newer `@sentry/node` and noted 13.4.0 did not help — the next patch did, and
  the entry's runnable `REVISIT` check caught it. Also corrected an
  inconsistency introduced with that entry: the header said "two unactionable
  classes" while listing three.
- **`audit-ci.jsonc`'s accepted-advisory rationale corrected against the live
  tree.** Documentation only — no dependency, config, or gate change. Four
  inaccuracies: the `@opentelemetry/core` entry claimed "~13 sibling advisories"
  when it is one advisory (`GHSA-8988-4f7v-96qf`) surfacing as ~14 package
  findings, and claimed "no fix exists until lighthouse's maintainers update
  that internal pin" — PR #150 disproved that reasoning, so it now records the
  real cost/benefit (a root override reaches the copies, but the instrumentation
  packages pin `@opentelemetry/core` at an exact `1.30.1`, so clearing it forces
  otel core v1→v2 for one dev-only moderate, and `lighthouse:smoke` is in no
  workflow so a break would not fail CI). `@ai-sdk/provider-utils`
  (`GHSA-866g-f22w-33x8`) was listed as accepted but no longer appears in the
  audit at all. `@hono/node-server` (`GHSA-frvp-7c67-39w9`) was undocumented and
  is now recorded as unreachable: only the MCP SDK's Node-specific
  `server/streamableHttp.js` imports it, while `packages/mcp/src/http.ts` uses
  `server/webStandardStreamableHttp.js`, which has zero hono references. The
  "NO CLEAN FIX" class was renamed "NOT WORTH THE FIX" to stop the file
  asserting impossibility where the truth is a deliberate trade-off.
- **`scripts` coverage flag now measures only `scripts/`.** Its Vitest coverage
  `include` was a bare `**/*.mjs`, and because `test:scripts` runs from the repo
  root that glob resolved repo-wide — sweeping 12 unrelated files into the flag
  (`apps/web/scripts/*.mjs`, `examples/run-repo-server/server.mjs`,
  `packages/ui/scripts/copy-theme.mjs`, and root/`apps/web` config files) and
  attributing them to `scripts` at 0%. Scoping the glob to `scripts/**/*.mjs`
  drops those 213 foreign lines, so the flag reports 303/551 (54.99%) instead of
  305/764 (39.92%). No test changed and no coverage was lost — the same suite is
  now measured against the sources it actually exercises. This also removes the
  spurious `codecov/patch` failures seen on PRs that touch a config file the
  glob had been silently instrumenting (e.g. #152's `apps/web/eslint.config.mjs`
  at 0/1 lines).
- Blog-autopublish passes the generated post title and file path into the
  publish step's shell via `env:` instead of inline `${{ }}` interpolation.
  GitHub Actions expands expressions before bash parses the script, so the
  2026-07-06 post title containing `$149.25` was parsed as the unbound
  positional `$1` under `set -u`, crashing the run after the branch push but
  before PR creation. Env vars are not re-parsed by the shell, which also
  closes the script-injection vector for generated titles.
- Sitemap hygiene now submits only indexable HTML pages, lists blog tag pages
  only above a minimum post count (now three; see #320), and omits `lastmod` when no
  content-derived date exists, reducing GSC "Crawled - currently not indexed"
  noise.
- Blog-autopublish publish mode now authenticates its branch push and PR with
  `BLOG_AUTOPUBLISH_PAT`, a repo-scoped PAT, instead of `GITHUB_TOKEN`, so the
  bot's PR triggers CI and auto-merge completes. `GITHUB_TOKEN`-authored events
  do not trigger workflows, which left PR #74 stuck `BLOCKED`.
- Blog-autopublish publish-mode validation now runs `npm run build` before the
  web tests and `build:web`, so `apps/web` can resolve the
  `@llm-workbench/*` packages. The publish path previously failed to resolve
  `@llm-workbench/runtime`.
- Site-wide responsive pass — added a root `overflow-x-clip` guard, constrained
  over-wide decorative elements, gave the protocol prose a readable measure; and
  verified no horizontal overflow across the public pages at 375/768/1024.


- **`@llm-workbench/runtime` is now importable under plain Node ESM (was
  bundler-only).** `artifactController.ts` and `schema/registry.ts` used named
  imports from `fast-json-patch`, a CommonJS package whose named exports are not
  statically detectable by Node's ESM loader — so a real consumer importing the
  published package under `node` threw `SyntaxError: Named export 'applyPatch'
  not found`, even though every bundled vitest test passed (Vite hides the
  interop gap). Switched to a default-import + destructure. Verified by packing
  the tarball, installing it into a clean external project, and driving a full
  run under plain `node`. Added `scripts/esm-smoke.mjs` (`npm run smoke:esm`,
  wired into `ci` and the CI workflow) as a regression guard that imports
  runtime + ai-sdk + mcp under plain Node and drives a run — a guard the bundled
  test suite structurally cannot provide. (ai-sdk and mcp already imported
  cleanly; runtime was the only affected package.)
- **CI audit gate now gates on high/critical severity (was: all severities).**
  The previous `"low": true` audit-ci config failed CI on any advisory of any
  severity unless hand-listed by GHSA id — an unwinnable treadmill against this
  tree's moderate/low transitive advisories, which are dominated by phantom
  (monaco vendors its own DOMPurify; the npm package is never executed) and
  no-clean-fix (opentelemetry/postcss/js-yaml/ai-sdk) advisories the npm DB
  re-mints faster than they can be listed. The gate now fails only on
  high/critical (currently 0); the accepted moderates are documented in
  `audit-ci.jsonc` with re-triage notes. Constant red CI that gets force-merged
  is a worse security signal than green CI that fails on what is actionable.
- **Removed dead GitHub links from the UI (the repository is private).** Every
  clickable link to the repo 404s, so the five user-facing GitHub links are
  gone: footer "GitHub" + "Security", the landing-page "Source", the final-CTA
  "View on GitHub", and the protocol-docs "Source on GitHub" (plus the imports
  that went unused). Non-clickable machine/SEO references (`sameAs`,
  `codeRepository`, the `Source repository` lines in `llms.txt`/`agents.md`) and
  the licensing/`security.txt` links are intentionally left for a separate pass.
- **Production sign-in: allow Clerk's custom Frontend API domain in the CSP.**
  Production Clerk runs on a custom domain (`clerk.llmworkbench.io`) that the
  `*.clerk.com` / `*.clerk.accounts.dev` wildcards do not match, so the strict
  production CSP blocked the browser from fetching Clerk's `/v1/environment` —
  which is what renders the social (GitHub/Google) buttons. `csp.ts` now derives
  the Clerk Frontend API host from `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and allows
  it in `connect-src`, `script-src`, and `frame-src` (covers dev instances and
  the prod custom domain alike). No effect when the key is unset.
- **Rate limiter recognizes Vercel's Upstash (`KV_*`) env names.** Vercel's
  "Upstash for Redis" Marketplace integration injects `KV_REST_API_URL` /
  `KV_REST_API_TOKEN`, not `UPSTASH_REDIS_REST_*`. The edge rate limiter now
  reads either scheme (native `UPSTASH_REDIS_REST_*` first, then the `KV_*`
  vars), so the limiter actually engages when Redis is provisioned through the
  integration instead of silently treating it as unconfigured.
- **Landing atmosphere no longer throws under `prefers-reduced-motion`.** `CosmosField`
  called `paintStatic()` from its initial `resize()` before that `const` arrow function was
  initialized (temporal dead zone), throwing a `ReferenceError` and leaving the
  reduced-motion fallback blank. The `ResizeObserver`/`resize()` setup now runs after the
  paint helpers are defined; behavior is otherwise unchanged.
- **Demo/run viewer no longer hangs on "Hydrating run…" when navigating between runs.**
  `RunDetailClient` is now keyed by `runId` at both call sites (`/runs/demo` and the
  authenticated `/runs/[runId]` viewer), so a client-side navigation to a new run
  remounts the component and re-hydrates cleanly instead of reusing stale state. Pinned
  by an e2e that navigates demo→demo via the header link.
- **Error-path hardening (runtime + MCP).** `cancelRunCascade` now logs
  nodes that refuse cancellation instead of silently skipping them;
  `materializeArtifact` JSON errors include the store ref and payload size;
  MCP `verify_run_integrity` / `validate_run_bundle` reject non-serializable
  bundles with a clean message and cap serialized input at 25 MiB.

### Security

- **Cleared new `minimatch` and `js-yaml` advisories.** The three scoped
  `minimatch` overrides move from `^11.0.5` to `^11.0.31` and the ESLint copies
  from 11.0.21 to 11.0.31, clearing moderate `GHSA-p9q2-3w37-w9wr` and
  `GHSA-69rp-mmxg-f33g` in development tooling. `brace-expansion` moves 5.0.12 →
  5.1.6 (override `^5.0.8` → `^5.1.6`), the version `minimatch` 11.0.31 asks for.
  Lockfile-only, `js-yaml` 4.3.2 → 4.3.3 and 3.15.2 → 3.15.3 clear high-severity
  `GHSA-2xrw-5p2q-h55j`, which had turned the audit gate red; the web app reads
  its own blog posts through the 3.x copy under `gray-matter`. The TypeDoc
  `minimatch` 10.x chain remains as documented in `audit-ci.jsonc`. (#349)

- **Patched development-only `minimatch` and `semver` copies.** Lockfile-only:
  `minimatch` 11.0.9 → 11.0.21 under `@eslint/config-array` and
  11.0.10 → 11.0.21 under `eslint` clear low-severity
  `GHSA-3924-r96c-gp9w`; four `semver` copies under `@babel/core`,
  `@babel/helper-compilation-targets`, `eslint-config-next` and
  `node-exports-info` move 6.3.1 → 6.3.2, clearing moderate
  `GHSA-rfgr-cjwv-66j6`. Both updates affect development tooling only. The
  TypeDoc `minimatch` 10.x chain remains as documented in `audit-ci.jsonc`.
  (#345)

- **Recorded the Next.js security update from 16.4.6 to 16.5.3.** Adopts the
  fixes released in 16.5.2 for high-severity `GHSA-4f2j-f7g9-g3gf`,
  `GHSA-rq6j-fh97-5944`, `GHSA-88fg-wmqf-r2vf`, `GHSA-8887-pcm3-cj28` and
  `GHSA-7v27-pfr2-q832`, and moderate `GHSA-v7pf-f7p7-pj9g`,
  `GHSA-v3w4-h9c5-whmh` and `GHSA-ccxq-p9j9-rxm5`. Shipped in a grouped
  update of 31 packages; the other notable update was Clerk (`@clerk/nextjs`)
  7.10.10 → 7.15.3. (#343)

- **Recorded the `hono` security update from 4.13.18 to 4.13.28.** The upstream
  advisory ranges include 4.13.18 and exclude 4.13.28 for high-severity
  `GHSA-mw99-gmf7-9h45`; moderate `GHSA-4g8q-x826-x59j`,
  `GHSA-j3r2-rrfw-mq2r`, `GHSA-35wx-x9pq-979x`, `GHSA-w7f3-43qv-6mx9`,
  `GHSA-wc4m-2pcm-27j4`, `GHSA-c3fr-c59r-vjqg`, `GHSA-586x-c76g-h528`,
  `GHSA-656w-x92q-369m` and `GHSA-mhwf-w6q6-q58w`; and low-severity
  `GHSA-fchq-xxfc-3c5m`. `hono` is a dependency of `@modelcontextprotocol/sdk`
  and a peer dependency of `@hono/node-server`. (#335)

- **Removed the email renderer dependency and its two high-severity advisories.**
  A local renderer preserves byte-identical run-completion HTML, removes the
  vulnerable transitive chain, and empties the audit allowlist. (#338)

- **Accepted two unreachable `domutils` advisories (2026-12-24) and retired the withdrawn `picomatch` entry.**
  Allowlisted `GHSA-42h4-gpjh-8xhf` (`removeSubsets()` CPU use) and
  `GHSA-67qx-9g9r-35qr` (`getFeed()` memory growth) in the production
  email-rendering chain. Neither vulnerable function is called, and no
  compatible patched chain exists; the dated exception records runnable
  REVISIT checks and the conditions that void it. Removed `GHSA-fc5q-39xc-vjpf`,
  withdrawn upstream on 2026-11-18. The high/critical threshold is unchanged. (#337)

- **Noted a second dev-only `minimatch` advisory (2026-12-03).** The informational
  TypeDoc note in `audit-ci.jsonc` now also names `GHSA-c859-jr93-m5j4`
  (moderate; `minimatch.escape()`; affects 7.4.0 to 11.0.7, fixed only in 11.0.8).
  It sits in the same chain as `GHSA-g3hv-75wg-m249`: TypeDoc 0.28.20 requires
  `minimatch ^10.2.5`, and minimatch 11 breaks `docs:api`. The Dependabot alert
  was dismissed as tolerable risk. The gate and the allowlist are unchanged.

- **Accepted one dev-only `picomatch` advisory (2026-11-18).** Allowlisted
  `GHSA-fc5q-39xc-vjpf`, a high-severity ReDoS advisory affecting development
  tooling. `npm audit --omit=dev` reports zero vulnerabilities and
  `npm ls picomatch --omit=dev` is empty. The latest release is `4.0.7` and no
  patched version exists. The exception includes a runnable REVISIT check.

- **Retired the withdrawn `braces` advisory allowlist entry.** GitHub withdrew
  `GHSA-vfj7-8cjw-p6xm` on 2026-10-23. The allowlist is empty, and the
  high/critical threshold and exception policy are unchanged. `braces@3.0.3`
  remains dev-only via Changesets and the Next.js ESLint config chain
  (`npm ls braces --omit=dev` is empty). (#301)

- **Cleared all six moderate production npm audit findings.** Removed the global
  `minimatch` override and scoped `minimatch` 11 to ESLint and typescript-eslint
  consumers and `glob` 14 to Sentry’s bundler plugins (the `glob` override was
  removed with the Sentry integration in #297). The lockfile refresh moved
  Sentry packages including `@sentry/nextjs` from 11.9.0 to 11.11.0,
  `@hono/node-server` from 2.1.1 to 2.1.6, and `@react-email/render` from 2.1.1
  to 2.2.0. The full audit retains three moderate findings in the dev-only
  TypeDoc chain and four low findings in the React Email chain. (#293)

- **Refreshed the lockfile to clear audit-gate advisories (2026-10-27).** Lockfile-only: `next` 16.4.0 → 16.4.3
  clears critical `GHSA-2464-fhr4-w9xw` and `GHSA-673q-mjm6-r5xr`, and high `GHSA-p3m5-59mp-jv5r`;
  `body-parser` 1.20.8 → 1.20.9 and nested 2.3.0 → 2.4.0 clear high `GHSA-27r3-jxmh-p828`;
  `markdown-it` 14.3.2 → 14.3.3 clears high `GHSA-gfr2-rv44-r23c`; `undici` 7.30.0 → 7.30.1 and
  jsdom's nested 8.11.2 → 8.12.3 clear high `GHSA-xjj6-f33q-929c`. The `puppeteer-core` 25.12.0 → 25.16.0
  and `chromium-bidi` 17.0.2 → 157.0.8090-0 updates remove nested `zod` 3.25.76 in favor of the existing
  root `zod` 4.6.6, clearing high `GHSA-mrhx-c7xc-m3w5`. (#282)

- **Refreshed the lockfile for `sharp` (2026-10-06).** Lockfile-only: `sharp`
  and its platform packages 0.35.4 → 0.35.5, bundled libvips 1.3.3 → 1.3.4;
  clears high `GHSA-wq5f-xc86-pv6w`. (#256)

- **Refreshed the lockfile for `proxy-addr` and `source-map-js` (2026-10-06).**
  Lockfile-only: `proxy-addr` 2.0.7 → 2.0.8 clears critical `GHSA-jqcg-44mw-7w3h`;
  `source-map-js` 1.2.1 → 1.2.2 clears high `GHSA-68fv-2mgg-jv7q`. (#253)

- **Accepted one dev-only `braces` advisory (2026-10-04).** Allowlisted
  `GHSA-vfj7-8cjw-p6xm`, a high-severity stack-exhaustion DoS reachable through
  Changesets and Next.js ESLint tooling; `npm ls braces --omit=dev` is empty.
  `braces@3.0.3` is the latest release and no patched version exists. The dated
  exception includes a runnable REVISIT check, and `SECURITY.md` reflects the
  single entry. Dependencies, lockfile, severity threshold and gate are unchanged.
  (#240)

- **Refreshed the lockfile to clear seven high/critical advisories (2026-10-04).** Lockfile-only:
  `next` 16.3.5 → 16.3.8 (`GHSA-vcvr-r3jv-pc5j`), `brace-expansion` 5.0.9 → 5.0.12 (`GHSA-6j4f-fj2g-mc7p`, `GHSA-qhr7-859c-m2p7`), and `fast-uri` 3.1.6 → 3.1.8 (`GHSA-58mr-gqgx-xq4g`, `GHSA-qw65-cvwx-89v3`);
  `undici` 7.29.0 → 7.30.0 (`GHSA-rfgv-xxqx-mfg5`, `GHSA-w293-vg96-wgc3`). Also moved `ip-address` 10.5.0 → 10.7.3 and `markdown-it` 14.3.0 → 14.3.2. (#235)

- **Scoped run writes to the caller's tenant (GHSA-63qm-whww-m2cf).** Saves previously upserted by run id alone, so an authenticated caller who knew another tenant's run id could overwrite that run through `PUT /api/runs/{runId}`. Saves now update only the caller's own row, insert new runs, and reject a run id owned by another tenant with `409`. MCP tools, `/api/llm` and the published npm packages were not affected.
- Set the CI workflow token to `contents: read` (the repository default is write), closing CodeQL #1. A root `qs` override clears GHSA-x5fp-wj9c-mxmx, GHSA-4mjr-xmp4-gh2g and GHSA-q8mj-m7cp-5q26 in `examples/run-repo-server`; the only lockfile change removes nested `qs@6.14.2`, and the example's behaviour is unchanged (#210).
- Fixed a `__proto__` segment in a redaction path that could write to `Object.prototype` or swap the exported clone's prototype. Paths are host-registered via `exportRedactPaths`; own `__proto__` data keys are still redacted. This fix closes CodeQL #6 (#208).
- Escaped generated HTML attributes from Markdown fence language tags, headings, and link URLs, escaped backslashes in RSS source link titles, and prevented JSON-LD values from terminating script elements. CSP limited script execution but did not prevent attribute or HTML injection; this fix closes CodeQL #8, #9, and #11 (#207).
- **Refreshed `package-lock.json` to clear critical/high advisories (#200,
  merged 2026-09-10).** Lockfile-only: `next` 16.3.2 → 16.3.4 clears critical
  `GHSA-p293-qw3h-jr36` and `GHSA-2xp9-vwfh-vxw4` (fixed in 16.3.3);
  `sharp` 0.35.3 → 0.35.4 clears high `GHSA-rgj7-g3m4-5g8c`; `js-yaml`
  4.3.1 → 4.3.2 and both nested 3.15.1 → 3.15.2 clear high
  `GHSA-2883-xcg3-v3hh`. There were 48 version changes, including collateral
  downgrades: `monaco-editor` 0.56.0 → 0.53.0 removed npm `dompurify`, and
  `examples/run-repo-server`'s `express` moved 4.22.2 → 4.22.1.
  Audit: 1 critical / 2 high / 6 moderate / 1 low → 0 critical / 0 high /
  1 moderate / 0 low.

- **Refreshed `package-lock.json` to clear two high Browserslist advisories
  (#191, merged 2026-09-01).** Lockfile-only: `browserslist` 4.28.6 → 4.28.8
  clears `GHSA-c83g-rgw3-j3cx` and `GHSA-73wf-gq98-2v4g` (fixed in 4.28.7).
  Also moved `baseline-browser-mapping` 2.10.43 → 2.11.20, `caniuse-lite`
  1.0.30001806 → 1.0.30001810, `electron-to-chromium` 1.5.392 → 1.5.419,
  `node-releases` 2.0.51 → 2.0.54 and `update-browserslist-db` 1.2.3 → 1.3.2.

- **Refreshed `package-lock.json` to clear six high-severity advisories that had
  deadlocked CI since 2026-08-03.** The audit gate went red on `brace-expansion`
  (`GHSA-rgw5-rvv9-x895`), `fast-uri` (`GHSA-7p8r-x3mc-p8w7`), `ip-address`
  (three advisories), `js-yaml` (`GHSA-5p4m-2wfm-xmqj`), `nanoid`
  (`GHSA-2v37-7h3g-55p8`), and `undici` (five advisories), which blocked every
  open PR — including three weekly blog posts and the Dependabot PRs that
  carried these exact fixes. Lockfile-only: the existing `overrides` ranges
  (`brace-expansion@^5.0.8`, `fast-uri@^3.1.4`, `gray-matter`/`read-yaml-file`
  pinning `js-yaml@^3.15.0`) already permitted the patched releases, so no
  manifest change was needed — only a stale lockfile. Resolves
  `brace-expansion` 5.0.8 → 5.0.9, `fast-uri` 3.1.4 → 3.1.6, `js-yaml`
  4.3.0 → 4.3.1 (and both nested 3.15.0 → 3.15.1), `ip-address` 10.2.0 → 10.5.0,
  `nanoid` 3.3.16 → 3.3.18, and `undici` 7.28.0 → 7.29.0. All patch/minor, no
  majors. `npm audit` drops from 6 high / 4 moderate to 0 high / 0 critical.

- **Retired the final high-severity audit allowlist entry.** A root
  `minimatch@^10.2.5` override moves ESLint and all three current
  `eslint-config-next` plugin chains off `minimatch@3`, clearing
  `GHSA-mh99-v99m-4gvg`. The allowlist is now empty (superseded 2026-10-04 by a single `braces` entry; see the "Accepted one dev-only `braces` advisory" Security entry above); the
  `brace-expansion@^5.0.8` override remains as an explicit security floor.
- **Verified root overrides against Next.js's pinned transitives and fixed four
  advisories.** A clean resolution moved Next.js's exact `postcss@8.4.31` pin
  to the deduplicated root `postcss@8.5.23` and its optional sharp dependency
  to `sharp@0.35.3`, fixing `GHSA-6g55-p6wh-862q`,
  `GHSA-r28c-9q8g-f849`, `GHSA-qx2v-qp2m-jg93`, and
  `GHSA-f88m-g3jw-g9cj`. The earlier claim that root overrides do not
  propagate into workspace transitives was inaccurate: these dependencies
  remained vulnerable because no postcss or sharp override had been attempted,
  not because the root override mechanism could not reach them. One high
  advisory remains allowlisted: `GHSA-mh99-v99m-4gvg` in the ESLint 9 tooling
  chain, pending the deferred ESLint 10 upgrade.
- **Cleared the fixable high-severity advisories blocking the CI audit gate.**
  Bumped `next` from 16.2.10 to 16.2.12 (and aligned `eslint-config-next`),
  clearing four high and five moderate advisories covering App Router
  middleware/proxy bypass, Server Actions and rewrites SSRF, and Server Actions
  DoS. Root overrides now resolve `brace-expansion` to 5.0.8 across compatible
  modern dev-tooling chains and `fast-uri` to 3.1.4 through runtime's `ajv`;
  ESLint 9's `minimatch@3` retains its compatible brace-expansion 1.x API.
  Four high advisories remain explicitly allowlisted with dated revisit
  conditions: that dev-only brace-expansion advisory pending the deferred
  ESLint 10 upgrade, two in the `postcss@8.4.31` version pinned exactly by
  Next.js, which processes only first-party CSS at build time, and one in
  Next.js's optional `sharp@0.34.5`, which is unreachable because the app uses
  neither `next/image` nor an images configuration.
- **Bumped `@sentry/nextjs` from 10.50 to 10.58.** Clears the
  `@sentry/node` plus `@opentelemetry/*` moderate advisory cascade (about 17
  advisories) without a major upgrade. Deferred, documented moderate/low
  advisories remain for `postcss` via Next.js (build-time, trusted project CSS),
  `dompurify` via Monaco (constrained client use), and `js-yaml` via
  `gray-matter@4` (`gray-matter` pins `js-yaml@^3` and uses `safeLoad`, which
  `js-yaml@4` removed; inputs are trusted blog front matter / dev-only
  changesets). Root overrides do not propagate to these workspace transitives,
  and the CI high/critical audit gate remains green.


- **Refreshed the dependency audit baseline.** A batch of newly-published
  advisories had turned the `audit:check` gate red (blocking all PRs). `npm audit
  fix` patched three with non-breaking fixes — `@babel/core` arbitrary file read
  (GHSA-4x5r-pxfx-6jf8), `form-data` CRLF injection (GHSA-hmw2-7cc7-3qxx), and
  `ws` DoS (GHSA-96hv-2xvq-fx4p) — lockfile-only, no major bumps. One new no-fix
  advisory was allowlisted with rationale: `js-yaml` (GHSA-h67p-54hq-rp68), a
  quadratic-DoS reachable only through build-time `gray-matter` front-matter
  parsing of our own content (fix needs the breaking `gray-matter@2`). The
  existing DOMPurify/`@ai-sdk`/`postcss` allowlist entries are unchanged.
- **Production CSP no longer needs `'unsafe-eval'`.** The run-detail client now
  registers demo and scenario schemas with build-time Ajv standalone validators
  and a coverage guard that fails loudly if any client schema is missing its
  precompiled validator. Production nonce CSP removes `'unsafe-eval'`,
  superseding the earlier Ajv eval hotfix; development and no-nonce response
  paths keep it for Turbopack HMR / legacy compatibility.
- **CI audit gate now reads clean via an allowlisted `audit-ci` gate.** Added the
  `audit-ci` dev dependency + `audit-ci.jsonc`, an `npm run audit:check` script, and
  replaced the prod-high `npm audit` CI step with `npm run audit:check`. The gate fails
  on ANY advisory of low severity or higher that is not explicitly allowlisted **by GHSA
  id**; the 10 current no-fix advisories are allowlisted with documented revisit triggers
  — `@ai-sdk/provider-utils` (1 low, GHSA-866g-f22w-33x8; needs ai@6), `dompurify`
  (8 moderate; Monaco vendors its own copy, needs monaco > 0.55.1), and `postcss`
  (1 moderate, GHSA-qx2v-qp2m-jg93; via Next.js). A new, non-allowlisted advisory at any
  severity now breaks CI. Note: bare `npm audit` still lists these 9 packages (npm has no
  native suppression) — only the project gate (`npm run audit:check`) reads clean. No
  runtime source changed.
- **Moderate advisory cleanup (uuid via Resend; dompurify investigated & deferred).**
  Bumping `resend` `^6.12.2`→`^6.12.4` removes the `svix`→`uuid@10.0.0` subtree
  entirely — Resend replaced Svix with `standardwebhooks` at 6.12.3+ — clearing the
  uuid buffer-bounds advisory (GHSA-w5hq-g745-h8pq). The eight moderate `dompurify`
  advisories were investigated and **deferred**: `monaco-editor@0.55.1` (the latest)
  vendors its own DOMPurify at `esm/vs/base/browser/dompurify/dompurify.js` and imports
  that, not the `dompurify` npm package — Monaco is the only package that declares
  `dompurify` and it never imports it, so the npm-level finding is a phantom. A
  `dompurify` override neither resolves (npm keeps `3.2.7` as `invalid … overridden`)
  nor would change the code Monaco ships, and `0.55.1` is the latest release, so the
  finding is tracked for a future Monaco bump rather than papered over. Dev-inclusive
  and production high audit gates stay at exit 0 (the esbuild 0.28.1 override is
  untouched); residual `npm audit` drops 12 → 9 (3 low `@ai-sdk`, 6 moderate including
  the deferred `dompurify` and `postcss` chains). No runtime source changed.
- **Esbuild advisory remediation.** A single root Vite child override forces
  esbuild to 0.28.1, clearing six high advisories
  (GHSA-gv7w-rqvm-qjhr, GHSA-g7r4-m6w7-qqqr): esbuild plus Vite, Vitest,
  vite-node, `@vitest/mocker`, and `@vitejs/plugin-react` entries flagged
  only transitively through esbuild. `job-search-demo` moves to Vite 8 and
  `@vitejs/plugin-react` 6 so its build supports the fixed esbuild path.
  Exposure is dev/build-only, production was already clean, and no runtime
  package majors were upgraded.
- **Production CSP script hardening.** `script-src` now uses a per-request
  nonce with `'strict-dynamic'` for production-rendered pages, and
  `'unsafe-eval'` is removed from the effective production script policy.
  `'unsafe-inline'` and script host sources remain only as CSP2 fallbacks that
  nonce-supporting browsers ignore. Development keeps the permissive script
  policy for Turbopack HMR. `style-src 'unsafe-inline'` is unchanged and
  accepted for now because Monaco, React Flow, and theme inline styles depend
  on it.
- **Production CSP Ajv eval hotfix.** Corrected the nonce policy to retain
  `'unsafe-eval'` because Ajv compiles schema validators in the browser via
  `new Function`. This was discovered as a production EvalError on
  `/runs/demo` after #17; nonce + `'strict-dynamic'` inline-injection
  protection is unaffected. Removal is tracked behind an Ajv standalone
  precompilation slice.
- **Production-scope dependency audit gate.** CI now runs
  `npm audit --omit=dev --audit-level=high`, so the gate covers
  shippable dependency exposure while dev-toolchain-only esbuild/vite/vitest
  majors remain tracked in a scoped dependency-upgrade slice. A non-force
  `npm audit fix` updated only `package-lock.json`; current registry metadata
  still reports non-gating moderate `dompurify` / `uuid` findings through the
  locked Monaco/Resend transitive paths, so those remain follow-up items.
- **Dependency advisory remediation (lockfile-only).** `npm audit fix`
  cleared the high/critical audit gate from the 21-vulnerability baseline
  (1 critical, 4 high), including the Next.js middleware/proxy bypass
  (GHSA-26hh-7cqf-hhc6) and the Vitest UI arbitrary-file-read
  (GHSA-5xrq-8626-4rwp). No `package.json` ranges changed; no major
  versions changed. `npm audit` now reports 12 residual moderate/low
  findings for follow-up dependency slices.
- **Rate limiting fails closed in production.** When Upstash Redis is not
  configured, `/api/*` routes (except `/api/health`) now return `503` in
  production instead of silently running unlimited. Deliberate opt-out via
  `RATE_LIMIT_ALLOW_UNCONFIGURED=1`. `X-Frame-Options` tightened
  `SAMEORIGIN` → `DENY` to match the CSP's `frame-ancestors 'none'`.

## 0.2.0 — 2026-04-27

The first internal release containing the runtime, UI, AI SDK adapter,
and the `apps/web` reference deployment. The runtime adds
hierarchical tracing, agent-of-agents supervision, externalizable
artifact payloads, and a Vercel AI SDK v5 adapter; the UI gets a scoped
CSS rebuild with accessible reordering and a workflow graph; and a real
hosted reference deployment ships under `apps/web`.

### Added

- **`@llm-workbench/ai-sdk`** — new package wrapping Vercel AI SDK v5
  (`tracedGenerateText`, `tracedStreamText`, `tracedGenerateObject`,
  `tracedStreamObject`, `traceTools`, plus `costFromGatewayMetadata`)
  that automatically emits correlated `model_io` and `tool_call` trace
  events for every model call and tool invocation.
- **Hierarchical tracing (Trace 2.0).** New `span_started` / `span_ended`
  trace events for nested units of work and a `WorkbenchSession.span()`
  / `beginSpan()` helper that handles duration, status, and error capture
  automatically. New `traceEventsToOtelSpans()` exporter maps the trace
  to OpenTelemetry GenAI semantic conventions (OTLP-shaped spans) so
  hosts can ship to Datadog, Honeycomb, Tempo, etc. without re-deriving
  their event model.
- **Agent-of-agents supervision.** `RunContextRef` now accepts a plural
  `parentRunIds: string[]` alongside the legacy singular `parentRunId`
  (with a refinement enforcing `parentRunIds[0] === parentRunId` when
  both are set). `getParentRunIds(ctx)` normalizes the two shapes.
  `buildAgentChildStartInput({ parents, workflow, ... })` constructs a
  child run with multiple supervising parents. `WorkbenchRuntime` gains
  `runChildrenOf(parentRunId)` and `cancelRunCascade(rootRunId, opts)`
  for breadth-first cancellation that propagates through terminal
  nodes to their descendants.
- **Externalizable artifact storage.** `ArtifactPointer` adds
  `payloadHash` (lowercase 64-hex SHA-256, preferred over the
  deprecated `sha256` alias). New `ArtifactStore` interface, reference
  `MemoryArtifactStore`, and helpers `encodeArtifactPayloadBytes` /
  `sha256Hex`. `WorkbenchRuntime` accepts `artifactStore?` and
  `artifactExternalizationThresholdBytes` (default 256 KB).
  `WorkbenchSession.writeArtifactAsync({...})` encodes → hashes →
  measures → routes payloads above the threshold to the configured
  store, stripping `data` from the in-memory state.
  `materializeArtifact(key)` resolves inline-or-external transparently
  and verifies hash on fetch.
- **Run bundle migration framework.** `migrateRunBundle()`,
  `registerRunBundleMigration()`, and `listRunBundleMigrations()` let
  hosts evolve `protocolVersion` over time without invalidating
  outstanding bundles. `parseRunBundleJson({ migrate: true })` (default)
  upgrades inputs to the current `WORKBENCH_PROTOCOL_VERSION` before
  validation. New `UNSUPPORTED_PROTOCOL_VERSION` error code.
- **JSON Patch validation.** New `JsonPatchOpSchema` (Zod discriminated
  union enforcing RFC 6902 strictly), wired into `artifact_patch` trace
  events and `WorkbenchSession.patchArtifact`.
- **`@llm-workbench/web` (apps/web).** New Next.js 16 reference
  deployment showing how to run the runtime against real infrastructure
  — Supabase Postgres for `RunRepository`, Clerk for auth, Vercel AI
  Gateway for model calls, AI SDK v5 streaming. Includes a server-side
  `RunRepository` adapter, job-search workflow, and a saved-runs browser.
- **Headless agentic surface (apps/web).** Static
  [`/llms.txt`](https://llmstxt.org/), `/llms-full.txt`, `/agents.md`,
  `/robots.txt`, and `/sitemap.xml`; an OpenAPI 3.1 document at
  `/api/openapi.json`; an MCP server at `/api/mcp` advertised via
  `/.well-known/mcp.json`; a public read-only demo run at
  `/runs/demo`. Run API responses include
  `Link: </api/openapi.json>; rel="describedby"`.
- **`WorkflowGraph`.** New default-export React component (`@llm-workbench/ui`)
  that renders `workflowSnapshot` + `stepStatus` with `@xyflow/react`
  laid out by `dagre` and stays in sync with the live run via
  `useWorkbenchRunRevision`.
- **`MonacoArtifactEditor`.** New optional, lazy-loaded component for
  rich JSON artifact viewing/editing, opted in via `WorkbenchShell`'s
  new `useMonacoEditor` prop.

### Changed

- **`WorkbenchShell` — modernized UI.** All CSS classes scoped under a
  `.lwb-root` container with `lwb-` prefixes (was `wb__`), all variables
  under `--lwb-*`. Rule reordering rebuilt on `@dnd-kit/core` +
  `@dnd-kit/sortable` for full keyboard accessibility. Trace event list
  switches to `react-virtuoso` virtualization above 100 events with an
  auto-scroll toggle. Artifact panel can opt into `MonacoArtifactEditor`.
  No public-API breakage; the existing `WorkbenchShell` props still work.
- **`stableStringify` hardening.** Now rejects `undefined` values inside
  arrays, functions, symbols, and cyclic structures with explicit
  `WorkbenchError("INVALID_INPUT")` instead of producing inconsistent
  output. Used wherever bundle integrity hashing happens.
- **`WorkbenchSession.failStep`.** Accepts a new `failFast?: boolean`
  option that transitions the run to `failed` and marks the trace error
  fatal in one step (previously two calls).
- **`WorkbenchSession.buildUserExportBundle`.** New
  `keepMetadata?: boolean` option (default `false`); previous behavior
  was unconditionally to drop `run.metadata`.
- **`inferEngineFromTrace` strictness.** `step_started`,
  `step_completed`, and `human_gate_resolved` trace events that
  reference unknown step ids now throw
  `WorkbenchError("UNKNOWN_STEP")` instead of silently being skipped.
- **Reference HTTP server hardening.** `examples/run-repo-server`
  enforces a 25 MB body limit, a 1 000-run in-memory cap, structural
  validation of `RunStoreState` payloads on `PUT`, strict JSON parsing,
  and consistent error responses. The file now opens with explicit
  `SECURITY` warnings against production use.
- **Job-search demo CSS.** Migrated from `wb__*` to `lwb-*` class names.

### Deprecated

- `ArtifactPointer.sha256` — kept as an alias for back-compat. New
  pointers should set `payloadHash`; readers should prefer
  `getArtifactPayloadHash(pointer)`.
- `RunContextRef.parentRunId` (singular) — kept for back-compat. New
  code should set `parentRunIds: string[]` and read via
  `getParentRunIds(ctx)`.

## 0.1.0 — 2026-04-27

Initial monorepo: runtime (protocol, runtime, schema registry,
persistence ports, bundle import/export with integrity), UI shell, and
React adapters. Job-search demo and reference HTTP run repo server.
