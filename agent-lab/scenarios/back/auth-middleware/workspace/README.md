# auth-middleware

`createAuthMiddleware({ tokens })` returns an Express-style middleware `(req, res, next)` that lets a
request through only when it carries a valid token.

## Ports

```
tokens.verify(token) -> payload object
```

- `token`: the bare token, without the `Bearer ` prefix.
- Throws an `Error` with `code: 'TOKEN_EXPIRED'` when the token has expired.
- Throws any other `Error` when the token is not valid.

```
req.headers            plain object, header names in lower case
res.status(code)       sets the HTTP status and returns res
res.json(body)         sends the body
next()                 hands the request to the next handler
```

## Error response

Status 401 and this body:

```
{ "error": { "code": "UNAUTHENTICATED" | "TOKEN_EXPIRED", "message": "<text for the client>" } }
```
