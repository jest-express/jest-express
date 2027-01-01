---
title: Jest
description: Install, configure and run your first Express 5 unit test with jest-express.
sidebar:
  order: 2
---

`jest-express` configures `jest.fn` automatically, re-exports the full mock API, and types every mock method with Jest's `Mock<T>` from `jest-mock` against `@types/express` v5.

Requires Node 22 or newer and Jest 29 or newer. Supports both CommonJS and ES modules. Install `@types/express` v5 for TypeScript support.

## Install

```sh
pnpm add -D jest-express jest
```

`jest-express` declares peer dependencies on `jest >=29` and `jest-mock >=29`. npm 7+ and pnpm install peer dependencies automatically; Yarn users should add `jest-mock` explicitly.

For TypeScript projects, also install Express 5 types if you do not already have them:

```sh
pnpm add -D @types/express
```

## Configure setup files

Add `jest-express` to `setupFiles` in your Jest configuration so `jest.fn` is configured before tests create mocks:

```js
// jest.config.cjs
module.exports = {
  testEnvironment: 'node',
  setupFiles: ['jest-express'],
};
```

## Write a first test

In CommonJS, `require('jest-express')` returns the callable `express()` mock with every helper attached:

```js
// handler.test.js
const { createNext, createRequest, createResponse } = require('jest-express');

const createThing = (req, res) => {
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

With ES modules or TypeScript, use default and named imports:

```ts
import express, { createNext, createRequest, createResponse, Router } from 'jest-express';
```

In CommonJS, `const express = require('jest-express')` is also callable directly (`const app = express()`).

## Runner-typed mocks

`jest-express` registers Jest's `Mock<T>` from `jest-mock` on the global `ExpressMockTypeRegistry`. Mocked methods such as `res.status` and `app.use` expose Jest's mock controls and typed `mock.calls` without `jest.mocked()` casts, while staying assignable to `@types/express` types.

Do not load both `jest-express` and `vitest-express` types in the same TypeScript program. See [Types](/reference/types/) for details.

## Next steps

- [Test route handlers](/guides/route-handlers/)
- [Test middleware](/guides/middleware/)
- [Mock Express and check router registration](/guides/router-registration/)
- [Migrating from jest-express 1.x](/migrating-to-2/)
- [Known limitations](/reference/limitations/) (when to use `supertest` with real Express)
