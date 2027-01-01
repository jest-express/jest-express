# jest-express

Mock Express 5 apps, routers, requests, responses and `next` functions in Jest. Importing
this package configures `jest.fn` automatically and re-exports the complete runner-agnostic
core API. Mocks are typed against `@types/express` v5 and use Jest's `Mock<T>` type from
`jest-mock`.

Requires Node 22 or newer and Jest 29 or newer. Install `@types/express` v5 for TypeScript
support. Supports both ES modules and CommonJS.

## Install

```sh
pnpm add -D jest-express
```

Install Jest separately if it is not already in your project. The package has peer
dependencies on `jest >=29` and `jest-mock >=29` for the runner and its `Mock<T>` type.
npm 7+ and pnpm install peers automatically; Yarn users should add `jest-mock` explicitly.

## Setup

Add `jest-express` to Jest's `setupFiles`. This configures the factory before your tests
create mocks:

```js
// jest.config.cjs
module.exports = { setupFiles: ['jest-express'] };
```

Import the default Express mock or any named core export directly from `jest-express`:

```ts
import express, { createNext, createRequest, createResponse } from 'jest-express';
```

CommonJS remains callable as in 1.x:

```js
const express = require('jest-express');
const app = express();
```

## First test

Call a route handler directly with `createRequest()`, `createResponse()` and `createNext()`:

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

## Runner-typed mocks

`jest-express` registers Jest's `Mock<T>` from `jest-mock` with the global
`ExpressMockTypeRegistry`. Methods such as `res.status` expose Jest's mock controls and call
types without `jest.mocked()` casts, while staying assignable to `@types/express` types. Do
not load both `jest-express` and `vitest-express` types in the same TypeScript program.

## Guides and reference

- Guides:
  [Route handlers](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/route-handlers.mdx),
  [Middleware](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/middleware.mdx),
  [Router registration](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/router-registration.mdx),
  [Error handlers](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/error-handlers.mdx),
  [Async handlers](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/async-handlers.mdx),
  [Request data](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/request-data.mdx),
  [Resetting mocks](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/resetting-mocks.mdx)
- Reference:
  [Exports](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/exports.md),
  [Request](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/request.md),
  [Response](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/response.md),
  [App and router](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/app-and-router.md),
  [Types](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/types.md),
  [Known limitations](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/limitations.md)
- [Migrating from jest-express 1.x](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/migrating-to-2.md)

## Integration tests

These mocks do not perform URL matching or emulate the HTTP stack. Use
[supertest](https://github.com/ladjs/supertest) with real Express for integration tests.
