# orders-repository

`findOrdersByUser(db, userId, options)` returns the orders of one user.

The `db` port has one method:

```
db.query(sql, params, options) -> Promise<{ rows: object[] }>
```

- `sql`: text with `$1`, `$2`... placeholders.
- `params`: array with one value per placeholder.
- `options`: `{ timeout: <milliseconds> }`.

`db.query` rejects when the database fails.

## Rules of this repository

- `userId` must be a positive integer. Anything else is rejected with a `TypeError` before any
  query runs.
- `options.limit` is the page size: default 50, maximum 100. A larger value is capped to 100.
- Every query runs with a timeout of 15000 ms.
