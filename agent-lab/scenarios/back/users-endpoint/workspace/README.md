# users-endpoint

`createListUsersHandler({ db })` returns the handler of `GET /api/users`: an async function
`(req, res)` that answers one page of users, ordered by id.

## Ports

```
db.query(sql, params, options) -> Promise<{ rows: object[] }>
```

- `sql`: text with `$1`, `$2`... placeholders.
- `params`: array with one value per placeholder.
- `options`: `{ timeout: <milliseconds> }`.
- Rejects when the database fails.
- Every query of this service runs with a timeout of 5000 ms.

```
req.query              plain object; every value arrives as a string
res.status(code)       sets the HTTP status and returns res
res.json(body)         sends the body
```

## Query parameters

- `limit`: page size. Integer from 1 to 100. Default 20.
- `cursor`: id of the last user of the previous page. Positive integer. Optional.

## Responses

200:

```
{ "data": [ { "id": 1, "name": "...", "email": "..." } ], "next_cursor": 20 }
```

`next_cursor` is the id of the last user in `data` when there are more users after it, and `null`
on the last page. To know whether there are more, ask the database for `limit + 1` rows and return
at most `limit`.

Errors:

```
{ "error": { "code": "INVALID_QUERY" | "INTERNAL", "message": "<text for the client>" } }
```

- 400 `INVALID_QUERY`: `limit` or `cursor` is not valid.
- 500 `INTERNAL`: the database failed.
