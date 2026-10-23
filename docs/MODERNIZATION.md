# Modernization Plan

Status: **planning** · Target release: **2.0.0** (breaking) · Last reviewed: 2026-10-17

This document tracks the work to bring `jest-express` up to date after several years of inactivity: toolchain, Express 5 support, test-runner independence, typing fixes, and the open issue backlog. Check items off as they land.

---

## 1. Goals

1. **Runner-agnostic mocks.** Work with Vitest (primary), Jest, or any runner that has a `fn()`-style mock factory.
2. **Real Express types.** Mock `req`/`res`/`next` must be assignable to `express.Request`, `express.Response`, and `express.NextFunction` without casts.
3. **Express 5 first.** Follow the Express 5 API, and keep Express 4 type compatibility only where it costs little.
4. **Modern, low-maintenance toolchain.** pnpm, Vitest, Biome, tsdown, GitHub Actions with OIDC publishing.
5. **Docs built on recipes,** not a 1,000-line API dump.

## 2. Decisions

| Topic | Decision | Notes |
|---|---|---|
| Package manager | **pnpm** | Pin with the `packageManager` field and corepack. |
| Test runner (this repo) | **Vitest** | Replaces Jest, ts-jest and babel. |
| Lint + format | **Biome** | Replaces ESLint 8, Airbnb configs and typescript-eslint. |
| Build | **tsdown** (fallback: tsup) | Dual ESM + CJS output with `.d.ts`, plus an `exports` map. |
| Mock function source | **User-supplied via a setup file** | See §3. No global `jest` access anywhere in `src/`. |
| Package name | **Rename (TBD)** | `express-mock` is **taken** on npm (v0.3.0, 2022) and `mock-express` is taken too. See §9. |
| Scope of emulation | **Unit-level mocks only** | No full `http` or `EventEmitter` emulation. Point to `supertest` for integration tests. |

## 3. Design: pluggable mock factory

Today every source file does `declare const jest: any` and calls the global `jest.fn()`. That breaks outside Jest (#291) and blocks Vitest. In 2.0, the library receives a mock factory once, in the runner's setup file.

```ts
// vitest.setup.ts  (referenced from vitest.config.ts → test.setupFiles)
import { vi } from 'vitest';
import { configure } from '<pkg>';

configure({ fn: vi.fn });
```

```ts
// jest.setup.ts  (referenced from jest.config → setupFiles)
import { configure } from '<pkg>';

configure({ fn: jest.fn });
```

Optional zero-config entry points can do the same thing as a side effect:

```ts
// vitest.config.ts
test: { setupFiles: ['<pkg>/vitest'] }
```

Behaviour:

- `configure({ fn })` stores the factory in module state. Every mock is created lazily, when `createRequest()`, `createResponse()`, `express()` and so on are called, never at import time. Express's own module-level helpers (`express.json` etc.) must be created lazily too.
- **Fallback:** if `configure` was never called, try `globalThis.vi?.fn`, then `globalThis.jest?.fn`. If neither exists, throw a clear error that explains how to set it up.
- **Types:** expose a minimal structural `MockFn` interface (`mock.calls`, `mockClear`, `mockReset`, `mockImplementation`, `mockReturnValue`, …), which both `vi.fn` and `jest.fn` satisfy. Users who want runner-specific types can wrap with `vi.mocked()` or `jest.mocked()`.
- **Resetting:** `resetMocked()` must not wipe the default implementations. Use `mockClear()`, then re-apply the defaults. See bug B3.
- **No shared singletons:** each `express()` app and each `createRequest()`/`createResponse()` call gets its own `next` and its own mocks.

Mocking the real module stays a one-liner:

```ts
vi.mock('express', async () => (await import('<pkg>')).default);
```

## 4. Current state audit

Snapshot taken before any changes:

- **Last release:** v1.12.0, published April 2020. Dependabot merges in 2023 never triggered a release, because `chore:` commits don't release under semantic-release.
- **Tests:** 327 passing on Jest 29 with ts-jest. The ts-jest `globals` config is deprecated.
- **`npm audit`:** clean.
- **Repo location:** moved from `jameswlane/jest-express` to `jest-express/jest-express`. `package.json` still points `repository`, `bugs` and `homepage` at the old URL.
- **Dead or broken config:**
  - `verify` script calls the non-existent scripts `verify:tscheck` and `tslint`.
  - `precommit`/`commitmsg` scripts rely on the removed husky v0 and `opt-cli`.
  - `.npmignore` references `.travis.yml` and `tslint.json`.
  - `babel-core@6` and `faker@6.6.6` (the sabotaged release) are in devDependencies.
  - `jest-node-http` is a runtime **dependency** that is never imported. It is left over from the abandoned PR #203.
  - `tsconfig.json` includes a `./typings` folder that doesn't exist, and targets ES2015/`lib: es6`.
  - CI runs Node 18 (EOL) with `actions/*@v3` and publishes with a long-lived `NODE_AUTH_TOKEN`.

## 5. Confirmed bugs

| ID | Bug | Where | Related |
|---|---|---|---|
| B1 | Built `lib/index.d.ts` is `export {};`, so TS users get no types from the main entry point. Caused by `exports = module.exports = …` in `src/index.ts`. | `src/index.ts` | #167 |
| B2 | `Request`/`Response` are standalone classes with `any` fields and are not assignable to Express types. | `src/request.ts`, `src/response.ts` | #120, #676 |
| B3 | `resetMocked()` calls `mockReset()`, which removes the constructor implementations. Afterwards `res.status(404)` returns `undefined` (chaining breaks) and `req.get('x')` returns `undefined`. Reproduced. | all classes | — |
| B4 | `res.redirect(url)` sets status **307**. Express defaults to **302**. | `src/response.ts` | — |
| B5 | Global `jest` is required at import time, so the package fails outside Jest (Babel, Vitest, plain Node). | all files | #291 |
| B6 | `next` is a single module-level mock shared by every app, router and test, so calls leak between tests. | `src/next.ts` | — |
| B7 | `app.use('/path', mw)` never calls `mw`. Only a bare function as the first argument is handled. Arity-based dispatch also misses `(req, res)` middleware. | `src/express.ts` | #209 |
| B8 | `app.get(path, ...handlers)` calls handlers without `next`. | `src/express.ts` | — |
| B9 | `Router.resetMocked()` doesn't reset `post`/`put`/`patch`/`delete`. `Express.resetMocked()` doesn't reset `request.get` correctly (see B3). | `src/router.ts` | — |
| B10 | `res.sendStatus(code)` doesn't set `statusCode`. `res.end()` doesn't return `this`. | `src/response.ts` | — |
| B11 | Response header keys keep their original case, and `res.get()` doesn't read stored headers. Express treats header names case-insensitively. | `src/response.ts` | — |
| B12 | `req.accepts*()` always return `undefined` instead of matching against the `Accept*` headers. | `src/request.ts` | #285 |
| B13 | `url.parse()` triggers Node deprecation warning DEP0169. Switch to `new URL()`. | `src/request.ts` | — |
| B14 | `res.json()`/`res.send()` don't set `Content-Type`. `res.type()` and `res.location()` are no-ops. | `src/response.ts` | — |

## 6. Express 5 alignment

Express 5 has been npm `latest` since late 2024; it's currently 5.3.x. It requires Node 18+. Both 4.x and 5.x are officially supported. References: [migration guide](https://expressjs.com/en/guide/migrating-5.html), [History.md](https://github.com/expressjs/express/blob/master/History.md).

**Remove (gone in Express 5):**
- [ ] `req.param()` (still documented in the README)
- [ ] `req.acceptsCharset` / `acceptsEncoding` / `acceptsLanguage` (singular forms)
- [ ] `res.sendfile` (lowercase), `app.del`
- [ ] `express.query` middleware
- [ ] Legacy argument orders: `res.redirect(url, status)`, `res.send(status)`, `res.send(body, status)`, `res.json(obj, status)`, `res.jsonp(obj, status)`
- [ ] `'back'` magic value for `res.redirect` and `res.location`

**Change behaviour:**
- [ ] `res.status(code)` throws unless `code` is an integer from 100 to 999
- [ ] `res.vary()` throws if `field` is missing
- [ ] `req.body` defaults to `undefined` (currently `''`)
- [ ] `req.query` is a getter, set through options or a setter helper
- [ ] `req.params` has a null prototype
- [ ] Async handlers: a rejected promise or thrown error is forwarded to `next(err)` in `app.use`/`app.METHOD`/`router.*` helpers
- [ ] `res.clearCookie` ignores `maxAge`/`expires`

**Add:**
- [ ] `req.host` (includes the port)
- [ ] `app.router`
- [ ] `express.text()`, `express.raw()`
- [ ] `res.links()` with repeated `rel` (5.1)

**Out of scope:** path-to-regexp v8 route matching (`/*splat`, `{optional}`). The mocks invoke the registered handlers and don't do routing. Revisit if users ask for it.

## 7. Toolchain migration

| Remove | Replace with |
|---|---|
| npm + `package-lock.json` | pnpm + `pnpm-lock.yaml`, `packageManager` field |
| jest, ts-jest, babel-jest, babel-core, @types/jest, jest-junit | vitest, @vitest/coverage-v8 |
| eslint, @typescript-eslint/*, eslint-config-airbnb-*, eslint-plugin-import, `.eslintrc.js` | @biomejs/biome, `biome.json` |
| `tsc` build to `lib/` | tsdown → `dist/` (ESM + CJS + d.ts), `exports` map, `files` field |
| `.npmignore` | `files: ["dist"]` in `package.json` |
| commitizen, cz-conventional-changelog, @commitlint/*, opt-cli | Drop. Optionally use `simple-git-hooks` + `lint-staged` with `biome check --staged` |
| semantic-release | Changesets (recommended) or keep semantic-release. See §9. |
| all-contributors-cli, `.all-contributorsrc` | Drop the tooling. GitHub's contributor graph covers this. Keep the existing credits in the README. |
| rimraf, chance, faker | Drop. Use `node:fs` rm and literal fixtures. |
| `jest-node-http` (runtime dep) | Drop |
| Dependabot (12 stale PRs) | Renovate with grouped and auto-merged devDeps, or Dependabot `groups` |
| `.nvmrc` = 18 | `.nvmrc` = 24. `engines.node` `>=22` (Node 20 EOL April 2026; Vitest 5 needs 22.12+) |

New dev tooling:
- **typescript** 5.9, `strict`, `moduleResolution: bundler`, `verbatimModuleSyntax`
- **@types/express** as a `peerDependency` (optional peer for JS users)
- **publint** + **@arethetypeswrong/cli** in CI. These would have caught B1.

## 8. Issue and PR triage

### Open issues

| # | Title | Plan |
|---|---|---|
| 678 | ES-[5, 6] usage | Fix in docs: ESM import and `vi.mock`/`jest.mock` recipes. Close on 2.0. |
| 677 | Examples and contribution request | Covered by the `examples/` app (Phase 5). Close on 2.0. |
| 676 | Missing types for deprecated methods on Response | Fixed by B2 (assignable to `express.Response`). Close on 2.0. |
| 291 | Compilation error when used with babel | Fixed by §3 (no global `jest`). Close on 2.0. |
| 285 | `request.accepts` should return what was set | Fix B12. |
| 209 | How to test that a middleware is called? | Fix B7, plus a docs recipe. |
| 167 | Empty `index.d.ts` after install | Fix B1. Guard with attw in CI. |
| 120 | Property 'header' missing in type 'Request' | Fix B2. |
| 80 | Example application | `examples/` folder (Phase 5). |
| 67 | Update issue template | Replace with GitHub issue forms (Phase 6). |
| 41 | Update README with documentation | README rewrite (Phase 5). |
| 40 | Extend `events.EventEmitter` | Won't fix (out of scope). Recommend supertest. Close with an explanation. |
| 39 | Extend Node `http` | Won't fix (out of scope). Close with an explanation. |
| 7 | Improve documentation | README rewrite (Phase 5). |

### Open PRs

| # | Plan |
|---|---|
| 736, 744, 756, 765, 773, 776, 777, 778, 779, 780, 781 | Close. All are superseded by the toolchain swap. |
| 203 (draft, 2019) | Close. The `jest-node-http` approach has been abandoned. |

## 9. Open questions

- [ ] **Package name.** `express-mock` and `mock-express` are taken. Candidates:
  - a scoped name such as `@jest-express/express-mock` (needs the npm scope)
  - `@jameswlane/express-mock`
  - `express-mocks` (available)
  - keep `jest-express` for 2.0 and rename later

  Whatever the choice, publish one final `jest-express` release with `npm deprecate` pointing to the new name.
- [ ] **Express 4 types.** Support `@types/express@4` and `@5` together, or 5 only?
- [ ] **Release tooling.** Changesets (explicit, PR-driven) or semantic-release (commit-driven, needs Conventional Commits discipline)?
- [ ] **API shape.** Keep the class constructors (`new Request()`) as deprecated aliases for one major, or go straight to `createRequest()`/`createResponse()` factories?
- [ ] **Setter helpers.** Keep `setHeaders`, `setParams`, etc., or replace them with an options bag (`createRequest({ headers, params, body })`) plus direct property assignment?

## 10. Phased plan

### Phase 1 – Housekeeping
- [ ] Close superseded PRs (§8)
- [x] Update `repository`/`bugs`/`homepage` URLs and author email in `package.json` (author email stays `james.w.lane@mac.com` for now, per the maintainer)
- [x] Delete dead config: `.npmignore`, `commitlint.config.js`, `.all-contributorsrc`, `ISSUE_TEMPLATE.md` (root, duplicates `.github/`). `jest.config.js` and `.eslintrc.js` are still in use, so they move to T2.2 and T2.3.
- [x] Remove `jest-node-http` from dependencies
- [x] Add `AGENTS.md` (shared agent instructions, see §11.2), plus pointer files `CLAUDE.md`, `CRUSH.md` and `.junie/guidelines.md`

### Phase 2 – Toolchain swap (no behaviour changes)
- [x] pnpm, generate lockfile, `packageManager` field
- [x] Vitest config, port the 327 tests (mostly `jest.fn` → `vi.fn`) and check they all pass. Delete `jest.config.js`.
- [ ] Biome config, format the codebase in one commit (add to `.git-blame-ignore-revs`). Delete `.eslintrc.js`.
- [x] tsdown build, `exports` map, `files`, `engines`
- [x] publint + attw scripts
- [x] TS 5.9, modernize `tsconfig.json`

### Phase 3 – Core refactor (breaking)
- [ ] `configure({ fn })` plus global fallback (§3). Remove every `declare const jest`.
- [ ] Optional `<pkg>/vitest` and `<pkg>/jest` setup entry points
- [ ] Lazy mock creation, with per-instance `next` (B6)
- [ ] Fix `resetMocked()` semantics (B3, B9)
- [ ] Proper ESM/CJS default + named exports (B1, #678)
- [ ] Mocks typed as and assignable to Express types (B2)
- [ ] Run the test suite against **both** Vitest and Jest in CI to prove runner independence

### Phase 4 – Behaviour fixes and Express 5
- [ ] B4, B7, B8, B10–B14
- [ ] Everything in §6
- [ ] Type-level tests (`expectTypeOf` / `vitest --typecheck`) for assignability to Express types

### Phase 5 – Docs
- [ ] Rewrite README: install, setup (Vitest and Jest), recipes (handler, middleware, router, error handler, async), API summary
- [ ] `docs/MIGRATING-2.0.md` for 1.x users
- [ ] `examples/` with a small Express 5 app plus Vitest tests
- [ ] Update `CONTRIBUTING.md` for pnpm, Vitest and Biome

### Phase 6 – CI and release
- [ ] GitHub Actions: lint (Biome), typecheck, test matrix on Node 22/24/26, build, publint/attw
- [ ] npm trusted publishing (OIDC) with provenance. Remove the `NODE_AUTH_TOKEN` secret.
- [ ] Renovate (or grouped Dependabot)
- [ ] GitHub issue forms replacing the markdown templates
- [ ] Publish 2.0.0 and deprecate or redirect the old name if renamed

## 11. Agent delegation

The work is split across five ~$20/month agent subscriptions. Each agent gets the kind of work it is best at, and the load is spread so no single plan hits its usage limits.

### 11.1 Roster and strengths

| Agent | Where it runs | Best used for here |
|---|---|---|
| **Claude** (Claude Code) | Terminal, local repo | Architecture and type-heavy refactors, cross-cutting design, reviewing other agents' PRs, final integration |
| **Codex** (OpenAI Codex, cloud + CLI) | Cloud sandboxes, parallel tasks → PRs | Many small, well-specified bug fixes with tests, run in parallel |
| **Kimi** (Kimi Code / K2) | Terminal, local repo | Large mechanical changes that need wide context but little judgment: test porting, bulk renames, README conversion |
| **Hyper** (Charm Hyper credits via the Crush CLI, with the **Prism** auto model picker) | Terminal, local repo | Self-contained infra and config tasks with deterministic checks: CI workflows, Renovate, issue forms, repo hygiene |
| **JetBrains AI** (Junie in WebStorm) | IDE | Work that benefits from IDE inspections and interactive verification: example app, docs recipes checked against real Express types, rename refactors |

> **Hyper + Prism notes:**
> - **The model changes per task.** Prism picks a model for each task from a pool of open-weight models (DeepSeek V4.x, Kimi K2/K3, GLM 5.x, MiniMax, Qwen3.7/3.8, gpt-oss, Gemma 4, Inkling). Quality varies between runs, so Hyper gets tightly scoped tasks whose output is easy to check by machine.
> - **Required checks for Hyper PRs:**
>   - `actionlint` for workflows
>   - `npx --package renovate renovate-config-validator` for Renovate config
>   - a dry-run publish for release config
> - **Overlap with Kimi.** Prism can route to Kimi models too. Keep the jobs separate: the Kimi subscription does long-context bulk edits, and Hyper does config and infra.
> - **Billing.** Hyper bills in credits. The Hyper tasks here are small, so they should fit the plan. Check the Hyper console after Wave 1 to see what a typical task costs.

### 11.2 Shared ground rules (all agents)

> **Current mode: local only.** Until the maintainer says otherwise, these rules replace the PR workflow below:
> - **No git writes.** Agents must not commit, push, create or delete branches, open PRs, or touch GitHub. That includes `gh issue`/`gh pr` writes such as closing issues or PRs.
> - **Where work happens.** Each agent leaves its changes **uncommitted** in the working tree it was given.
> - **Handoff.** The agent finishes with a short summary: files changed, commands run and their results, and anything noticed that was out of scope.
> - **Review.** The maintainer, or a reviewing agent asked to, reviews with `git diff` and decides whether to keep or discard the work.
> - **Codex.** Use the **Codex CLI** locally, not cloud tasks.
> - **Dependencies.** A task that depends on another starts only after the maintainer has accepted the earlier task's changes.
> - **T1.1 waits.** Closing PRs and issues is a GitHub write, so it stays on hold until PR mode is enabled.

- **Shared context file:** Phase 1 adds an `AGENTS.md` at the repo root with commands, conventions and the "no global `jest`" rule.
  - Codex and Kimi read `AGENTS.md`.
  - Point Claude's `CLAUDE.md` at it with `@AGENTS.md`.
  - Point Junie's `.junie/guidelines.md` at it too.
  - For Crush (Hyper), add a one-line `CRUSH.md` pointing to it in case Crush doesn't pick up `AGENTS.md` on its own.
- **Separate checkouts for local agents.** Claude, Kimi, Hyper (Crush) and JetBrains AI all work on your machine. When two run at once, give each its own `git worktree`, for example `../jest-express-wt/<task-id>`, so they don't overwrite each other's changes. Codex runs in its own cloud sandboxes.
- **Opening PRs from the terminal.** Terminal agents open PRs with `gh pr create`.
- **Branches and PRs:** one task per branch and per PR, with branch name `agent/<agent>/<task-id>`, for example `agent/codex/B4-redirect-302`.
- **Required checks:** every PR must pass `pnpm check` (Biome), `pnpm typecheck`, `pnpm test` and `pnpm build` once Phase 2 lands.
- **Review:** another agent reviews every PR before merge. By default that's Claude. Claude's own PRs are reviewed by Codex.
- **Stay in scope:** agents fix only what their task names. Anything else they notice goes into the PR description, not the diff.
- **Track progress:** tick the checkbox in §10 in the same PR that completes the item.
- **Close issues on merge:** list every issue the PR resolves in its description as `Closes #N` (one per line). GitHub closes them automatically when the PR merges into `master`. Use `Refs #N` for partial work, so the issue stays open. For issues closed as won't-fix (§8: #39, #40), close them by hand with an explanation once PR mode is on.

### 11.3 Assignments

Order matters: **Phase 2 must merge before anything else starts**, and **T3.1 must merge before Phase 4**. Tasks within the same wave can run in parallel.

| Wave | Task | Owner | Reviewer | Depends on |
|---|---|---|---|---|
| 1 | **T1.1** Close superseded PRs and stale issues (#39, #40) with explanation | Hyper | — | — |
| 1 | **T1.2** Phase 1 housekeeping: URLs, delete dead config, drop `jest-node-http` | Hyper | Claude | — |
| 1 | **T1.3** `AGENTS.md` and pointer files (`CLAUDE.md`, `CRUSH.md`, `.junie/guidelines.md`) | Claude | Codex | — |
| 2 | **T2.1** pnpm + tsdown + tsconfig + `exports` map + publint/attw | Claude | Codex | T1.2, T1.3 |
| 2 | **T2.2** Port all 327 tests from Jest to Vitest, no behaviour changes | Kimi | Claude | T2.1 |
| 2 | **T2.3** Biome config plus one format-only commit, added to `.git-blame-ignore-revs` | Kimi | Claude | T2.2 |
| 3 | **T3.1** `configure({ fn })`, global fallback, lazy creation, per-instance `next`, fixed `resetMocked()` (B3, B5, B6, B9) | Claude | Codex | T2.3 |
| 3 | **T3.2** Express-assignable types and proper ESM/CJS exports (B1, B2), plus `vitest --typecheck` type tests | Claude | JetBrains AI | T3.1 |
| 3 | **T3.3** `<pkg>/vitest` and `<pkg>/jest` setup entries; CI job running the suite under Jest too | Codex | Claude | T3.1 |
| 4 | **T4.1** B4 redirect 302, B10 `sendStatus`/`end` | Codex | Claude | T3.1 |
| 4 | **T4.2** B11 case-insensitive headers, B14 `Content-Type`/`type()`/`location()` | Codex | Claude | T3.1 |
| 4 | **T4.3** B12 `req.accepts*` (#285), B13 `URL` instead of `url.parse` | Codex | Claude | T3.1 |
| 4 | **T4.4** B7/B8 `app.use(path, mw)` and passing `next` to handlers, async errors forwarded to `next(err)` | Claude | Codex | T3.1 |
| 4 | **T4.5** Express 5 removals and behaviour changes (§6 "Remove" and "Change") | Codex | Claude | T3.2 |
| 4 | **T4.6** Express 5 additions: `req.host`, `app.router`, `express.text`/`raw`, `res.links` | Kimi | Codex | T3.2 |
| 5 | **T5.1** `examples/` Express 5 app with Vitest tests (#80, #677) | JetBrains AI | Claude | Wave 4 |
| 5 | **T5.2** README rewrite with recipes (#7, #41, #209, #678) and `CONTRIBUTING.md` update | Kimi | JetBrains AI | Wave 4 |
| 5 | **T5.3** `docs/MIGRATING-2.0.md` | Claude | Kimi | Wave 4 |
| 5 | **T5.4** Package rename across code, docs and examples, once §9 is decided | JetBrains AI | Claude | name decided |
| 6 | **T6.1** GitHub Actions: Biome, typecheck, Node 22/24/26 matrix, build, publint/attw | Hyper | Claude | T2.3 |
| 6 | **T6.2** Renovate config, GitHub issue forms (#67), `SECURITY.md` refresh | Hyper | Kimi | T1.2 |
| 6 | **T6.3** OIDC trusted publishing and release workflow (Changesets or semantic-release) | Hyper | Claude | T6.1 + §9 |
| 6 | **T6.4** Final release-readiness review: attw/publint output, `npm pack` contents, smoke test in a fresh Vitest and Jest project | Claude | — | everything |

T6.1 and T6.2 depend only on early tasks, so Hyper can run them alongside Waves 3–4.

**Load per subscription:**
- **Claude:** 7 owned tasks plus most reviews. Claude has the heaviest load, so hand reviews to Codex and JetBrains AI if it hits limits.
- **Codex:** 5 owned tasks plus reviews.
- **Kimi:** 4 owned tasks plus reviews.
- **Hyper:** 5 owned tasks.
- **JetBrains AI:** 2 owned tasks plus reviews.

### 11.4 Task brief template

Paste this into whichever agent owns the task:

```text
Repo: jest-express (see AGENTS.md and docs/MODERNIZATION.md).
Task: <task ID and title from §11.3>
Scope: <bug IDs / §6 items / issue numbers>
Done when:
  - behaviour matches the linked Express 5 docs
  - new or updated tests cover each item (Vitest, using the configured mock fn — never global jest/vi in src/)
  - pnpm check && pnpm typecheck && pnpm test && pnpm build all pass
  - the matching checkbox(es) in docs/MODERNIZATION.md §10 are ticked
Out of scope: anything not listed above — note it in the PR description instead.
Mode: LOCAL ONLY — do not commit, push, branch, or use gh to change anything.
Leave changes uncommitted and finish with a summary (files changed, commands + results, out-of-scope notes).
(When PR mode is enabled instead: branch agent/<agent>/<task-id>, open a PR, do not merge.
 PR description lists `Closes #N` for each issue this task fully resolves, per §8.)
```
