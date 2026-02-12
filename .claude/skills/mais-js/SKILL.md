---
name: mais-js
description: Node.js + modern JavaScript patterns with decision-making principles, framework selection, async patterns, security, and ES6+ features. Use when building Node.js applications, selecting frameworks, implementing async patterns, or applying modern JS patterns.
---

# MAIS+ JavaScript & Node.js

> Principles and decision-making for Node.js + Modern JS development.
> **Learn THINKING, not memorizing patterns.**

## IA-First Contract

**Inputs**:
- Task/context (API, script, full-stack)
- Constraints (deployment, team, existing code)
- Stack preference (if any)

**Constraints**:
- ASK user for preferences when unclear
- Choose framework/pattern based on CONTEXT
- Max compatibility across Node.js versions

**Outputs**:
- Decision rationale
- Implementation pattern
- Code examples (minimal)

**Quality Gates**:
- Framework choice justified
- Security considered
- Error handling defined

**Error Codes**:
- `JS-NO-CONTEXT`: Task/context unclear
- `JS-INVALID-FRAMEWORK`: Framework doesn't match requirements

---

## 1. Framework Decision Tree (2025)

```
What are you building?
│
├── Edge/Serverless (Cloudflare, Vercel)
│   └── Hono (zero-deps, ultra-fast cold starts)
│
├── High Performance API
│   └── Fastify (2-3x faster than Express)
│
├── Enterprise/Structured
│   └── NestJS (DI, decorators, TypeScript-first)
│
├── Legacy/Max Ecosystem
│   └── Express (mature, most middleware)
│
└── Full-stack with frontend
    └── Next.js API Routes or tRPC
```

### Selection Questions
1. Deployment target? (edge/serverless/traditional)
2. Cold start critical? (yes/no)
3. Team experience? (existing/learning)
4. Legacy code to maintain? (yes/no)

---

## 2. Runtime Decision Matrix

| Runtime | Best For | Trade-off |
|----------|-----------|------------|
| **Node.js** | General purpose, largest ecosystem | Baseline performance |
| **Bun** | Performance, built-in bundler | Newer, smaller ecosystem |
| **Deno** | Security-first, native TypeScript | Smallest ecosystem |

### Module System
```
ESM (import/export)  → New projects, better tree-shaking
CommonJS (require)    → Legacy, max compatibility
Native TypeScript     → Node 22+ scripts, --experimental-strip-types
```

---

## 3. Layered Architecture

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

**When to simplify**: Scripts, prototypes (ask: "Will this grow?")

---

## 4. Async Patterns Decision

| Pattern | Use When | Example |
|----------|-----------|----------|
| `async/await` | Sequential operations | `await user; await posts()` |
| `Promise.all` | Parallel independent | `await Promise.all([a, b, c])` |
| `Promise.allSettled` | Parallel, some may fail | `await Promise.allSettled([...])` |
| `Promise.race` | Timeout/first wins | `Promise.race([fetch, timeout])` |
| `Promise.any` | First success | `await Promise.any([source1, source2])` |

### Event Loop Rules
```
I/O-bound (async helps): DB, HTTP, FS, network
CPU-bound (use workers): Crypto, image processing, calculations

NEVER: fs.readFileSync, crypto.pbkdf2Sync in production
```

---

## 5. Error Handling Strategy

### Centralized Pattern
```
1. Custom error classes (extend Error)
2. Throw from any layer
3. Catch at top level (middleware)
4. Format consistent response
```

### Status Codes
| Situation | Status |
|-----------|--------|
| Bad input | 400 |
| No auth | 401 |
| No permission | 403 |
| Not found | 404 |
| Conflict | 409 |
| Validation fail | 422 |
| Server error | 500 |

**Client gets**: User-friendly message, error code, NO internal details
**Logs get**: Stack trace, request context, user ID, timestamp

---

## 6. Security Checklist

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

**Mindset**: Trust nothing (query params, body, headers, cookies, uploads, external APIs)

---

## 7. Validation Principles

### Where to Validate
```
API entry point → Request body/params
Before DB       → Business rules
External data   → API responses, files
Startup         → Environment variables
```

### Library Selection
| Library | Best For |
|----------|-----------|
| **Zod** | TypeScript, type inference |
| **Valibot** | Smaller bundles |
| **ArkType** | Performance critical |
| **Yup** | React Forms legacy |

**Fail fast**, be specific, never trust.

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

// Parallel
async function parallel() {
  const [a, b] = await Promise.all([fetchA(), fetchB()]);
  return [a, b];
}

// Retry
async function retry(fn, times = 3) {
  for (let i = 0; i < times; i++) {
    try { return await fn(); }
    catch { if (i === times - 1) throw; }
  }
}
```

### Functional Patterns
```javascript
// Pure functions (no side effects)
const addItem = (cart, item) => ({
  ...cart,
  items: [...cart.items, item],
  total: cart.total + item.price
});

// Immutability
const updated = { ...user, age: 31 };
const withItem = [...items, newItem];
const filtered = items.filter(x => x.id !== target);

// Composition
const pipe = (...fns) => (x) => fns.reduce((acc, fn) => fn(acc), x);
const process = pipe(validate, transform, save);
```

---

## 9. Testing Strategy

| Type | Purpose | Tools |
|------|---------|--------|
| Unit | Business logic | node:test, Vitest |
| Integration | API endpoints | Supertest |
| E2E | Full flows | Playwright |

### What to Test (Priorities)
1. Critical paths (auth, payments, core business)
2. Edge cases (empty inputs, boundaries)
3. Error handling
4. Skip: Framework code, trivial getters

### Node.js 22+ Built-in
```bash
node --test src/**/*.test.ts
# No external dependency, watch mode available
```

---

## 10. Anti-Patterns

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

### Node.js Best Practices
```javascript
// Error handling middleware
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: err.code,
    message: err.message
  });
  console.error(err); // Log full error
});

// Validation example
const schema = z.object({
  email: z.string().email(),
  age: z.number().min(18)
});

// Secure env var access
const config = {
  port: process.env.PORT ?? 3000,
  jwtSecret: process.env.JWT_SECRET ?? throw new Error('JWT_SECRET required')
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

---

## Quality Rules

1. **THINK FIRST**: Every project deserves fresh consideration
2. **CONTEXT > DEFAULTS**: Choose based on requirements
3. **SECURITY BY DEFAULT**: Validate, sanitize, error-safe
4. **ASYNC EVERYWHERE**: Never block event loop
5. **LAYERED FOR GROWTH**: Simple for scripts, structured for apps
6. **PURE FUNCTIONS**: Easier to test, reason about
7. **CONST BY DEFAULT**: Use let only when reassigning

---

*mais-js v1.0 | Node.js + Modern JavaScript Patterns | Decision-first, IA-first*