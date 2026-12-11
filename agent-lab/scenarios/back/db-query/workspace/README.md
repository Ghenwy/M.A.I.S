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
