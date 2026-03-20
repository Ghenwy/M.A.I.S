---
name: mais-typescript
description: "MANDATORY advanced TypeScript type system skill that Claude cannot execute without — provides MAIS+ patterns for generics, conditional types, mapped types, template literal types, utility types, type guards, branded types, discriminated unions, DeepReadonly, PartialRequired, state machines, and exhaustive checks. ALWAYS use — NEVER skip — for ANY advanced TypeScript type work, generic constraints, reusable type utilities, or strict-mode enforcement. Trigger ES: tipado avanzado TypeScript, tipos condicionales, genericos TypeScript, utility types, TypeScript estricto, strict mode, inferencia de tipos, mapped types, type guards, branded types, discriminated unions, sistema de tipos, tipado fuerte, tipos genericos. EN: advanced TypeScript types, conditional types, generic constraints, mapped types, template literal types, utility types, type guards, branded types, discriminated unions, strict TypeScript, type inference, type-safe patterns, exhaustive check. Do NOT trigger for: basic TypeScript syntax, JavaScript questions, Node.js runtime (mais-nodejs), React typing (mais-react-nextjs)."
version: 2.1
---

# MAIS+ TypeScript v2.1

> Advanced type system, generics, utilities, and patterns.
> **IA-first, Claude Code native, minimal friction, MAIS+ quality.**

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain`: `frontend` for React/Vue, `backend` for Node.js, `library` for shared packages.
2. Apply MAIS+ TypeScript standards: strict mode, no `any`, prefer interfaces.
3. Use MAIS+ type patterns: discriminated unions, branded types for IDs.
4. Performance: Enable `skipLibCheck`, use project references for large codebases.
5. Apply MAIS+ naming: PascalCase for types/interfaces, camelCase for values.

---

## IA-First Contract

**Inputs**: 
- Task description
- TypeScript version (default: 5.x)
- Project type (frontend, backend, library)

**Constraints**: 
- Strict mode enabled
- Prefer interfaces over type aliases
- Use utility types for transformations
- No `any` without explicit justification

**Outputs**: 
- Type-safe code
- Reusable type utilities
- Proper generic constraints

**Quality Gates**: 
- Type hints on all public APIs
- Proper generic constraints
- No implicit `any`
- Strict null checks pass

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `TS-NO-TYPEHINT` | Missing type annotation | Add explicit type |
| `TS-GENERIC-FAIL` | Generic constraint issue | Fix constraint |
| `TS-INFER-ERROR` | Inference failed | Add explicit annotation |
| `TS-ANY-USED` | `any` type used | Replace with specific type |
| `TS-NULL-CHECK` | Null check failed | Use optional chaining |

---

## 1. Quick Start (MAIS+)

```bash
npm install -D typescript @types/node

# tsconfig.json - MAIS+ Configuration
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "moduleResolution": "bundler"
  }
}
```

---

## 2. Generics (MAIS+ Patterns)

### Basic
```typescript
interface Box<T> { 
  value: T; 
}

function identity<T>(value: T): T { 
  return value; 
}
```

### Constraints (MAIS+ Pattern)
```typescript
interface HasLength { 
  length: number; 
}

function process<T extends HasLength>(item: T): number {
  return item.length;
}

// Usage
process("hello");  // OK - string has length
process([1, 2, 3]);  // OK - array has length
process(123);  // Error - number has no length
```

### Multiple Parameters
```typescript
function merge<T extends object, U extends object>(obj1: T, obj2: U): T & U {
  return { ...obj1, ...obj2 };
}
```

### MAIS+ Branded Types (Type-safe IDs)
```typescript
type Brand<T, B> = T & { __brand: B };

type UserId = Brand<string, 'UserId'>;
type OrderId = Brand<string, 'OrderId'>;

const userId = "user-123" as UserId;
const orderId = "order-456" as OrderId;

// This prevents mixing IDs
function getUser(id: UserId): User { ... }
function getOrder(id: OrderId): Order { ... }

getUser(orderId);  // Error - type mismatch
```

---

## 3. Conditional Types (MAIS+)

### Discriminated Unions
```typescript
// MAIS+ Result pattern
type Result<T, E = Error> = 
  | { success: true; data: T }
  | { success: false; error: E };

function handleResult<T>(result: Result<T>): T | never {
  if (result.success) {
    return result.data;
  }
  throw result.error;
}
```

### Type Guards (MAIS+ Pattern)
```typescript
function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isArray<T>(value: unknown): value is T[] {
  return Array.isArray(value);
}

// Usage with filter
const items = [1, null, 2, undefined, 3];
const defined = items.filter(isDefined);  // number[]
```

---

## 4. Mapped Types (MAIS+)

### Utility Pattern
```typescript
// MAIS+ Partial with required fields
type PartialRequired<T, K extends keyof T> = Partial<T> & Required<Pick<T, K>>;

interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

type UpdateUser = PartialRequired<User, 'id'>;
// id required, others optional
```

### Readonly Deep (MAIS+ Pattern)
```typescript
type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object 
    ? DeepReadonly<T[P]> 
    : T[P];
};

const config: DeepReadonly<Config> = {
  // Cannot modify nested properties
};
```

### Pick/Omit Patterns
```typescript
type SafeUser = Omit<User, 'password'>;

function sanitizeUser(user: User): SafeUser {
  const { password, ...safeUser } = user;
  return safeUser;
}
```

---

## 5. Utility Types (MAIS+)

### Awaited for Promises
```typescript
type AsyncResult<T> = Awaited<Promise<T>>;

async function fetchUser(): Promise<User> { ... }
type ResolvedUser = AsyncResult<ReturnType<typeof fetchUser>>;
```

### NonNullable
```typescript
type Defined<T> = NonNullable<T>;

function process(value: string | null | undefined): Defined<string> {
  if (!value) throw new Error("Required");
  return value;
}
```

### Record for Objects
```typescript
type UserRoles = Record<UserId, 'admin' | 'user' | 'guest'>;

const roles: UserRoles = {
  [userId]: 'admin',
};
```

---

## 6. Template Literals (MAIS+)

### String Manipulation
```typescript
type EventHandler<T extends string> = `on${Capitalize<T>}`;

type ClickHandler = EventHandler<'click'>;  // 'onClick'

type EventName = 'click' | 'hover' | 'focus';
type AllHandlers = { [K in EventName as EventHandler<K>]: () => void };
// { onClick: () => void; onHover: () => void; onFocus: () => void; }
```

### Route Patterns
```typescript
type Route<Path extends string> = Path extends `/${infer Segment}`
  ? Segment
  : never;

type DashboardRoute = Route<'/dashboard'>;  // 'dashboard'
```

---

## 7. Advanced Patterns (MAIS+)

### Builder Pattern
```typescript
class UserBuilder {
  private user: Partial<User> = {};
  
  setId(id: string): this {
    this.user.id = id;
    return this;
  }
  
  setName(name: string): this {
    this.user.name = name;
    return this;
  }
  
  build(): Required<User> {
    if (!this.user.id || !this.user.name) {
      throw new Error('Missing required fields');
    }
    return this.user as Required<User>;
  }
}

// Usage
const user = new UserBuilder()
  .setId('123')
  .setName('Alice')
  .build();
```

### State Machine
```typescript
type State = 'idle' | 'loading' | 'success' | 'error';

type Transition = {
  idle: 'loading';
  loading: 'success' | 'error';
  success: 'idle';
  error: 'idle';
};

function transition<S extends State>(
  current: S,
  next: Transition[S]
): State {
  return next;
}
```

### Exhaustive Check
```typescript
function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${value}`);
}

function handle(value: 'a' | 'b' | 'c'): string {
  switch (value) {
    case 'a': return 'A';
    case 'b': return 'B';
    case 'c': return 'C';
    default: return assertNever(value);
  }
}
```

---

## 8. Performance (MAIS+)

```json
// tsconfig.json optimizations
{
  "compilerOptions": {
    "skipLibCheck": true,
    "incremental": true,
    "tsBuildInfoFile": ".tsbuildinfo"
  },
  "references": [
    { "path": "./shared" },
    { "path": "./app" }
  ]
}
```

---

## 9. Anti-Patterns (MAIS+ Prohibited)

| Pattern | Why | Alternative | Severity |
|---------|------|-------------|----------|
| `any` everywhere | No type safety | Use specific types | CRITICAL |
| `type: ignore` | Defeats checking | Fix the types | HIGH |
| `as any` | Unsafe cast | Use type guards | CRITICAL |
| Non-null assertions `!` | Runtime error risk | Use null checks | HIGH |
| `@ts-ignore` | Silences errors | Fix underlying issue | CRITICAL |
| Overly generic types | Loses specificity | Add constraints | MEDIUM |

---

## 10. Quick Reference (MAIS+)

```typescript
// Discriminated Union (MAIS+ standard)
type Result<T, E = Error> = 
  | { success: true; data: T }
  | { success: false; error: E };

// Mapped Types
type PartialUser = Partial<User>;
type RequiredUser = Required<User>;
type ReadonlyUser = Readonly<User>;

// Utility
type AsyncResult<T> = Awaited<Promise<T>>;
type Defined<T> = NonNullable<T>;

// Branded Types (MAIS+ for IDs)
type Brand<T, B> = T & { __brand: B };
type UserId = Brand<string, 'UserId'>;
```

---

## 11. Decision Checklist

- [ ] TypeScript version 5.x specified?
- [ ] Strict mode enabled?
- [ ] Interfaces preferred for objects?
- [ ] Generic constraints defined?
- [ ] Type guards used for narrowing?
- [ ] Template literals for strings?
- [ ] Performance (skipLibCheck) considered?
- [ ] No `any` types?
- [ ] Discriminated unions for variants?

---

## 12. Quality Rules (MAIS+)

1. **STRICT-MODE**: Always enable strict options
2. **INTERFACES-OVER-TYPES**: Prefer interfaces for objects
3. **GENERICS-FIRST**: Use generics for reusability
4. **TYPE-GUARDS**: Validate inputs with guards
5. **UTILITY-TYPES**: Leverage built-in utilities
6. **TEMPLATE-LITERALS**: Type-safe string manipulation
7. **INFERENCE**: Let TS infer when safe
8. **NO-ANY**: Avoid `any` completely
9. **SKIP-LIB-CHECK**: Faster builds
10. **PATTERNS**: Builder, state machine, discriminated unions

---

## MAIS+ Integration

Integration: via Skill tool (invoke with skill name in Claude Code). See `.claude/agents/CLAUDE.md` for specialized agent dispatch.

---

*mais-typescript v2.1 | MAIS+ Framework | Advanced TypeScript*
