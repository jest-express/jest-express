---
title: Exports
description: Complete list of runtime exports, module-level middleware mocks and package entry points.
sidebar:
  order: 1
---

All three packages expose the same API surface. `vitest-express` and `jest-express` configure their runner's mock factory on import and re-export everything from `express-mock-core`.

## Packages

| Package | Module formats | Configures |
| --- | --- | --- |
| `vitest-express` | ESM only | `vi.fn` + Vitest `Mock<T>` |
| `jest-express` | ESM and CommonJS | `jest.fn` + `jest-mock` `Mock<T>` |
| `express-mock-core` | ESM and CommonJS | None by default (use `configure({ fn })`) |

Each package exports only its main entry point (`.`) and `./package.json`. Deep imports such as `jest-express/lib/request` are not exported.

## Runtime exports

| Export | Description |
| --- | --- |
| `default` (`express()`) | Callable factory returning a fresh [`MockExpress`](/reference/app-and-router/) app. Also exposes every named export and middleware mock as properties, plus `express.default` for CommonJS interop. |
| `Router()` | Factory returning a fresh [`MockRouter`](/reference/app-and-router/). Also available as `express.Router()`. |
| `createRequest(url?, options?)` | Factory returning a fresh [`MockRequest`](/reference/request/). |
| `createResponse()` | Factory returning a fresh [`MockResponse`](/reference/response/). |
| `createNext()` | Factory returning a fresh `MockNextFunction` compatible with Express `NextFunction`. |
| `configure({ fn })` | Sets the process-wide mock factory (`vi.fn`, `jest.fn` or a custom factory). Throws `TypeError` if `fn` is not a function. |
| `resetMocked()` | Resets the module-level middleware mocks (`express.json`, `urlencoded`, `static`, `text`, `raw`) and the pass-through middleware functions they return. Also available as `express.resetMocked()`. |
| `Express` | Constructor returning a `MockExpress` (`new Express()`). Prefer `express()`. |
| `Request` | **Deprecated.** Constructor returning a `MockRequest`. Use `createRequest()` instead. |
| `Response` | **Deprecated.** Constructor returning a `MockResponse`. Use `createResponse()` instead. |

## Module-level middleware mocks

Available as lazy getter properties on the default `express` export (they are not created until accessed):

| Property | Behavior |
| --- | --- |
| `express.json(options?)` | Records calls and returns a pass-through mock middleware that calls `next()`. |
| `express.urlencoded(options?)` | Records calls and returns a pass-through mock middleware that calls `next()`. |
| `express.static(root, options?)` | Records calls and returns a pass-through mock middleware that calls `next()`. |
| `express.text(options?)` | Records calls and returns a pass-through mock middleware that calls `next()`. |
| `express.raw(options?)` | Records calls and returns a pass-through mock middleware that calls `next()`. |

Each factory returns the same middleware mock reference on every call, so `expect(app.use).toHaveBeenCalledWith(express.json())` checks what was mounted. These mocks do not parse bodies or serve files. Call `resetMocked()` or `express.resetMocked()` to clear both the factory mocks and their returned middleware mocks.

`express.query` was removed in Express 5 and is not present.

## ESM and CommonJS usage

In ES modules, import the default export and/or named exports:

```ts
// ESM fragment
import express, {
  configure,
  createNext,
  createRequest,
  createResponse,
  resetMocked,
  Router,
} from 'vitest-express'; // or 'jest-express' / 'express-mock-core'
```

In CommonJS (`jest-express` and `express-mock-core`), `require()` returns the callable `express()` function with every factory and helper attached:

```js
// CommonJS fragment
const express = require('jest-express');
const { createNext, createRequest, createResponse, Router, resetMocked } = express;

const app = express();
```

## Type exports

The packages export these TypeScript types (see [Types](/reference/types/) for details):

- `MockExpress`, `MockRouter`, `MockRequest`, `MockResponse`, `MockNextFunction`
- `RequestOptions`, `ConfigureOptions`, `MockFactory`, `MockFn`, `MockControls`, `Procedure`
- `JestExpress`, `ExpressConstructor`, `RequestConstructor`, `ResponseConstructor`
