# Test Patterns Library

> Canonical patterns for unit, integration, and E2E tests. Prevent flaky tests and ensure contract coverage.

---

## PATTERN 1: Unit Test with Pure Function

### Use Case
Testing pure functions (no side effects, same input → same output).

### Example
```typescript
import { describe, it, expect } from 'vitest';
import { calculateDiscount } from '@lib/pricing';

describe('calculateDiscount', () => {
  it('should apply percentage discount', () => {
    const result = calculateDiscount(100, 20);
    expect(result).toBe(80);
  });

  it('should return original price if discount is 0', () => {
    const result = calculateDiscount(100, 0);
    expect(result).toBe(100);
  });

  it('should handle negative amounts gracefully', () => {
    expect(() => calculateDiscount(-100, 20)).toThrow('Amount must be positive');
  });
});
```

### Key Rules
- 1 assertion per test (or tightly related assertions)
- Test both happy path and error cases
- No mocking (unless external library)
- Fast: < 100ms per test

---

## PATTERN 2: Unit Test with Service (Mocked Dependencies)

### Use Case
Testing services that call external APIs or databases.

### Example
```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserService } from '@services/UserService';
import { mockUserRepository } from '@tests/mocks';

describe('UserService', () => {
  let userService: UserService;
  let mockRepo;

  beforeEach(() => {
    mockRepo = mockUserRepository();
    userService = new UserService(mockRepo);
  });

  it('should fetch user by ID', async () => {
    mockRepo.findById.mockResolvedValue({ id: 1, name: 'Alice' });

    const user = await userService.getUser(1);

    expect(user.name).toBe('Alice');
    expect(mockRepo.findById).toHaveBeenCalledWith(1);
  });

  it('should throw if user not found', async () => {
    mockRepo.findById.mockResolvedValue(null);

    await expect(userService.getUser(999)).rejects.toThrow('User not found');
  });
});
```

### Key Rules
- Mock external dependencies (DB, API, FS)
- Verify mock calls (toHaveBeenCalledWith)
- No mocking internal logic
- Test both success and failure paths

---

## PATTERN 3: Integration Test with Database (Transactions + Rollback)

### Use Case
Testing API endpoint that reads/writes to database.

### Critical: AP-QA-INT-001 (Transaction Rollback)

### Example
```typescript
import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll } from 'vitest';
import { createServer } from '@server/app';
import { getDatabase } from '@server/db';
import request from 'supertest';

describe('POST /api/users (Integration)', () => {
  // Infra: REAL (PostgreSQL:15)
  let app;
  let db;
  let transaction;

  beforeAll(async () => {
    app = createServer();
    db = getDatabase();
    app.listen(0); // AP-QA-INT-002: dynamic port
  });

  afterAll(async () => {
    await app.close(); // AP-QA-INT-002: cleanup
    await db.end();
  });

  beforeEach(async () => {
    // AP-QA-INT-001: transaction start
    transaction = await db.transaction();
  });

  afterEach(async () => {
    // AP-QA-INT-001: rollback (mandatory)
    await transaction.rollback();

    // Verify no residual state: AP-QA-INT-009
    const count = await db('users').count('* as cnt').first();
    expect(count.cnt).toBe(0); // Must be 0 after rollback
  });

  it('should create user with valid email', async () => {
    // ARRANGE
    const newUser = {
      email: 'alice@example.com',
      name: 'Alice',
      role: 'user'
    };

    // ACT
    const response = await request(app)
      .post('/api/users')
      .send(newUser)
      .expect(201);

    // ASSERT: Response contract
    expect(response.body.id).toBeDefined();
    expect(response.body.email).toBe(newUser.email);
    expect(response.body.name).toBe(newUser.name);

    // ASSERT: DB state (AP-QA-INT-005: 1 SELECT per test post-Act)
    const user = await transaction('users')
      .where({ id: response.body.id })
      .first();
    expect(user).toBeDefined();
    expect(user.email).toBe(newUser.email);
    expect(user.role).toBe('user');
    expect(user.created_at).toBeDefined();
  });

  it('should reject invalid email', async () => {
    // ARRANGE
    const invalidUser = {
      email: 'invalid-email',
      name: 'Bob'
    };

    // ACT
    const response = await request(app)
      .post('/api/users')
      .send(invalidUser)
      .expect(422);

    // ASSERT
    expect(response.body.error).toContain('email');

    // ASSERT: No user created
    const count = await transaction('users').count('* as cnt').first();
    expect(count.cnt).toBe(0);
  });

  it('should reject duplicate email', async () => {
    // ARRANGE: Create first user
    const user1 = { email: 'charlie@example.com', name: 'Charlie' };
    await request(app).post('/api/users').send(user1).expect(201);

    // ACT: Create second user with same email
    const response = await request(app)
      .post('/api/users')
      .send(user1)
      .expect(409);

    // ASSERT
    expect(response.body.error).toContain('duplicate');

    // ASSERT: Only 1 user in DB
    const count = await transaction('users').count('* as cnt').first();
    expect(count.cnt).toBe(1);
  });
});
```

### Key Rules
- **Infra declaration**: `// Infra: REAL (PostgreSQL:15)` or `// Infra: SIMULATED`
- **Dynamic ports**: `server.listen(0)` + `server.address().port`
- **Transaction isolation**: `beforeEach(() => transaction = db.transaction())`
- **Rollback verification**: `afterEach(() => transaction.rollback())`
- **1 SELECT per test**: Post-Act DB assertion with field-level checks
- **No toBeDefined()**: Require specific field values
- **Mock verification**: `nock.isDone()` must be true

---

## PATTERN 4: Integration Test with HTTP Mocking (nock)

### Use Case
Testing API route that calls external HTTP service.

### Example
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import request from 'supertest';
import { createServer } from '@server/app';

describe('GET /api/external-data (Integration)', () => {
  // Infra: SIMULATED (nock)
  let app;

  beforeEach(() => {
    app = createServer();
    app.listen(0);
  });

  afterEach(() => {
    nock.cleanAll(); // AP-QA-INT-004: mock cleanup
    app.close();
  });

  it('should fetch and transform external data', async () => {
    // ARRANGE: Mock external API
    nock('https://api.external.com')
      .get('/data/123')
      .reply(200, { id: 123, value: 'test-data' });

    // ACT
    const response = await request(app)
      .get('/api/external-data')
      .query({ externalId: 123 })
      .expect(200);

    // ASSERT: Response contract
    expect(response.body.value).toBe('test-data');

    // ASSERT: Mock was called (AP-QA-INT-004)
    expect(nock.isDone()).toBe(true); // All mocked calls were made
  });

  it('should handle external API timeout', async () => {
    // ARRANGE: Mock timeout
    nock('https://api.external.com')
      .get('/data/999')
      .replyWithError(new Error('timeout'));

    // ACT
    const response = await request(app)
      .get('/api/external-data')
      .query({ externalId: 999 })
      .expect(503);

    // ASSERT
    expect(response.body.error).toContain('external service');
  });

  it('should retry on transient failure', async () => {
    // ARRANGE: Mock retry behavior
    nock('https://api.external.com')
      .get('/data/123')
      .reply(500) // First call fails
      .get('/data/123')
      .reply(200, { id: 123, value: 'retry-success' }); // Second call succeeds

    // ACT
    const response = await request(app)
      .get('/api/external-data')
      .query({ externalId: 123 })
      .expect(200);

    // ASSERT
    expect(response.body.value).toBe('retry-success');
    expect(nock.isDone()).toBe(true);
  });
});
```

### Key Rules
- **Infra declaration**: `// Infra: SIMULATED (nock)`
- **Mock setup**: In beforeEach or per-test
- **Mock verification**: `nock.isDone()` must be true
- **Mock cleanup**: `nock.cleanAll()` in afterEach
- **Test both success and error**: Happy path + timeout + retry

---

## PATTERN 5: E2E Test with Playwright (Critical User Journey)

### Use Case
Testing complete user journey (login → action → logout).

### Example
```typescript
import { test, expect } from '@playwright/test';

test.describe('User Authentication Flow', () => {
  // Infra: REAL (full stack)
  const TEST_USER_EMAIL = 'test@example.com';
  const TEST_USER_PASSWORD = 'TestPassword123!';

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Ensure clean state
    await page.context().clearCookies();
  });

  test('should login and access dashboard', async ({ page }) => {
    // ARRANGE: Navigate to login
    await page.goto('/login');
    await expect(page).toHaveTitle(/Login/);

    // ACT: Fill login form
    await page.getByLabel('Email').fill(TEST_USER_EMAIL);
    await page.getByLabel('Password').fill(TEST_USER_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();

    // ASSERT: Navigation to dashboard
    await page.waitForURL('**/dashboard');
    expect(page.url()).toContain('/dashboard');

    // ASSERT: User name visible
    await expect(page.getByText('Welcome, Test User')).toBeVisible();

    // ASSERT: Evidence (screenshot on failure captured automatically)
  });

  test('should create new resource', async ({ page }) => {
    // ARRANGE: Login first
    await page.goto('/login');
    await page.getByLabel('Email').fill(TEST_USER_EMAIL);
    await page.getByLabel('Password').fill(TEST_USER_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/dashboard');

    // ACT: Create resource
    await page.getByRole('button', { name: /new resource/i }).click();
    await page.getByLabel('Name').fill('Test Resource');
    await page.getByLabel('Description').fill('A test resource');
    await page.getByRole('button', { name: /create/i }).click();

    // ASSERT: Resource in list
    await expect(
      page.getByRole('row', { name: /Test Resource/ })
    ).toBeVisible();

    // ASSERT: Success message
    await expect(page.getByText(/resource created/i)).toBeVisible();
  });

  test('should logout successfully', async ({ page }) => {
    // ARRANGE: Login first
    await page.goto('/login');
    await page.getByLabel('Email').fill(TEST_USER_EMAIL);
    await page.getByLabel('Password').fill(TEST_USER_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/dashboard');

    // ACT: Logout
    await page.getByRole('button', { name: /profile/i }).click();
    await page.getByRole('menuitem', { name: /logout/i }).click();

    // ASSERT: Redirected to login
    await page.waitForURL('**/login');
    expect(page.url()).toContain('/login');

    // ASSERT: Session cleared
    const cookies = await page.context().cookies();
    expect(cookies.find(c => c.name === 'session')).toBeUndefined();
  });
});
```

### Key Rules
- **1 user journey per test**: Login → Action → Verify
- **Use accessible selectors**: getByLabel, getByRole (prefer over CSS)
- **Explicit waits**: waitForURL, waitForVisible (never sleep)
- **Evidence**: Screenshot on failure (automatic in Playwright)
- **No hardcoded waits**: Use waitFor or navigation waits

---

## PATTERN 6: Flaky Test - Wrong Pattern (Anti-pattern)

### Anti-pattern Examples

```typescript
// ANTI-PATTERN 1: Arbitrary sleep
it('should fetch user', async () => {
  const response = await request(app).get('/api/users/1');
  await new Promise(r => setTimeout(r, 1000)); // FLAKY!
  expect(response.body.id).toBe(1);
});

// ANTI-PATTERN 2: No transaction isolation
describe('create user', () => {
  it('should work', async () => {
    // No transaction, DB state persists
    await request(app).post('/api/users').send({ email: 'test@example.com' });
  });

  it('might fail due to duplicate email', async () => {
    // Previous test state affects this
    await request(app).post('/api/users').send({ email: 'test@example.com' });
  });
});

// ANTI-PATTERN 3: Network race without explicit wait
it('should create and query', async () => {
  const response = await request(app).post('/api/users').send({ email: 'test@example.com' });
  // DB transaction might not be committed yet
  const user = await db('users').where({ id: response.body.id });
  expect(user).toBeDefined(); // Might fail on slow system
});

// ANTI-PATTERN 4: Playwright with hardcoded delay
test('should login', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[name=email]', 'test@example.com');
  await page.fill('input[name=password]', 'password');
  await page.click('button');
  await new Promise(r => setTimeout(r, 2000)); // FLAKY!
  expect(page.url()).toContain('/dashboard');
});

// ANTI-PATTERN 5: Mock not verified
it('should call external API', async () => {
  nock('https://api.example.com')
    .get('/data')
    .reply(200, { ok: true });

  await request(app).get('/api/proxy');
  // Never checked nock.isDone()
});
```

### Key Anti-Patterns to Avoid
- `setTimeout()` / `sleep()` without explicit override
- Shared DB state between tests (no transaction)
- Network race conditions (async operations without wait)
- Brittle CSS selectors in Playwright
- Mocks not verified with `isDone()`

---

## PATTERN 7: Correct Flaky Test - Fixed Pattern

```typescript
// FIXED: Explicit wait with waitFor
it('should fetch user', async () => {
  const response = await request(app).get('/api/users/1');

  // Explicit wait, not arbitrary sleep
  await waitFor(() =>
    db('users').where({ id: response.body.id }).first(),
    { timeout: 5000 }
  );

  expect(response.body.id).toBe(1);
});

// FIXED: Transaction isolation
describe('create user', () => {
  let transaction;

  beforeEach(async () => {
    transaction = await db.transaction(); // Start transaction
  });

  afterEach(async () => {
    await transaction.rollback(); // Rollback after each test
  });

  it('should work', async () => {
    await request(app).post('/api/users').send({ email: 'test@example.com' });
    const user = await transaction('users').where({ email: 'test@example.com' }).first();
    expect(user).toBeDefined();
  });

  it('should enforce unique email', async () => {
    // First user created in isolation
    await request(app).post('/api/users').send({ email: 'alice@example.com' });
    // No state from previous test
    const response = await request(app)
      .post('/api/users')
      .send({ email: 'alice@example.com' })
      .expect(409);
    expect(response.body.error).toContain('duplicate');
  });
});

// FIXED: Playwright with explicit navigation wait
test('should login', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('test@example.com');
  await page.getByLabel('Password').fill('password');
  await page.getByRole('button', { name: /sign in/i }).click();

  // Explicit wait, not sleep
  await page.waitForURL('**/dashboard');
  expect(page.url()).toContain('/dashboard');
});

// FIXED: Mock verification
it('should call external API', async () => {
  nock('https://api.example.com')
    .get('/data')
    .reply(200, { ok: true });

  await request(app).get('/api/proxy');

  // Verify mock was called
  expect(nock.isDone()).toBe(true);
});
```

---

## QUICK REFERENCE

| Layer | Framework | Timeout | Isolation | Key Assertion |
|-------|-----------|---------|-----------|----------------|
| Unit | Vitest | 10s | Module | Return value |
| Integration | Vitest | 30s | Transaction | DB SELECT post-Act |
| E2E | Playwright | 30s | Test account | URL / DOM state |

| Pattern | Use | Avoid |
|---------|-----|-------|
| Pure functions | Unit | Mocking |
| Services + mocks | Unit | Real DB/HTTP |
| API + DB transaction | Integration | Shared state |
| API + nock HTTP mock | Integration | Real external calls |
| Critical journeys | E2E | Every feature |

---

*MAIS+ Test Patterns Library v2.0*
*Canonical patterns to prevent flaky tests and ensure coverage*
*Last updated: 2026-03-12*
