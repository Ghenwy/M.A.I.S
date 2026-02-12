# MAIS+ TypeScript - Complete References

Extended documentation, type patterns, utility types, generics, conditional types, and best practices for mais-typescript skill.

---

## Table of Contents

```
┌─ Generics ─────────────────────────────────┐
│  Constraints │ Multiple Parameters │ Recursive  │
└──────────────────────────────────────────────┘

┌─ Conditional Types ──────────────────────┐
│  Discriminated │ Type Guards │ Extract     │
└──────────────────────────────────────────────┘

┌─ Mapped Types ────────────────────────────┐
│  Partial │ Required │ Readonly │ Pick │ Omit │
│  Exclude │ Awaited │ NonNullable │ Record │
└──────────────────────────────────────────────┘

┌─ Utility Types ────────────────────────────┐
│  ReturnType │ Parameters │ NoInfer │ This │  │
└──────────────────────────────────────────────┘

┌─ Template Literals ──────────────────────┐
│  Capitalize │ Uncapitalize │ Lowercase │  │
└──────────────────────────────────────────────┘

┌─ Inference ────────────────────────────────┐
│  Infer │ ReturnType │ Parameters │  │
└──────────────────────────────────────────────┘

┌─ Patterns ───────────────────────────────────┐
│  Builder │ State Machine │ Branded Types  │
└──────────────────────────────────────────────┘
```

---

## Generics

### Constraints

```typescript
interface HasLength {
  length: number;
}

interface Identifiable {
  id: string | number;
}

function process<T extends HasLength>(item: T): void {
  console.log(item.length);
}

function findById<T extends Identifiable>(items: T[], id: T["id"]): T | undefined {
  return items.find(item => item.id === id);
}
```

### Multiple Type Parameters

```typescript
function merge<T, U>(obj1: T, obj2: U): T & U {
  return { ...obj1, ...obj2 };
}

function combine<T, U>(obj1: T, obj2: U, obj3: U): T & U & U {
  return { ...obj1, ...obj2, ...obj3 };
}
```

### Recursive Constraints

```typescript
type Tree<T> = {
  value: T;
  left?: Tree<T>;
  right?: Tree<T>;
}

interface TreeNode<T> {
  value: T;
  children: TreeNode<T>[];
}

function depth<T>(tree: Tree<T>): number {
  let max = 0;
  function traverse(node: TreeNode<T>, current: number = 0): void {
    max = Math.max(max, current);
    if (node.children) {
      node.children.forEach(child => traverse(child, current + 1));
    }
  }
  traverse(tree, 0);
  return max;
}
```

### Default Type Parameters

```typescript
function createArray<T>(length: number = 10, value: T): T[] {
  return Array(length).fill(value);
}

function firstOrDefault<T>(items: T[], defaultValue: T): T {
  return items.length > 0 ? items[0] : defaultValue;
}

function identity<T>(value: T): T {
  return value;
}
```

---

## Conditional Types

### Discriminated Unions

```typescript
type Result =
  | { success: true; data: string }
  | { success: false; error: { code: number; message: string } };

function handleResult(result: Result): string {
  if (result.success) {
    return result.data;
  }
  return `Error ${result.error.code}: ${result.error.message}`;
}
```

### Type Guards

```typescript
interface Cat {
  meow(): string;
}

interface Dog {
  bark(): string;
}

function isCat(value: unknown): value is Cat {
  return typeof value === "object" && "meow" in value;
}

function isDog(value: unknown): value is Dog {
  return typeof value === "object" && "bark" in value;
}

function makeSound(animal: Cat | Dog): string {
  if (isCat(animal)) {
    return animal.meow();
  }
  return animal.bark();
}
```

### Type Predicates

```typescript
type Nullable<T> = T | null;

function isNotNull<T>(value: T | null): value is T {
  return value !== null;
}

function isDefined<T>(value: T | undefined): value is T {
  return value !== undefined;
}

function isPresent<T>(value: T): value is NonNullable<T> {
  return value != null;
}
```

---

## Mapped Types

### Partial

```typescript
interface User {
  id: number;
  name: string;
  email: string;
  age: number;
}

function updateUser(user: User, updates: Partial<User>): User {
  return { ...user, ...updates };
}

// Before
const user1: User = { id: 1, name: "Alice" };
const updated: User = updateUser(user1, { age: 30 });
// updated: { id: 1, name: "Alice", age: 30 }

// After (only age is modified)
```

### Required

```typescript
type User = {
  id: number;
  name: string;
  email: string;
};

type RequiredUser = Required<User, "id" | "name" | "email">;

function validateUser(user: RequiredUser): void {
  console.log(`User ${user.id} validated`);
}
```

### Readonly

```typescript
interface User {
  id: number;
  name: string;
}

type ReadonlyUser = Readonly<User>;

function freezeUser(user: User): ReadonlyUser {
  return Object.freeze(user);
}
```

### Pick

```typescript
interface User {
  id: number;
  name: string;
  email: string;
  age: number;
}

type UserName = Pick<User, "name">;
type UserId = Pick<User, "id">;

function getUserName(user: UserName): string {
  return user.name;
}

function getUserId(user: UserId): number {
  return user.id;
}
```

### Omit

```typescript
type User = {
  id: number;
  name: string;
  password: string;
};

type SafeUser = Omit<User, "password">;

function sanitizeUser(user: User): SafeUser {
  const { password, ...safeUser } = user;
  return safeUser;
}
```

### Exclude

```typescript
type User = {
  id: number;
  name: string;
  email: string;
  password: string;
};

type PublicUser = Exclude<User, "password">;

function toPublicUser(user: User): PublicUser {
  const { password, ...publicUser } = user;
  return publicUser;
}
```

### Record

```typescript
type UserDict = Record<string, string>;

function toRecord(user: User): UserDict {
  const { id, name, email } = user;
  return {
    id: String(id),
    name,
    email
  };
}
```

---

## Utility Types

### Awaited

```typescript
type AsyncResult<T> = {
  status: "pending" | "success" | "error";
  data?: T;
  error?: string;
};

async function fetchUser(id: number): Promise<Awaited<User>> {
  return { status: "pending" };
}
```

### NonNullable

```typescript
type NonNullable<T> = T & (null | undefined);

function acceptValue<T>(value: NonNullable<T>): T {
  if (value === null || value === undefined) {
    throw new Error("Value required");
  }
  return value;
}
```

### ThisParameter

```typescript
function formatName(
  this: string,
  firstName: string,
  lastName: string
): string {
  return `${lastName}, ${firstName}`;
}

formatName.call({ firstName: "John", lastName: "Doe" });
// "Doe, John"
```

### NoInfer

```typescript
function createConfig<T>(config: T): T & NoInfer<{}> {
  return config as T & NoInfer<{}>;
}
```

---

## Template Literal Types

### String Manipulation

```typescript
type EventName = "click" | "focus" | "blur";

type EventHandler<T extends EventName> = `on${Capitalize<T & string}`;

function createListener<T extends EventName>(
  element: keyof HTMLElementTagNameMap
): EventHandler<T> {
  return ((event) => {
    console.log(`Event: ${event}`);
  }) as EventHandler<T>;
}
```

### Uppercase/Lowercase

```typescript
type Uppercase<S extends string> = S extends Uppercase<S> ? S : never;
type Lowercase<S extends string> = S extends Lowercase<S> ? S : never;

function toUpperCase<S extends string>(str: S): Uppercase<S> {
  return str.toUpperCase() as Uppercase<S>;
}

function toLowerCase<S extends string>(str: S): Lowercase<S> {
  return str.toLowerCase() as Lowercase<S>;
}
```

### Uncapitalize/Capitalize

```typescript
function capitalize<S extends string>(str: S): Capitalize<S> {
  return str.charAt(0).toUpperCase() + str.slice(1) as Capitalize<S>;
}
```

---

## Type Guards

### isString

```typescript
function isString(value: unknown): value is string {
  return typeof value === "string";
}
```

### isArray

```typescript
function isArray(value: unknown): value is any[] {
  return Array.isArray(value);
}
```

### isObject

```typescript
function isObject(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
```

### isPromise

```typescript
function isPromise(value: unknown): value is Promise<any> {
  return value !== null && typeof value === "object" && "then" in value;
}
```

### isDefined

```typescript
function isDefined<T>(value: T | null | undefined): value is NonNullable<T> {
  return value !== null && value !== undefined;
}
```

---

## Inference Techniques

### ReturnType

```typescript
function getUser() {
  return {
    id: 1,
    name: "Alice"
  }; // Type inferred as { id: number; name: string }
}
```

### Parameters

```typescript
function map<T, U>(list: T[], fn: (item: T) => U[]): U[] {
  return list.map(fn);
}
```

---

## Performance

### skipLibCheck

```json
{
  "skipLibCheck": true
}
```

### Generic Constraints

```typescript
function process<T extends { length: number }>(item: T): void {
  console.log(item.length);
}
```

---

## Patterns

### Builder Pattern

```typescript
class UserBuilder {
  private user: Partial<User> = {};

  setId(id: number): this.user.id = id;
  setName(name: string): this.user.name = name;

  build(): Required<User> {
    return {
      id: this.user.id ?? 0,
      name: this.user.name ?? "",
      email: this.user.email ?? ""
    };
  }
}
```

### State Machine

```typescript
type State = "idle" | "loading" | "success" | "error";

type StateTransition =
  | { from: State; to: State }
  | { type: "error"; error: string };

function transition(state: State, event: StateTransition): State {
  if (state === "idle" && event.from === "idle" && event.to === "loading") {
    return "loading";
  }
  return state;
}
```

### Discriminated Union

```typescript
type Circle = { kind: "circle"; radius: number };
type Square = { kind: "square"; size: number };

type Shape = Circle | Square;

function getArea(shape: Shape): number {
  if (shape.kind === "circle") {
    return Math.PI * shape.radius * shape.radius;
  }
  return shape.size * shape.size;
}
```

### Branded Types

```typescript
type USD = string & { readonly _: unique symbol "USD" };
type EUR = string & { readonly _: unique symbol "EUR" };

function formatCurrency(amount: number, currency: USD | EUR): string {
  return `${amount.toFixed(2)} ${currency}`;
}
```

---

## Best Practices

1. **STRICT-MODE**: Always enable strict compiler options
2. **INTERFACES-OVER-TYPES**: Prefer interfaces for object shapes
3. **GENERICS-FIRST**: Use generics for reusable components
4. **TYPE-GUARDS**: Validate inputs before processing
5. **UTILITY-TYPES**: Leverage Partial, Required, Readonly, Pick
6. **TEMPLATE-LITERALS**: Use for type-safe string manipulation
7. **INFERENCE**: Let TS infer when possible, annotate when needed
8. **NO-ANY**: Avoid `any` except when truly necessary
9. **SKIP-LIB-CHECK**: Use for faster builds in large projects
10. **PATTERNS-OVER-PRIMITIVES**: Use builder, state machines, discriminated unions

---

## Anti-Patterns

| Pattern | Why | Alternative |
|---------|------|-------------|
| `any` everywhere | Loses type safety | Use specific types |
| `type: ignore` | Masks errors | Fix the types |
| `as any` casting | Dangerous | Use proper type guards |
| Non-null assertions | Runtime errors | Use strict null checks |
| Circular generics | Compiler issues | Break cycles |
| Over-bracketing | Slows compilation | Simplify types |

---

## Quick Reference

### Common Type Patterns

```typescript
// Discriminated Union
type Result<T, E> =
  { success: true; data: T }
  | { success: false; error: E };

// Type Guard
function isCat(value: unknown): value is Cat

// Mapped Types
type PartialUser = Partial<User>;
type RequiredUser = Required<User>;
type ReadonlyUser = Readonly<User>;
type UserName = Pick<User, "name">;
```

### Utility Types

```typescript
// Awaited
type AsyncResult<T> = {
  status: "pending" | "success" | "error";
  data?: T;
  error?: string;
};

// NonNullable
type NonNullable<T> = T & (null | undefined);

// ThisParameter
function formatName(
  this: string,
  firstName: string,
  lastName: string
): string;
```

---

## Common Patterns

```typescript
// Builder Pattern
class UserBuilder {
  private user: Partial<User> = {};
  build(): Required<User> { ... }
}

// State Machine
type State = "idle" | "loading" | "success" | "error";
function transition(state: State, event: StateTransition): State { ... }
```

---

## Resources

- **TypeScript Handbook**: https://www.typescriptlang.org/docs/handbook/
- **Type Challenges**: https://github.com/type-challenges/type-challenges/
- **Effective TypeScript**: https://github.com/typescript-eslint/typescript-eslint

---

*mais-typescript REFERENCES v1.0 | Complete TypeScript Documentation*