---
title: Vitest
description: Install, configure and run your first Express 5 unit test with vitest-express.
sidebar:
  order: 1
---

`vitest-express` configures `vi.fn` automatically, re-exports the full mock API, and types every mock method with Vitest's `Mock<T>` against `@types/express` v5.

Requires Node 22 or newer and Vitest 3 or newer. Install `@types/express` v5 for TypeScript support. **This package is ESM-only** because Vitest does not support `require()`.

## Install

```sh
pnpm add -D vitest-express vitest
```

For TypeScript projects, also install Express 5 types if you do not already have them:

```sh
pnpm add -D @types/express
```

## Configure setup files

Add `vitest-express` to `test.setupFiles` in your Vitest configuration. Loading it in setup configures `vi.fn` before any test creates a mock, without creating mocks at import time:

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['vitest-express'],
  },
});
```

## Write a first test

Create fresh `req`, `res` and `next` mocks with `createRequest()`, `createResponse()` and `createNext()`, then pass them directly to your handler:

```ts
// handler.test.ts
import type { RequestHandler } from 'express';
import { expect, test } from 'vitest';
import { createNext, createRequest, createResponse } from 'vitest-express';

const createThing: RequestHandler = (req, res) => {
  res.set('X-Thing-Id', '42').status(201).json({ name: req.body.name });
};

test('creates a thing with a JSON response and header', () => {
  const req = createRequest('/things', { method: 'POST' });
  req.setBody({ name: 'Ada' });
  const res = createResponse();
  const next = createNext();

  createThing(req, res, next);

  expect(res.status).toHaveBeenCalledWith(201);
  expect(res.json).toHaveBeenCalledWith({ name: 'Ada' });
  expect(res.statusCode).toBe(201);
  expect(res.body).toEqual({ name: 'Ada' });
  expect(res.get('x-thing-id')).toBe('42');
  expect(res.get('Content-Type')).toBe('application/json; charset=utf-8');
  expect(next).not.toHaveBeenCalled();
});
```

To mock an `express()` application or `Router()`, import the default export or `Router`:

```ts
import express, { Router } from 'vitest-express';
```

## Runner-typed mocks

`vitest-express` registers Vitest's `Mock<T>` on the global `ExpressMockTypeRegistry`. Mocked methods such as `res.status` and `app.use` expose Vitest's mock controls and typed `mock.calls` without `vi.mocked()` casts, while staying assignable to `@types/express` types.

Do not load both `vitest-express` and `jest-express` types in the same TypeScript program. See [Types](/reference/types/) for details.

## Next steps

- [Test route handlers](/guides/route-handlers/)
- [Test middleware](/guides/middleware/)
- [Mock Express and check router registration](/guides/router-registration/)
- [Known limitations](/reference/limitations/) (when to use `supertest` with real Express)
