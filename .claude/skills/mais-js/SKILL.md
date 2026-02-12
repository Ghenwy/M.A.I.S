---
name: mais-js
description: "Node.js + modern JavaScript patterns with decision-making principles, framework selection, async patterns, security, and ES6+ features. Use when building Node.js applications, selecting frameworks, implementing async patterns, or applying modern JS patterns with MAIS+ quality standards."
---

# MAIS+ JavaScript & Node.js v2.0

> Principles and decision-making for Node.js + Modern JS development.
> **Learn THINKING, not memorizing patterns. MAIS+ quality.**

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain`: `backend` for APIs, `script` for utilities, `fullstack` for SSR apps.
2. Apply MAIS+ code quality: no `any`, strict mode, typed exports.
3. Use MAIS+ security standards: input validation, parameterized queries, secrets in env.
4. Performance target: < 100ms response time for API endpoints.
5. Apply MAIS+ error handling: centralized, structured, logged with context.

---

## IA-First Contract

**Inputs**:
- Task/context (API, script, full-stack)
- Constraints (deployment, team, existing code)
- Stack preference (if any)

**Constraints**:
- ASK user for preferences when unclear
- Choose framework/pattern based on CONTEXT
- Max compatibility across Node.js versions
- No blocking operations in production

**Outputs**:
- Decision rationale with MAIS+ justification
- Implementation pattern with type safety
- Code examples (minimal, production-ready)

**Quality Gates**:
- Framework choice justified
- Security considered (OWASP)
- Error handling defined
- Async patterns correct

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `JS-NO-CONTEXT` | Task/context unclear | Ask user for specifics |
| `JS-INVALID-FRAMEWORK` | Framework doesn't match requirements | Re-evaluate selection |
| `JS-SYNC-BLOCKING` | Synchronous operation in hot path | Convert to async |
| `JS-UNVALIDATED-INPUT` | Missing input validation | Add validation layer |

---

## 1. Framework Decision Tree (2025)

```
What are you building?
│
├── Edge/Serverless (Cloudflare, Vercel)
│   └── Hono (zero-deps, ultra-fast cold starts)
│       MAIS+ Rating: ★★★★★ (Performance)
│
├── High Performance API
│   └── Fastify (2-3x faster than Express)
│       MAIS+ Rating: ★★★★★ (Speed)
│
├── Enterprise/Structured
│   └── NestJS (DI, decorators, TypeScript-first)
│       MAIS+ Rating: ★★★★☆ (Structure)
│
├── Legacy/Max Ecosystem
│   └── Express (mature, most middleware)
│       MAIS+ Rating: ★★★☆☆ (Ecosystem)
│
└── Full-stack with frontend
    └── Next.js API Routes or tRPC
        MAIS+ Rating: ★★★★★ (Integration)
```

### Selection Questions
1. Deployment target? (edge/serverless/traditional)
2. Cold start critical? (yes/no)
3. Team experience? (existing/learning)
4. Legacy code to maintain? (yes/no)

---

## 2. Runtime Decision Matrix

| Runtime | Best For | Trade-off | MAIS+ Rating |
|----------|-----------|------------|--------------|
| **Node.js** | General purpose, largest ecosystem | Baseline performance | ★★★★★ |
| **Bun** | Performance, built-in bundler | Newer, smaller ecosystem | ★★★★☆ |
| **Deno** | Security-first, native TypeScript | Smallest ecosystem | ★★★☆☆ |

### Module System
```
ESM (import/export)  → New projects, better tree-shaking
CommonJS (require)    → Legacy, max compatibility
Native TypeScript     → Node 22+ scripts, --experimental-strip-types
```

---

## 3. Layered Architecture (MAIS+ Pattern)

```
Request Flow:
├── Controller/Route Layer
│   ├── HTTP specifics, input validation
│   └── Calls service layer
├── Service Layer
│   ├── Business logic, framework-agnostic
│   └── Calls repository layer
└── Repository Layer
    ├── Data access only, database queries
    └── ORM interactions
```

**MAIS+ Rule**: When to simplify - Scripts, prototypes (ask: "Will this grow?")

---

## 4. Async Patterns Decision

| Pattern | Use When | MAIS+ Recommendation |
|----------|-----------|---------------------|
| `async/await` | Sequential operations | Default choice |
| `Promise.all` | Parallel independent | Use for independent I/O |
| `Promise.allSettled` | Parallel, some may fail | Use for non-critical parallel |
| `Promise.race` | Timeout/first wins | Use for fallback sources |
| `Promise.any` | First success | Use for redundant sources |

### Event Loop Rules (MAIS+ Critical)
```
I/O-bound (async helps): DB, HTTP, FS, network
CPU-bound (use workers): Crypto, image processing, calculations

NEVER: fs.readFileSync, crypto.pbkdf2Sync in production
MAIS+ Rule: If it blocks > 1ms, move to worker
```

---

## 5. Error Handling Strategy (MAIS+ Standard)

### Centralized Pattern
```
1. Custom error classes (extend Error)
2. Throw from any layer
3. Catch at top level (middleware)
4. Format consistent response
5. Log with correlation ID
```

### MAIS+ Error Response Format
```javascript
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "User-friendly message",
    "correlationId": "abc-123",
    "timestamp": "2026-02-12T10:00:00Z"
  }
}
```

### Status Codes
| Situation | Status | MAIS+ Color |
|-----------|--------|-------------|
| Bad input | 400 | mais-lime |
| No auth | 401 | mais-navy |
| No permission | 403 | mais-navy |
| Not found | 404 | mais-sky |
| Conflict | 409 | mais-lime |
| Validation fail | 422 | mais-lime |
| Server error | 500 | mais-navy |

---

## 6. Security Checklist (MAIS+ Mandatory)

- [ ] Input validation (all boundaries)
- [ ] Parameterized queries (no SQL concatenation)
- [ ] Password hashing (bcrypt/argon2)
- [ ] JWT verification (signature + expiry)
- [ ] Rate limiting
- [ ] Security headers (Helmet.js)
- [ ] HTTPS only (production)
- [ ] CORS configured
- [ ] Secrets in env vars only
- [ ] Dependency audits

**MAIS+ Mindset**: Trust nothing (query params, body, headers, cookies, uploads, external APIs)

---

## 7. Validation Principles

### Where to Validate
```
API entry point → Request body/params
Before DB       → Business rules
External data   → API responses, files
Startup         → Environment variables
```

### Library Selection (MAIS+ Recommendations)
| Library | Best For | MAIS+ Rating |
|----------|-----------|--------------|
| **Zod** | TypeScript, type inference | ★★★★★ |
| **Valibot** | Smaller bundles | ★★★★☆ |
| **ArkType** | Performance critical | ★★★★☆ |
| **Yup** | React Forms legacy | ★★★☆☆ |

**MAIS+ Rule**: Fail fast, be specific, never trust.

---

## 8. Modern JS Patterns (ES6+)

### Destructuring
```javascript
// Object
const { name, email } = user;
const { name: userName, age = 25 } = user;
const { id, ...rest } = user;

// Array
const [first, second] = array;
const [head, ...tail] = array;

// Swap
[a, b] = [b, a];
```

### Spread/Rest
```javascript
// Spread (shallow copy, combine)
const copy = { ...obj };
const combined = { ...defaults, ...user };
const arr = [...arr1, ...arr2];

// Rest (collect)
function sum(...numbers) { }
const { id, ...userData } = user;
```

### Optional Chaining & Nullish
```javascript
// Optional chaining
const city = user?.address?.city;
const result = obj.method?.();

// Nullish coalescing (??)
const value = input ?? 'default';
// Differs from ||: 0 ?? 'default' = 0 (not 'default')
```

### Async Patterns
```javascript
// Sequential
async function sequential() {
  const a = await fetchA();
  const b = await fetchB();
  return [a, b];
}

// Parallel (MAIS+ preferred for independent ops)
async function parallel() {
  const [a, b] = await Promise.all([fetchA(), fetchB()]);
  return [a, b];
}

// Retry (MAIS+ pattern)
async function retry(fn, times = 3, delay = 1000) {
  for (let i = 0; i < times; i++) {
    try { return await fn(); }
    catch { 
      if (i === times - 1) throw;
      await new Promise(r => setTimeout(r, delay * (i + 1)));
    }
  }
}
```

---

## 9. Testing Strategy (MAIS+)

| Type | Purpose | Tools | Coverage Target |
|------|---------|-------|-----------------|
| Unit | Business logic | node:test, Vitest | 80% |
| Integration | API endpoints | Supertest | 70% |
| E2E | Full flows | Playwright | Critical paths |

### What to Test (MAIS+ Priorities)
1. Critical paths (auth, payments, core business)
2. Edge cases (empty inputs, boundaries)
3. Error handling
4. Skip: Framework code, trivial getters

---

## 10. Anti-Patterns (MAIS+ Prohibited)

### ❌ DON'T
- Use Express for edge projects (use Hono)
- Use sync methods in production (fs.readFileSync)
- Put business logic in controllers
- Skip input validation
- Hardcode secrets
- Trust external data
- Block event loop (CPU work on main thread)
- `var` (use const/let)

### ✅ DO
- Choose framework based on context
- Ask user for preferences
- Use layered architecture for growing projects
- Validate all inputs
- Environment variables for secrets
- Profile before optimizing
- Use const by default, let when reassigning

---

## 11. Quick Reference

### ES6+ Essentials
```javascript
// Arrow function
const fn = (x) => x * 2;

// Template literal
const msg = `Hello ${name}`;

// Array methods
const filtered = arr.filter(x => x.active);
const mapped = arr.map(x => x.name);
const reduced = arr.reduce((sum, x) => sum + x.value, 0);

// Optional chaining
const value = obj?.nested?.property ?? 'default';
```

### Node.js Best Practices (MAIS+)
```javascript
// Error handling middleware
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message,
      correlationId: req.id
    }
  });
  console.error({ err, correlationId: req.id }); // Structured logging
});

// Validation example (Zod)
const schema = z.object({
  email: z.string().email(),
  age: z.number().min(18)
});

// Secure env var access (MAIS+ pattern)
const config = {
  port: process.env.PORT ?? 3000,
  jwtSecret: process.env.JWT_SECRET ?? (() => {
    throw new Error('JWT_SECRET required');
  })()
};
```

---

## 12. Decision Checklist

Before implementing:
- [ ] Asked user about stack preference?
- [ ] Framework matches THIS context (not default)?
- [ ] Deployment target considered?
- [ ] Error handling strategy defined?
- [ ] Validation points identified?
- [ ] Security requirements addressed?
- [ ] Async patterns correct?

---

## Quality Rules (MAIS+)

1. **THINK FIRST**: Every project deserves fresh consideration
2. **CONTEXT > DEFAULTS**: Choose based on requirements
3. **SECURITY BY DEFAULT**: Validate, sanitize, error-safe
4. **ASYNC EVERYWHERE**: Never block event loop
5. **LAYERED FOR GROWTH**: Simple for scripts, structured for apps
6. **PURE FUNCTIONS**: Easier to test, reason about
7. **CONST BY DEFAULT**: Use let only when reassigning

---

*mais-js v2.0 | MAIS+ Framework | Node.js + Modern JavaScript Patterns*
