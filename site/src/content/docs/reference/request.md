---
title: Request
description: Reference for createRequest(), request properties, getters, negotiation methods and test helpers.
sidebar:
  order: 2
---

Create a mock Express 5 request with `createRequest(url?, options?)`.

```ts
// Signature
function createRequest(url?: string | null, options?: RequestOptions): MockRequest;
```

## `RequestOptions`

| Option | Type | Description |
| --- | --- | --- |
| `method` | `'GET' \| 'POST' \| 'DELETE' \| 'PATCH' \| 'PUT' \| 'HEAD' \| 'OPTIONS' \| 'CONNECT'` | HTTP method. Applied when `url` is a string. |
| `headers` | `Record<string, string \| string[] \| undefined>` | Request headers (stored with lower-case keys). Applied when `url` is a string. `Host` and the `Accept*` headers must be single strings, as on a real Node request; an array `Host` makes `createRequest()` throw, and an array `Accept*` makes the matching `req.accepts*()` method throw. |
| `app` | `MockExpress` | Express app instance bound to `req.app`. Defaults to a new mock app. |

Because `createRequest()` forwards `options.method` and `options.headers` through `setUrl()`, those two options only take effect when `url` is a string. When calling `createRequest()` without a URL, use `req.setMethod()` and `req.setHeaders()` or pass `'/'`.

## Properties and getters

| Property | Initial value | Notes |
| --- | --- | --- |
| `app` | `options.app` or new `MockExpress` | Used by `req.host` to read the compiled `trust proxy` setting without recording a call on `app.get`. |
| `baseUrl` | `''` | Updated with `setBaseUrl()`. |
| `body` | `undefined` | Updated with `setBody()` or direct assignment. |
| `cookies` | `{}` | Updated with `setCookies()`. |
| `fresh` | `false` | Updated with `setFresh()`. |
| `headers` | `{}` | Header keys are stored lower-case. |
| `host` | getter (`string \| undefined`) | Returns the `Host` header including port, or `X-Forwarded-Host` when `app` trusts the proxy. A comma-separated list contributes its first value, with trailing whitespace removed. `undefined` if no host header is set. |
| `hostname` | getter (`string \| undefined`) | Returns the override from `setHostname()`, or `req.host` with the port removed (preserving IPv6 brackets such as `[::1]`). `undefined` if no host is present. |
| `ip` | `'::1'` | Updated with `setIp()`. Passed to the `trust proxy` function by `req.host`. |
| `ips` | `[]` | Appended to with `setIps()`. |
| `method` | `'GET'` | Updated via `options.method` or `setMethod()`. |
| `originalUrl` | `''` | Set to `pathname + search` by `setUrl()`, preserving raw `..` segments and non-ASCII characters. |
| `params` | `Object.create(null)` | Null-prototype object. Updated with `setParams()`. |
| `path` | `''` | Raw pathname from `setUrl()` or `setPath()`. |
| `protocol` | `'http'` | Set from the scheme of an absolute URL in `setUrl()` or with `setProtocol()`. |
| `query` | getter (null-prototype object) | Parsed with Node's `querystring.parse` (Express 5 simple parser: repeated keys become arrays). Returns a fresh object with cloned arrays on every read; assigning to `req.query` throws `TypeError` in strict mode. |
| `route` | `{}` | Updated with `setRoute()`. |
| `secure` | `false` | Set to `true` for `https:` URLs in `setUrl()` or with `setSecure()`. |
| `signedCookies` | `{}` | Updated with `setSignedCookies()`. |
| `stale` | `false` | Updated with `setStale()`. |
| `subdomains` | `[]` | Computed from `req.hostname` on `setUrl()` (segments before the last two labels). Appended to with `setSubdomains()`. |
| `xhr` | `false` | Updated with `setXhr()`. |

## Mocked Express methods

| Method | Behavior |
| --- | --- |
| `req.get(name)` / `req.header(name)` | Same mock function. Reads `req.headers[name.toLowerCase()]`. |
| `req.accepts(...types)` | Negotiates against `Accept` (supports q-values, wildcards, quoted parameters and extension aliases). With no arguments, returns accepted media types in preference order (excluding `q=0`, defaulting to `['*/*']`). With arguments or an array, returns the best matching caller spelling or `false`. |
| `req.acceptsCharsets(...charsets)` | Negotiates against `Accept-Charset`. Defaults to `['*']` when no header is set. |
| `req.acceptsEncodings(...encodings)` | Negotiates against `Accept-Encoding`, adding implicit `identity` when neither `identity` nor `*` is listed. |
| `req.acceptsLanguages(...languages)` | Negotiates against `Accept-Language`, matching exact tags and primary language prefixes. Defaults to `['*']` when no header is set. |
| `req.is(...types)` | Matches `Content-Type` using Express 5 / `type-is` rules (MIME types, `text/*` wildcards, `+json` suffixes, `'urlencoded'`, `'multipart'`, and extension aliases). Returns `null` if no body is present (`req.body === undefined`, no `Transfer-Encoding`, and no numeric `Content-Length`). Returns the matching argument (or actual media type for wildcard/suffix matches) or `false`. |
| `req.range(size, options?)` | Call-recording stub; returns `undefined`. Override with `mockReturnValue()` when needed. |

## Test helper methods

Helpers marked `keyOrRecord` accept either `(key: string, value?: string)` or `(record: Record<string, string>)`.

| Helper | Description |
| --- | --- |
| `req.setUrl(url, options?)` | Parses `url` into `path`, `originalUrl`, `query`, `protocol`, `secure` and `subdomains`. Applies `options.headers` (replacing `req.headers` with lower-case keys) and `options.method`. For absolute URLs, sets `headers.host` unless `options.headers` supplies a `Host` header. |
| `req.setHeaders(keyOrRecord, value?)` | Merges headers into `req.headers` with lower-case keys. |
| `req.setBody(value)` | Sets `req.body`. |
| `req.setParams(keyOrRecord, value?)` | Merges entries into `req.params`. |
| `req.setQuery(keyOrRecord, value?)` | Merges entries into the backing query store read by `req.query`. |
| `req.setHostname(value)` | Overrides the `req.hostname` getter until `req.resetMocked()`. |
| `req.setMethod(value)` | Sets `req.method`. |
| `req.setPath(value)` | Sets `req.path`. |
| `req.setOriginalUrl(value)` | Sets `req.originalUrl`. |
| `req.setBaseUrl(value)` | Sets `req.baseUrl`. |
| `req.setProtocol(value)` | Sets `req.protocol`. |
| `req.setCookies(keyOrRecord, value?)` | Merges entries into `req.cookies`. |
| `req.setSignedCookies(keyOrRecord, value?)` | Merges entries into `req.signedCookies`. |
| `req.setRoute(keyOrRecord, value?)` | Merges entries into `req.route`. |
| `req.setIp(value)` | Sets `req.ip`. |
| `req.setIps(value)` | Pushes a single IP string onto `req.ips`. |
| `req.setSubdomains(value)` | Pushes a single subdomain string onto `req.subdomains`. |
| `req.setFresh(value)` | Sets `req.fresh`. |
| `req.setStale(value)` | Sets `req.stale`. |
| `req.setSecure(value)` | Sets `req.secure`. |
| `req.setXhr(value)` | Sets `req.xhr`. |
| `req.resetMocked()` | Resets all properties and mocks, restores default implementations, and replays the constructor `url` and `options` if the request was created with a string URL. |

## Express 5 removals

These Express 4 methods are intentionally absent: `req.param()`, `req.acceptsCharset()`, `req.acceptsEncoding()`, `req.acceptsLanguage()`.
