# express-mock-core

Mock Express 5 apps, routers, requests, responses and `next` functions with any test runner
that provides a compatible `fn()` mock factory. The mocks are typed against
`@types/express` v5 and can be passed directly to Express handlers.

Most Vitest users should install [`vitest-express`](../vitest-express/README.md), and most
Jest users should install [`jest-express`](../jest-express/README.md). Those wrappers configure
the correct factory automatically. Use this core package directly with another runner or a
custom mock factory.

Requires Node 22 or newer. Install `@types/express` v5 for TypeScript support. The core has
no runtime dependencies and supports both ES modules and CommonJS.

## Install

```sh
pnpm add -D express-mock-core
```

## Configure the mock factory

Call `configure({ fn })` once in your test setup, before creating any mocks. Every app,
request, response and `next` function is then created lazily with that factory:

```ts
// test.setup.ts
import { fn } from 'my-test-runner';
import { configure } from 'express-mock-core';

configure({ fn });
```

The factory must provide the common mock controls used by Jest and Vitest (`mock.calls`,
`mockClear()`, `mockReset()`, `mockImplementation()`, `mockImplementationOnce()`,
`mockReturnValue()`, `mockReturnValueOnce()`, `mockName()`, `getMockName()`).

Create fresh mocks after configuration:

```ts
import { createNext, createRequest, createResponse } from 'express-mock-core';

const req = createRequest('/users/42');
const res = createResponse();
const next = createNext();
```

If `configure()` was never called, the core tries `globalThis.vi?.fn` and then
`globalThis.jest?.fn`, and otherwise throws an error explaining how to configure the factory.

## Runner-typed mocks

Without a type registration, mocked methods use the structural `MockFn<T>` type. A runner
integration can replace that fallback with its own mock type through the global
`ExpressMockTypeRegistry` interface:

```ts
// test/express-mock-core.d.ts
import type { Mock } from 'my-test-runner';

declare global {
  // The constraint must be written exactly like this.
  interface ExpressMockTypeRegistry<T extends (...args: any[]) => any> {
    fn: Mock<T>;
  }
}
```

## Documentation

- Setup:
  [Other test runners](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/getting-started/other-runners.md)
- Reference:
  [Exports](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/exports.md),
  [Request](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/request.md),
  [Response](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/response.md),
  [App and router](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/app-and-router.md),
  [Types](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/types.md),
  [Known limitations](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/reference/limitations.md)
- Guides:
  [Route handlers](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/route-handlers.mdx),
  [Middleware](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/middleware.mdx),
  [Router registration](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/router-registration.mdx),
  [Error handlers](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/error-handlers.mdx),
  [Async handlers](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/async-handlers.mdx),
  [Request data](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/request-data.mdx),
  [Resetting mocks](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/guides/resetting-mocks.mdx)
- [Migrating from jest-express 1.x](https://github.com/jest-express/jest-express/blob/master/site/src/content/docs/migrating-to-2.md)
