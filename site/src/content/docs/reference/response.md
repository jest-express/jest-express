---
title: Response
description: Reference for createResponse(), response properties, Express 5 methods, headers and test helpers.
sidebar:
  order: 3
---

Create a mock Express 5 response with `createResponse()`.

```ts
// Signature
function createResponse(): MockResponse;
```

## Properties

| Property | Initial value | Notes |
| --- | --- | --- |
| `statusCode` | `200` | Updated by `status()`, `sendStatus()` and `redirect()`. |
| `body` | `{}` | Updated by `send()`, `json()`, `jsonp()`, `text()`, `sendStatus()`, `redirect()` and `end(data)` (when `data !== undefined`). |
| `headers` | `Object.create(null)` | Stored response headers, keyed by lower-case header names. |
| `headersSent` | `false` | Updated with `setHeadersSent()`. |
| `locals` | `{}` | Updated with `setLocals()` or direct assignment. |

## Mocked Express methods

### Status and body

| Method | Behavior | Returns |
| --- | --- | --- |
| `res.status(code)` | Validates `code` is an integer in `100`–`999`. Throws `TypeError` for non-integers and `RangeError` outside `100`–`999`, leaving `statusCode` unchanged. Sets `res.statusCode`. | `res` |
| `res.send(body)` | Sets a default `Content-Type` if unset: `text/html; charset=utf-8` for strings, `application/octet-stream` for `Buffer`, `application/json; charset=utf-8` for numbers, booleans and non-null objects (none for `null`/`undefined`). Ignores any legacy second status argument. Sets `res.body`. | `res` |
| `res.json(body)` | Sets `Content-Type: application/json; charset=utf-8` if unset. Sets `res.body`. | `res` |
| `res.jsonp(body)` | Sets `X-Content-Type-Options: nosniff` and `Content-Type: application/json; charset=utf-8` (if unset). Sets `res.body`. | `res` |
| `res.sendStatus(code)` | Calls `res.status(code)`, calls `res.type('txt')` (replacing any previous `Content-Type` with `text/plain; charset=utf-8`), and sets `res.body` to the HTTP status text (or `String(code)` if unknown). | `res` |
| `res.end(data?)` | Sets `res.body = data` when `data !== undefined`; preserves the existing `res.body` when called without data. | `res` |
| `res.text(data?)` | Helper mock (not an Express method). Sets `res.body = data`. | `res` |

### Redirects and location

| Method | Behavior | Returns |
| --- | --- | --- |
| `res.location(url)` | Sets `Location` to `String(url)`. `'back'` is treated as a literal path (Express 5 removed `Referer` lookup). | `res` |
| `res.redirect(url)` / `res.redirect(status, url)` | Defaults `status` to `302`. Calls `res.location(url)`, `res.vary('Accept')`, `res.type('txt')`, `res.status(status)`, sets `Content-Length`, and calls `res.end('<Status>. Redirecting to <Location>')`. Passing `(url, status)` treats the second argument as the URL and throws `TypeError` on the first after setting headers, matching Express 5. | `undefined` |

Because `res.redirect()` delegates through `location`, `vary`, `type`, `status`, `setHeader` and `end`, those mocks also record calls after a redirect.

### Headers

| Method | Behavior | Returns |
| --- | --- | --- |
| `res.set(name, value)` / `res.set(fields)` | Calls `res.setHeader()`. When setting `Content-Type` to a `text/*` media type or `application/json` without a `charset` parameter, appends `; charset=utf-8`. | `res` |
| `res.header(name, value)` / `res.header(fields)` | Delegates to `res.set()`. | `res` |
| `res.setHeader(name, value)` | Stores `res.headers[name.toLowerCase()] = value`. | `res` |
| `res.get(name)` | Reads `res.headers[name.toLowerCase()]` (case-insensitive). `res.getHeader(name)` is also available as a non-mocked method. | header value or `undefined` |
| `res.removeHeader(name)` | Deletes `res.headers[name.toLowerCase()]`. | `res` |
| `res.type(type)` | Resolves known aliases (`html`, `json`, `text`, `txt`, `xml`, `js`, `css`, `csv`, `png`, `jpg`, `jpeg`, `gif`, `svg`, `pdf`, with or without a leading `.`) or passes through values containing `/`, falling back to `application/octet-stream`. Delegates to `res.set('Content-Type', value)`. | `res` |
| `res.vary(field)` | Appends one or more comma-separated header names (or an array of names) to `Vary`, deduplicating case-insensitively and collapsing to `*` if `*` is present. Throws `TypeError` if `field` is missing or contains invalid HTTP token characters. | `res` |
| `res.links(links)` | Formats `<url>; rel="name"` entries (supporting arrays of URLs for repeated `rel` values as in Express 5.1+) and appends to any existing `Link` header via `res.set('Link', ...)`. | `res` |

### Call-recording stubs

These methods are mocks that record calls without emulating HTTP/filesystem side effects:

| Methods | Return value |
| --- | --- |
| `res.append()`, `res.attachment()`, `res.cookie()`, `res.clearCookie()`, `res.format()` | `res` (chainable) |
| `res.download()`, `res.render()`, `res.sendFile()` | `undefined` |

## Test helper methods

| Helper | Description |
| --- | --- |
| `res.setHeadersSent(value)` | Sets `res.headersSent`. |
| `res.setLocals(key, value)` | Sets `res.locals[key] = value`. |
| `res.resetMocked()` | Clears call history, restores default implementations, and resets `statusCode` (`200`), `body` (`{}`), `headers` (empty null-prototype object), `headersSent` (`false`) and `locals` (`{}`). |

## Express 5 removals

`res.sendfile` was removed in Express 5 and is not present; use `res.sendFile`.
