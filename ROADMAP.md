# `llm-workbench` Roadmap

This is an open-source project (MIT-licensed, public since 2026-06-16). For
current scope, non-goals, and the authoritative spec, see
[`PROJECT.md`](PROJECT.md#non-goals).

**How work is tracked.** Shipped work lives in [`CHANGELOG.md`](CHANGELOG.md) and
[GitHub Releases](https://github.com/roymcfarland/llm-workbench/releases).
Individual actionable items are
[GitHub Issues](https://github.com/roymcfarland/llm-workbench/issues).
This file records the *standing priorities and policies* that outlive any single
issue — the context a new contributor (or agent) needs before picking something up.
Feature requests and bug reports are welcome; see
[`CONTRIBUTING.md`](CONTRIBUTING.md).

## Current priorities

### Marketing-page performance
Largest Contentful Paint on `/` is ~6.3s against Google's 2.5s "good" threshold.
Two changes already landed (Clerk no longer loads for anonymous visitors;
reduced-motion visitors skip the three.js hero), taking LCP from 9.4s.

The remaining opportunity is measured but not scoped: stubbing the marketing
client islands entirely is worth **−2.80s LCP / −507KB**, so the ceiling is real.
The two candidates are React Flow (~277KB, rendered non-interactively in the hero)
and the three.js post-processing pass (~58KB transferred).

**Do not scope another lazy-load or deferral slice.** Three separate experiments
established that deferring moves zero bytes and roughly zero LCP; only *removing*
bytes helps. Both remaining levers trade visual quality for speed, so they need a
product decision, not just an implementation.

### Search indexing
Sitemap hygiene shipped and the sitemap has been resubmitted. Blog topic pages
with fewer than three posts (`MIN_POSTS_FOR_INDEXED_TAG`) now render
`noindex, follow` and are left out of the sitemap (#320), and the IndexNow key
is published (#319). Next: watch the Search Console "Crawled - currently not
indexed" count.

## Standing policy: dependency upgrades

Patch and minor updates are routine — merge them once CI is green.

**A major upgrade must justify itself.** Acceptable drivers are a security
advisory, an end-of-life or unsupported upstream, or unblocking another upgrade.
Currency alone is not a reason: a major with no driver trades a cosmetic version
number for real regression risk.

Majors that have been evaluated and declined keep their reasoning here so the
decision is not re-litigated each time Dependabot reopens them:

- **`@types/node` beyond the engine floor.** These types should track the
  *lowest* supported runtime. The floor in [`package.json`](package.json) is
  Node 22, so `^22.x` is correct;
  a newer major would type APIs that do not exist on a runtime CI actually tests
  against. Revisit when the engine floor moves. Enforced by a `@types/node >=23.0.0` ignore entry in `.github/dependabot.yml`; remove it together with this note when the floor moves.
- **TypeScript 6.1 and newer.** `typescript-eslint` 8.72.x requires TypeScript
  below 6.1.0. TypeScript 7 also requires a compiler migration. `typedoc` caps
  below it, and `packages/ai-sdk/scripts/typecheck-ai5.mjs` still writes
  `baseUrl`. The `typescript >=6.1.0` ignore in `.github/dependabot.yml` keeps
  6.0.x patches eligible. Remove it when `typescript-eslint` supports TypeScript
  6.1+/7 and the script no longer writes `baseUrl`.
- **Express 5.** No advisory; confined to a private example workspace with no
  tests and no CI coverage, so there would be nothing to verify the upgrade
  against.

- **Changesets v3 (`@changesets/cli` 3 with `changesets/action` v2).** No advisory; CLI 2.x (`maintenance-v2`)
  and action v1 are maintained. The two must move together — action v2 targets Changesets v3, renames the
  `version`/`publish` inputs `release.yml` passes, and v3 stops versioning private packages and exits non-zero
  when there are no changesets. CI never runs `release.yml`, so this needs one PR verified by a real release run.
  Declined 2026-09-12 (#178, #189).

Declined majors outside the explicit ignores in
[`.github/dependabot.yml`](.github/dependabot.yml) are closed without
`@dependabot ignore` directives and can resurface in future update runs.

## Parked

Not scheduled, but recorded so the reasoning is not lost:

- **Signed-in end-to-end tests against a real Clerk runtime.**
  [Issue #160](https://github.com/roymcfarland/llm-workbench/issues/160), closed as not planned. #212 added unit
  coverage of the tenant boundary — `requireTenant`, signed-out 401s on the runs and llm APIs, and `tenant_id`
  filtering. The `/runs` page's inline query and live Clerk sessions stay uncovered; they would need a Clerk
  development instance and a test user provisioned as CI and Dependabot secrets. Revisit with a future
  `@clerk/nextjs` major or an auth-flow change.
- **CDN-cacheable marketing responses.** Every marketing page currently returns
  `cache-control: private, no-store` because Clerk in `proxy.ts` and a per-request
  CSP nonce run on the page routes matched by the proxy (excluding `_next`, dotted paths and `/api/health`). Measured cost is small (~200ms), and the change
  touches a security control.
- **Override cleanup.** As of 2026-10-27, root `overrides` retain security floors:
  `postcss@^8.5.23` floors at Next.js's exact `8.5.23` pin while the tree resolves
  a newer 8.5.x; the `sharp@^0.35.3` override floor trails Next.js's current
  `^0.35.5` requirement. Whether to retain or remove these overrides
  remains an open decision, not a tidy-up.
- **ESLint compatibility pins.** PR #293 replaced the global `minimatch`
  override with `minimatch@^11.0.5` overrides scoped to
  `@typescript-eslint/typescript-estree`, `@eslint/config-array` and `eslint`
  (#293 also added a `glob@^14.0.4` override scoped to `@sentry/bundler-plugins`;
  it was removed together with the Sentry integration in #297).
  The import, jsx-a11y and react plugin chains in `eslint-config-next`
  resolve `minimatch@3.1.5`. The parser and React-version settings in
  `apps/web/eslint.config.mjs` work around missing ESLint 10 support; revisit when the plugins update.
- **`domutils` audit allowlist entries (GHSA-42h4-gpjh-8xhf and GHSA-67qx-9g9r-35qr).**
  Accepted 2026-12-24 as class 3 UNREACHABLE in the production email-rendering
  chain. REVISIT: run `npm view @react-email/render@latest dependencies.html-to-text`,
  `npm view html-to-text@latest dependencies.htmlparser2` and `npm ls domutils`.
  Remove both entries from `audit-ci.jsonc` once a compatible chain resolves
  `domutils` to 4.1.0 or later, then run `node scripts/audit-gate.mjs --mode=gate`.
  Any use of `plainText`, `toPlainText`, `parseFeed` or `getFeed`, or parsing
  untrusted HTML or feeds through this chain, voids the exception.
- Larger file-size splits.
