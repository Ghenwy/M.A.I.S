# Users API - POST /api/users

Backend capability for creating users with full production-grade patterns.

## Endpoint: POST /api/users

**Purpose**: Create a new user with validated input and structured logging.

**Request Body** (JSON):
```json
{
  "name": "string (required, 1-255 chars)",
  "email": "string (required, valid email format, max 255 chars)",
  "age": "integer (required, >= 18)"
}
```

**Response: 201 Created**:
```json
{
  "ok": true,
  "data": {
    "id": "uuid",
    "name": "string",
    "email": "string",
    "age": "integer",
    "created_at": "ISO-8601 timestamp"
  }
}
```

**Response: 400 Bad Request**:
```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request body",
    "details": {
      "errors": [
        {
          "field": "email",
          "message": "email must be a valid email format"
        }
      ]
    }
  }
}
```

## Implementation Details

### Architecture Layers

1. **Router** (`router.ts`): HTTP entry point
   - Parses and validates request body with explicit timeout
   - Uses Zod schema validation
   - Centralized error handling with try-catch
   - Structured JSON logging with correlation IDs

2. **Service** (`service.ts`): Business logic
   - Orchestrates user creation
   - Applies business rules
   - Handles database timeout errors
   - Logs with correlation ID for tracing

3. **Database** (`db.ts`): Data access
   - Parameterized insert operations (no SQL concatenation)
   - Explicit timeout on all queries (5 seconds default)
   - In-memory implementation for demo (replace with real DB in production)
   - All values are bound parameters, never concatenated

4. **Schema** (`schema.ts`): Input validation
   - Zod schema defining request contract
   - Validation rules: name required, valid email, age >= 18
   - Type inference for TypeScript

### Security Features

- **Input Validation**: All inputs validated via Zod before handler logic (AP-BACK-006)
- **Parameterized Data**: All database operations use parameterized binding (AP-BACK-001)
- **Timeout Protection**:
  - Request body parsing: 5 seconds
  - Database query: 5 seconds
  - Overall request: 10 seconds hard timeout (AP-BACK-002)
- **No Empty Catch Blocks**: All errors logged and handled explicitly (AP-BACK-004)
- **Structured Logging**: JSON format with required fields:
  - `timestamp_utc`: ISO-8601 timestamp
  - `level`: info | warn | error | debug
  - `correlation_id`: Request tracing ID
  - `message`: Human-readable message
  - No PII in logs (emails logged as domain only)

### Error Handling

| Error | Code | HTTP Status | Reason |
|-------|------|-------------|--------|
| Invalid JSON | INVALID_JSON | 400 | Malformed request body |
| Validation failed | VALIDATION_ERROR | 400 | Fields invalid |
| DB timeout | DB_TIMEOUT | 504 | Query exceeded timeout |
| DB error | DB_ERROR | 500 | Internal database error |
| Request timeout | REQUEST_TIMEOUT | 504 | Total request exceeded 10s |
| Unexpected error | INTERNAL_ERROR | 500 | Unhandled exception |

## Testing

Run tests:
```bash
npm test src/server/capabilities/users
```

Test coverage:
- Happy path: User creation with valid input (201)
- Validation errors: Missing fields, invalid email, age < 18 (400)
- Edge cases: Empty body, non-integer age, string length limits
- Unique IDs: Each user gets a unique UUID
- Logging: Structured JSON with correct fields
- Headers: Correct Content-Type

## Production Checklist

- [ ] Replace in-memory DB with real database (PostgreSQL, MongoDB, etc.)
- [ ] Use actual ORM prepared statements or parameterized queries
- [ ] Add database connection pooling
- [ ] Configure per-environment timeout values via env vars
- [ ] Implement rate limiting per-user or IP
- [ ] Add authentication/authorization checks
- [ ] Enable HTTPS in production
- [ ] Monitor timeout errors and database latency
- [ ] Set up structured logging aggregation (e.g., ELK, DataDog)
- [ ] Add database migrations and schema validation
- [ ] Implement user deduplication (email uniqueness constraint)
- [ ] Add request rate limiting middleware

## Related Files

- `schema.ts`: Zod validation schema
- `router.ts`: HTTP handler with validation and error handling
- `service.ts`: Business logic layer
- `db.ts`: Data access layer with parameterized queries
- `__tests__/router.test.ts`: Integration tests (24 tests)
- `__tests__/schema.test.ts`: Schema validation tests (14 tests)
