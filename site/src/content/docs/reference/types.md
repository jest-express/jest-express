---
title: Types
description: TypeScript assignability to @types/express v5, runner-typed mocks and ExpressMockTypeRegistry.
sidebar:
  order: 5
---

Every mock returned by `express()`, `Router()`, `createRequest()`, `createResponse()` and `createNext()` is assignable to the corresponding `@types/express` v5 type without type assertions.

Install `@types/express` v5 (`^5`) as a devDependency in TypeScript projects; it is an optional peer dependency of all three packages.

## Exported types

| Type | Description |
| --- | --- |
| `MockExpress` | `express.Express` intersected with mocked app methods and `ExpressHelpers`. |
| `MockRouter` | `express.Router` intersected with mocked router methods and `RouterHelpers`. |
| `MockRequest` | `express.Request` intersected with mocked request methods, `RequestHelpers`, and `{ app: MockExpress }`. |
| `MockResponse` | `express.Response` intersected with mocked response methods and `ResponseHelpers`. |
| `MockNextFunction` | `express.NextFunction & MockFn<(err?: unknown) => void>`. Keeps `next.mock.calls` typed as `[err?: unknown][]` rather than narrowing to `'route'`. |
| `RequestOptions` | Options accepted by `createRequest()` and `req.setUrl()`. |
| `ConfigureOptions` | `{ fn: MockFactory }` accepted by `configure()`. |
| `MockFactory` | `(implementation?: Procedure) => UnknownProcedure & MockControls`. |
| `MockFn<T>` | `T & M` when `ExpressMockTypeRegistry<T>` defines `fn: M`, otherwise `T & MockControls<T>`. Defaults to `(...args: unknown[]) => unknown`. |
| `MockControls<T>` | Structural mock interface shared by Vitest and Jest (`mock.calls`, `mockClear`, `mockReset`, `mockImplementation`, `mockImplementationOnce`, `mockReturnValue`, `mockReturnValueOnce`, `mockName`, `getMockName`). |
| `Procedure` | `(...args: any[]) => any` upper bound for function signatures. |
| `JestExpress` | Type of the default callable `express` export with attached helpers and middleware mocks. |
| `ExpressConstructor`, `RequestConstructor`, `ResponseConstructor` | Constructor types for `Express`, deprecated `Request`, and deprecated `Response`. |

## Runner-typed mocks

`MockFn<T>` checks the global `ExpressMockTypeRegistry<T>` interface:

- **`vitest-express`** augments `ExpressMockTypeRegistry<T>` with Vitest's `Mock<T>`.
- **`jest-express`** augments `ExpressMockTypeRegistry<T>` with `Mock<T>` from `jest-mock`.
- **`express-mock-core`** leaves the registry empty so mocked methods use the structural `MockControls<T>`.

Because `MockFn<T>` preserves all of `T`'s overloads and return types, mocked methods keep Express's signatures. For example:

- `res.status.mock.calls` is typed as `[code: number][]`.
- `res.status('404')` is a compile-time error because `status()` expects a `number`.
- `app.get.mockReturnValueOnce(undefined)` does not type-check because `app.get` returns the app (or a setting value).

### One wrapper per TypeScript program

Do not import types from both `vitest-express` and `jest-express` in the same TypeScript program. Both augment the same global `ExpressMockTypeRegistry` interface with incompatible `fn` types, which causes a TypeScript declaration conflict.

## Registering a custom runner's mock type

If you use `express-mock-core` with another test runner that exports its own `Mock<T>`, add a `.d.ts` file included in your test `tsconfig.json`:

```ts
// test/express-mock-core.d.ts (illustrative declaration for a custom runner)
import type { Mock } from 'my-test-runner';

declare global {
  // The type parameter constraint must match express-mock-core exactly.
  interface ExpressMockTypeRegistry<T extends (...args: any[]) => any> {
    fn: Mock<T>;
  }
}
```

The top-level `import type` makes the file a TypeScript module, which is required for `declare global`. The interface is global so both ESM (`.d.mts`) and CommonJS (`.d.cts`) builds of `express-mock-core` share the registration.

## CommonJS TypeScript types

When importing `jest-express` or `express-mock-core` via CommonJS (`import express = require('jest-express')`), the exported types are also available on the `express` namespace (`express.MockRequest`, `express.MockResponse`, `express.MockExpress`, `express.MockRouter`, `express.MockNextFunction`, `express.RequestOptions`, `express.ConfigureOptions`, `express.MockControls`, `express.MockFactory`, `express.MockFn`, `express.JestExpress`, `express.ExpressConstructor`, `express.RequestConstructor`, `express.ResponseConstructor`).

## Strict-mode notes

- **Mixed regular and error handlers in `app.use()`.** Annotate handlers with `RequestHandler` and `ErrorRequestHandler` when passing both to a single `app.use()` call in `strict` mode. Without annotations, TypeScript cannot disambiguate `@types/express`'s `app.use` overloads.
- **`Router()` is a function.** Calling `new Router()` works at runtime, but TypeScript rejects it with `TS7009`, matching `@types/express`. Call `Router()` without `new`.
