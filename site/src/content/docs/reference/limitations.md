---
title: Known limitations
description: Deliberate scope boundaries of the mocks and when to use supertest with real Express.
sidebar:
  order: 6
---

These packages are built for fast, dependency-free unit tests of individual Express 5 handlers, middleware and route wiring. They do not start an HTTP server or emulate Express's full request pipeline.

## Deliberate limitations

- **No URL routing.** Path strings, `RegExp`s and path arrays passed to `app.use()` and `app.METHOD()` / `router.METHOD()` are ignored during dispatch. Registered handlers run immediately with the app's or router's single `request` and `response`.
- **Each registration runs independently.** Handlers run as soon as they are registered, one `app.use()` or `app.METHOD()` call at a time. A later `app.use(errorHandler)` does not catch errors from an earlier `app.get()`. Place error handlers in the same call (`app.use(fail, errorHandler)`) or call them directly.
- **Sub-apps and routers passed to `app.use()` are not executed.** Calling `app.use('/users', usersRouter)` records the registration on `app.use`, but does not dispatch into `usersRouter`. Also, Express's real `app.router` is middleware; the mock's `app.router` is a `MockRouter` object.
- **Built-in middleware does not parse bodies or serve files.** `express.json()`, `express.urlencoded()`, `express.text()`, `express.raw()` and `express.static()` return pass-through mocks that only call `next()`. Populate `req.body` with `req.setBody()`.
- **Redirect bodies are always plain text.** Real Express selects an HTML or plain-text body based on the request's `Accept` header, but `MockResponse` is not linked to a request.
- **`trust proxy` address strings trust all proxies.** `true`, `false`, hop-count numbers and functions match Express. String subnet/address lists such as `'loopback'` or `'10.0.0.0/8'` trust every proxy because `proxy-addr` matching is not reproduced.
- **`req.range()` is a stub.** It records calls and returns `undefined`. Stub a return value with `mockReturnValue()` if your handler reads it.
- **Cookies are not stored.** `res.cookie()` and `res.clearCookie()` record calls and return `res` without updating `Set-Cookie`.
- **Other call-recording stubs.** `res.append()`, `res.attachment()` and `res.format()` record calls and return `res`; `res.download()`, `res.render()`, `res.sendFile()`, `app.engine()`, `app.listen()`, `app.param()`, `app.path()`, `app.render()` and `router.param()` record calls and return `undefined`.
- **`app.disabled(name)` checks `=== false`.** Unlike real Express (where an unset setting reports `disabled(name) === true`), the mock only returns `true` after `app.disable(name)` or `app.set(name, false)`.
- **Assertion detection is by error shape.** In handler dispatch, errors with a `matcherResult` property or `name === 'AssertionError'` (other than `node:assert`, which has `code === 'ERR_ASSERTION'`) are re-thrown instead of forwarded to `next(err)`. Application code that throws a custom error named `AssertionError` without `code: 'ERR_ASSERTION'` will also be re-thrown.

## When to use `supertest` with real Express

Use `vitest-express` / `jest-express` for isolated unit tests of handlers, middleware, error handlers and registration wiring.

Use [supertest](https://github.com/ladjs/supertest) against your real Express 5 application for integration tests that verify:

- URL routing, path parameter extraction (`req.params`) and route precedence
- Nested `Router` mounting and sub-apps
- Real body parsing (`express.json()`, `express.urlencoded()`) and static file serving
- Streaming responses, cookies, `res.format()` and `res.sendFile()`
- End-to-end error propagation across separate `app.use()` registrations

```ts
// integration.test.ts (using real Express 5 + supertest)
import express from 'express';
import request from 'supertest';
import { expect, test } from 'vitest';

test('routes a JSON POST through real Express', async () => {
  const app = express();
  app.use(express.json());
  app.post('/things', (req, res) => {
    res.status(201).json({ name: req.body.name });
  });

  const response = await request(app).post('/things').send({ name: 'Ada' });

  expect(response.status).toBe(201);
  expect(response.body).toEqual({ name: 'Ada' });
});
```
