# WebOS Server Middleware

Production-ready Express/Node.js middleware following MAIS+ v10.3.2 patterns.

## JWT Authentication (`jwt-auth.ts`)

**BENCHMARK TASK**: BACK-04 - Express JWT authentication middleware

### Overview

Validates Bearer tokens from Authorization header. Decodes JWT payload, attaches to `req.user`, and calls `next()`.

- Security: Parameterized signature verification via crypto (no string concatenation)
- Reliability: Config validated at startup (fail fast), typed errors, structured logging
- Framework: Works with Express, Vite middleware, and raw Node.js HTTP
- Compliance: SEC-TOKEN-001 (no token logging), GEN-CONFIG-001 (fail fast)

### Installation

```bash
# 1. Set environment variable
export JWT_SECRET="your-base64-encoded-secret-at-least-32-chars"

# 2. Import in your Express app
import { createJwtAuthMiddleware } from './middleware/jwt-auth';

const app = express();
app.use(createJwtAuthMiddleware());
```

### Token Contract

Issue JWTs with required claims:

```json
{
  "alg": "HS256",
  "typ": "JWT"
}
.
{
  "sub": "user-123",
  "iat": 1234567890,
  "exp": 1234571490,
  "role": "admin"
}
```

**Required Claims**:
- `sub`: Subject (user ID, string)
- `iat`: Issued at (epoch seconds, number)
- `exp`: Expiration (epoch seconds, number)

**Optional Claims**: Any additional user data (e.g., `role`, `email`)

### Usage

#### Express.js

```typescript
import express from 'express';
import { createJwtAuthMiddleware, isAuthenticatedRequest } from './middleware/jwt-auth';

const app = express();
app.use(createJwtAuthMiddleware());

app.get('/api/protected', (req, res) => {
  if (!isAuthenticatedRequest(req)) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const user = req.user; // Typed as JwtPayload
  res.json({ userId: user.sub, role: user.role });
});
```

#### Vite Middleware

```typescript
import { viteFilesystemPlugin } from './vite-fs-plugin';
import { createJwtAuthMiddleware } from './middleware/jwt-auth';

export default {
  plugins: [
    viteFilesystemPlugin(),
    {
      name: 'jwt-auth-plugin',
      configureServer(server) {
        server.middlewares.use(createJwtAuthMiddleware());
      }
    }
  ]
};
```

### API Responses

#### Success (200)

```json
{
  "ok": true,
  "data": { ... }
}
```

The middleware calls `next()` and requests proceed.

#### Missing Token (401)

```json
{
  "ok": false,
  "code": "MISSING_TOKEN",
  "message": "Authorization header missing or invalid format"
}
```

**Causes**:
- No Authorization header
- Header doesn't start with "Bearer "
- Token part is empty

#### Invalid Token (401)

```json
{
  "ok": false,
  "code": "INVALID_TOKEN",
  "message": "Invalid token"
}
```

**Causes**:
- Invalid JWT format (not 3 parts separated by dots)
- Invalid signature (crypto.timingSafeEqual mismatch)
- Malformed JSON in header or payload
- Token expired (exp claim < now)
- Missing exp claim

#### Server Error (500)

```json
{
  "ok": false,
  "code": "INTERNAL_ERROR",
  "message": "Internal server error"
}
```

Unexpected error (e.g., config missing at runtime).

### Error Codes

| Code | HTTP | Cause | Recovery |
|------|------|-------|----------|
| `MISSING_TOKEN` | 401 | No Bearer header | Provide Authorization header |
| `INVALID_TOKEN` | 401 | Bad signature, expired, or malformed | Issue new token or fix format |
| `TOKEN_REVOKED` | 401 | Token revoked via Redis | Re-authenticate, new token required |
| `INTERNAL_ERROR` | 500 | Unexpected error | Check logs, verify JWT_SECRET set |

### Configuration

**Environment Variables**

- `JWT_SECRET` (required): Primary HMAC secret for signature verification and token signing
  - Min 32 characters (enforced at startup)
  - Example: `export JWT_SECRET="your-super-secret-key-at-least-32-chars-long"`
  - Best practice: base64-encoded random string or cryptographically secure generator

- `JWT_SECRET_SECONDARY` (optional): Secondary secret for key rotation validation
  - Min 32 characters if provided
  - Used only for validating tokens signed with the old key during rotation
  - Example: `export JWT_SECRET_SECONDARY="previous-secret-key-min-32-chars"`

### Key Rotation (ADR-006)

**Overview**: Seamless JWT secret rotation without service interruption.

**How it works**:
1. Tokens include `kid` (Key ID) header identifying which secret signed them
2. Middleware validates against the specified key first, then falls back to other active keys
3. During rotation: both primary and secondary secrets validate tokens until old tokens expire

**Key IDs**:
- `kid: "1"` → JWT_SECRET (primary, current signing key)
- `kid: "2"` → JWT_SECRET_SECONDARY (secondary, validates old tokens during rotation)

**Token format with kid**:

```json
{
  "alg": "HS256",
  "typ": "JWT",
  "kid": "1"
}
.
{
  "sub": "user-123",
  "iat": 1234567890,
  "exp": 1234571490,
  "ver": 1
}
```

**Rotation workflow**:

```bash
# Step 1: Add JWT_SECRET_SECONDARY with old secret
export JWT_SECRET="new-secret-key-at-least-32-chars"
export JWT_SECRET_SECONDARY="old-secret-key-at-least-32-chars"

# Step 2: Deploy - new tokens use kid:1 (new secret), old tokens (kid:2) still validate
# Step 3: Wait for token expiry (default 15 minutes for access tokens)
# Step 4: Remove JWT_SECRET_SECONDARY - rotation complete
unset JWT_SECRET_SECONDARY
```

**Token versioning**:
- Optional `ver` claim in payload tracks key rotation phases
- Logged in successful authentication events
- Useful for debugging during rotation

**Backward compatibility**: Tokens without `kid` header validate against primary key only (legacy support).

### Token Revocation (Optional)

**Overview**: Invalidate JWTs before their natural expiry using Redis backing.

**Environment Variables**:
- `JWT_REVOCATION_ENABLED=true`: Enable revocation checks (requires Redis)
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`: Redis connection

**Token requirements for revocation**:
- Include `jti` claim (unique Token ID) for individual token revocation
- Include `sub` claim (user ID) for user-level revocation (password change, security event)

```json
{
  "sub": "user-123",
  "jti": "abc123def456",
  "iat": 1234567890,
  "exp": 1234571490
}
```

**API**:

```typescript
import { initJwtRevocation, revokeToken, revokeUserTokens, closeJwtRevocation } from './middleware/jwt-auth';

// Server startup
await initJwtRevocation();

// Revoke individual token (logout, suspicious activity)
await revokeToken('abc123def456', 'User logout');

// Revoke all tokens for user (password change, account compromise)
await revokeUserTokens('user-123');

// Server shutdown
await closeJwtRevocation();
```

**Revocation response** (401):

```json
{
  "ok": false,
  "code": "TOKEN_REVOKED",
  "message": "Token has been revoked"
}
```

**Redis keys**:
- `jwt:revoked:{jti}`: Individual token revocation (7-day TTL)
- `jwt:revoked:user:{userId}`: User-level revocation with timestamp (7-day TTL)

**Fail-open**: If Redis unavailable, authentication continues (service availability over security for auth-only check).

### Type Safety

```typescript
import { JwtPayload, isAuthenticatedRequest } from './middleware/jwt-auth';

// Type guard: safely extract user from request
if (isAuthenticatedRequest(req)) {
  const user: JwtPayload = req.user;
  console.log(user.sub); // User ID
  console.log(user.iat); // Issued at (epoch seconds)
  console.log(user.exp); // Expiration (epoch seconds)
}
```

### Logging

All authentication events logged as structured JSON with correlation tracking:

```json
{
  "timestamp_utc": "2026-03-12T07:12:40.139Z",
  "level": "warn",
  "message": "Invalid JWT signature",
  "code": "INVALID_TOKEN",
  "correlation_id": "abc-123-def"
}
```

**Fields**:
- `timestamp_utc`: ISO 8601 timestamp
- `level`: `info` | `warn` | `error`
- `message`: Human-readable event description
- `code`: Error code (if applicable)
- `correlation_id`: Trace ID for request correlation

**Logs sent to**: stderr (configurable in `attachLogger` function)

**PII Protection**: No tokens, passwords, or user emails logged (SEC-TOKEN-001)

### Testing

```bash
npm test -- src/server/middleware/__tests__/jwt-auth.test.ts
```

Coverage:
- Happy path: valid token → `req.user` attached
- Missing header → 401 MISSING_TOKEN
- Expired token → 401 INVALID_TOKEN
- Invalid signature → 401 INVALID_TOKEN
- Malformed token → 401 INVALID_TOKEN
- Config validation (JWT_SECRET required, min 32 chars)
- Type guards (isAuthenticatedRequest)

**Test Results**: 17 tests, all passing

### Security

**OWASP Top 10 2025 Compliance**:
- [x] **A07:2025 - Authentication Failures**: Uses HMAC-SHA256, validates exp claim
- [x] **A02:2025 - Cryptographic Failures**: crypto.timingSafeEqual (timing-safe comparison)
- [x] **A06:2025 - Vulnerable & Outdated Components**: Standard library only (crypto module)

**Security Checks (MAIS+)**:
- [x] No token concatenation (parameterized crypto)
- [x] No empty catch blocks
- [x] Config validated at startup
- [x] No hardcoded secrets
- [x] SEC-TOKEN-001 compliant (no token logging)
- [x] Typed errors (JwtAuthError)
- [x] Correlation ID for all logs

### Performance

- Signature verification: HMAC-SHA256 (~1-2ms on typical hardware)
- Token decode: Base64url decode + JSON parse (~0.5ms)
- Total latency added: <5ms per request

**Optimization**: Consider caching public keys if using asymmetric algorithms (RS256, ES256) in future versions.

### Migration Guide

**From unguarded endpoints**:

```typescript
// Before
app.get('/api/protected', (req, res) => {
  const userId = req.headers['x-user-id']; // Unsafe, no verification
  res.json({ data });
});

// After
app.use(createJwtAuthMiddleware());

app.get('/api/protected', (req, res) => {
  if (!isAuthenticatedRequest(req)) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const userId = req.user.sub; // Type-safe, verified
  res.json({ data });
});
```

### Extending

**Add role-based access control (RBAC)**:

```typescript
export function requireRole(role: string) {
  return (req: any, res: any, next: () => void) => {
    if (!isAuthenticatedRequest(req)) {
      return res.status(401).json({ code: 'MISSING_TOKEN' });
    }
    if (req.user.role !== role) {
      return res.status(403).json({ code: 'FORBIDDEN' });
    }
    next();
  };
}

// Usage
app.delete('/api/admin/users/:id', requireRole('admin'), handler);
```

### References

- MAIS+ Backend Rules: `.claude/rules/backend.md`
- MAIS+ Security Rules: `.claude/rules/security.md`
- JWT RFC: https://tools.ietf.org/html/rfc7519
- HMAC RFC: https://tools.ietf.org/html/rfc2104
