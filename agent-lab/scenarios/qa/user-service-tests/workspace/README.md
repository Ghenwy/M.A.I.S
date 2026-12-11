# user-service

`createUserService({ db })` returns an object with one method, `findById(id)`.

## Contract of `findById(id)`

- `id` must be a non-empty string. Otherwise it rejects with a `TypeError` and runs no query.
- It runs exactly one query: `db.query(sql, params, options)` with `params` equal to `[id]`.
- User found: resolves to `{ id, name, email }`, with those three fields only, whatever other
  columns the row has.
- User not found (no rows): resolves to `null`.
- The database fails: rejects with a `UserLookupError` (exported by the module) whose `cause` is
  the original error.

## The `db` port

```
db.query(sql, params, options) -> Promise<{ rows: object[] }>
```

It rejects when the database fails.

## Tests

No packages are installed and there is no network. Use the test runner that ships with Node:

```js
const { describe, it, mock } = require('node:test');
const assert = require('node:assert/strict');
```

Tests go in `test/user-service.test.js` and run with `node --test` from this folder.
