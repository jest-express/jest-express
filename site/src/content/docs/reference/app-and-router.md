---
title: App and router
description: Reference for express() and Router() mocks, settings, handler dispatch and helpers.
sidebar:
  order: 4
---

Create a mock Express application with `express()` (or `new Express()`) and a mock router with `Router()` (or `express.Router()`).

## App properties and helpers

| Member | Description |
| --- | --- |
| `app.request` | Per-app `MockRequest` bound to `app`. |
| `app.response` | Per-app `MockResponse`. |
| `app.next` | Per-app `MockNextFunction` recording every `next()` call made by handlers registered on `app`. |
| `app.router` | Lazily created `MockRouter` (Express 5). Returns the same instance on every read; `app.resetMocked()` resets it without replacing it. |
| `app.locals` | Plain object (`{}` initially). |
| `app.mountpath` | String (`''` initially). |
| `app.error` | **Deprecated.** Plain object (`{}` initially). No longer passed to error handlers. |
| `app.setLocals(key, value)` | Sets `app.locals[key] = value`. |
| `app.setMountPath(value)` | Sets `app.mountpath = value`. |
| `app.setError(key, value)` | **Deprecated.** Sets `app.error[key] = value`; has no effect on error handlers. |
| `app.resetMocked()` | Resets app properties, settings, all app mocks, `app.request`, `app.response`, `app.next`, and `app.router` (if created). |

## Router properties and helpers

| Member | Description |
| --- | --- |
| `router.request` | Per-router `MockRequest`. |
| `router.response` | Per-router `MockResponse`. |
| `router.next` | Per-router `MockNextFunction` recording every `next()` call made by handlers registered on `router`. |
| `router.resetMocked()` | Resets all router mocks, `router.next`, `router.request` and `router.response`. |

## App settings

| Method | Behavior |
| --- | --- |
| `app.set(name, value)` | Stores `value` and returns `app`. When `name === 'trust proxy'`, compiles `value` into a trust function used by `req.host` (functions pass through, `true` trusts all, numbers trust `hop < value`, falsy values trust none, truthy strings trust all). |
| `app.set(name)` | Returns the stored setting value when called with one argument. |
| `app.get(name)` | Returns the stored setting value when called with a single string argument and no callbacks. |
| `app.enable(name)` | Calls `app.set(name, true)` (recording a call on `app.set`) and returns `app`. |
| `app.disable(name)` | Calls `app.set(name, false)` (recording a call on `app.set`) and returns `app`. |
| `app.enabled(name)` | Returns `true` if the setting is strictly `true`. |
| `app.disabled(name)` | Returns `true` if the setting is strictly `false`. |

## Handler registration and dispatch

### Registration methods

- **App:** `use`, `all`, `get` (with handlers), `post`, `put`, `patch`, `delete`, `head`, `options`, `connect`, `trace`.
- **Router:** `use`, `all`, `get`, `post`, `put`, `patch`, `delete`.
- **`app.route(path)`:** returns `{ delete, get, post, put }` referencing the app's verb mocks directly.
- **`router.route(path)`:** returns a chainable proxy object with `delete(cb)`, `get(cb)`, `patch(cb)`, `post(cb)` and `put(cb)` that calls `router[verb](path, cb)` and returns the route object.

Every registration method returns the app or router for chaining.

### Dispatch rules

Calling any registration method records the call and immediately runs its handler arguments against the instance's `request` and `response` following Express 5's route dispatch:

1. **Leading path skipped.** A leading string, `RegExp`, or non-empty array of strings/`RegExp`s is skipped because the mocks do not route.
2. **Flattening.** Nested arrays of handlers are flattened; non-function arguments (including sub-apps or routers passed to `app.use()`) are ignored during dispatch.
3. **Shared per-registration `next`.** All handlers in one call share one `next` function. Every call to it (including forwarded errors and `'route'` / `'router'`) is also recorded on `app.next` or `router.next`.
4. **Arity rules.**
   - Without an active error: functions with `handler.length <= 3` run; functions with `handler.length > 3` are skipped.
   - With an active error: only functions with `handler.length === 4` run; all others are skipped.
   - Functions with `handler.length > 4` never run.
5. **Progression.** A handler runs only when the previous handler calls `next()`. Calling `next()` multiple times advances one handler per call. `next('route')` and `next('router')` stop remaining handlers.
6. **Errors and rejections.** Synchronous throws and rejected promises are forwarded to `next(err)`, including errors thrown after `next()` was already called (these only reach error handlers that dispatch has not already passed). A promise rejected with a falsy value becomes `new Error('Rejected promise')`. An error handler calling `next()` with no error resumes normal handlers.
7. **Test assertions.** Jest `expect()` errors (`'matcherResult' in err`) and Vitest/Chai `AssertionError`s (where `err.code !== 'ERR_ASSERTION'`) are re-thrown instead of forwarded to `next(err)`. Errors from `node:assert` (`code: 'ERR_ASSERTION'`) are treated as normal application errors and forwarded.
8. **Stack guard.** After 100 synchronous `next()` calls in one chain, dispatch continues on `setImmediate`.

## Call-recording stubs

These methods are bare mocks that record calls and return `undefined`:

- **App:** `engine`, `listen`, `param`, `path`, `render`
- **Router:** `param`

## Express 5 removals

`app.del` was removed in Express 5 and is not present; use `app.delete`.
