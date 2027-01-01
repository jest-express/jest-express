---
title: Other test runners
description: Use express-mock-core directly with any runner that provides a compatible mock factory.
sidebar:
  order: 3
---

Use `express-mock-core` directly when you are not using [Vitest](/getting-started/vitest/) or [Jest](/getting-started/jest/), or when you want to supply a custom mock factory.

Requires Node 22 or newer. Supports both ES modules and CommonJS. It has no runtime dependencies; install `@types/express` v5 for TypeScript support.

## Install

```sh
pnpm add -D express-mock-core
```

## Configure the mock factory

Call `configure({ fn })` once in your test setup file, before any test creates a mock. Every app, router, request, response and `next` function is built lazily with that factory:

```ts
// test.setup.ts (illustrative setup fragment for a custom runner)
import { fn } from 'my-test-runner';
import { configure } from 'express-mock-core';

configure({ fn });
```

Calling `configure()` with anything other than a function throws a `TypeError`.

The configuration is stored under `Symbol.for('express-mock-core.mockFactory')` on `globalThis`, so separate ESM and CommonJS copies of `express-mock-core` in the same process share one configured factory.

### Required mock controls

The factory passed to `configure({ fn })` must accept an optional implementation function and return a mock providing the standard `MockControls` interface:

- `mock.calls`
- `mockClear()`
- `mockReset()`
- `mockImplementation(fn)`
- `mockImplementationOnce(fn)`
- `mockReturnValue(value)`
- `mockReturnValueOnce(value)`
- `mockName(name)`
- `getMockName()`

## Create mocks

Once configured, create fresh mocks in your tests:

```ts
// Fragment: requires configure({ fn }) to have run in test setup
import { createNext, createRequest, createResponse } from 'express-mock-core';

const req = createRequest('/users/42', { method: 'GET' });
const res = createResponse();
const next = createNext();
```

In CommonJS, `require('express-mock-core')` returns the callable `express()` mock with `configure`, `createRequest`, `createResponse`, `createNext`, `Router` and `resetMocked` attached.

## Global fallback

If `configure()` is never called, `express-mock-core` checks `globalThis.vi?.fn` and then `globalThis.jest?.fn`. If neither exists, creating a mock throws an error explaining how to configure the factory. Importing `express-mock-core` does not create mocks or trigger this check.

Explicit configuration is recommended, or use `vitest-express` / `jest-express` for Vitest and Jest.

## Custom runner mock types

Without a type registration, mocked methods use the structural `MockFn<T>` type (`T & MockControls<T>`). To type mocked methods with your runner's own `Mock<T>`, augment the global `ExpressMockTypeRegistry` interface in a `.d.ts` file included in your test TypeScript program:

```ts
// test/express-mock-core.d.ts (illustrative declaration for a custom runner)
import type { Mock } from 'my-test-runner';

declare global {
  // The constraint must be written exactly like this.
  interface ExpressMockTypeRegistry<T extends (...args: any[]) => any> {
    fn: Mock<T>;
  }
}
```

See [Types](/reference/types/) for full details on type registration and CommonJS type namespaces.
