# Queue Processor Integration Tests - Quick Reference

## Overview

Integration tests for async queue processing with external API calls and database transactions.

**File**: `queue-processor.integration.test.ts`
**Framework**: Vitest
**Infrastructure**: SIMULATED (in-memory DB, MockHttpInterceptor)

## Key Components

### 1. Function Under Test: `processQueue()`

```typescript
async function processQueue(
  items: Item[],
  db: MockDatabase,
  httpIntercept: MockHttpInterceptor
): Promise<{ successful: number; failed: number }>
```

**Behavior**:
- Loops through items
- Makes POST request to `https://api.external.com/process` for each
- Marks item as 'success' or 'failed' in DB
- Returns count of successful/failed items

### 2. MockDatabase

In-memory database with transaction support:

```typescript
// Arrange
db.insertItems([{id: 'item-1', data: 'test'}])
db.beginTransaction()

// Act
await db.markProcessed('item-1', 'success')

// Assert
const records = db.getProcessedRecords()
expect(records).toHaveLength(1)
expect(records[0].item_id).toBe('item-1')

// Cleanup
db.rollback() // or db.commit()
```

**Key Methods**:
- `insertItems(items)` - Load test data
- `beginTransaction()` - Start transaction
- `markProcessed(itemId, status)` - Mark item success/failed
- `getProcessedRecords()` - SELECT all processed items
- `getProcessedCount()` - SELECT count
- `getProcessedItem(itemId)` - SELECT specific item
- `commit()` - Persist changes
- `rollback()` - Discard changes (AP-QA-INT-001)

### 3. MockHttpInterceptor

Nock-style HTTP mocking:

```typescript
// Setup mock
httpIntercept.intercept(
  'https://api.external.com/process',
  'POST',
  200,
  { success: true }
)

// Act (processQueue makes request)

// Assert
const requests = httpIntercept.getInterceptedRequests()
expect(requests[0].method).toBe('POST')
expect(requests[0].body.id).toBe('item-1')

// Verify consumed
expect(httpIntercept.isDone()).toBe(true)
```

**Key Methods**:
- `intercept(url, method, status, body)` - Add mock response
- `simulateFetch(url, options)` - Mock fetch implementation
- `getInterceptedRequests()` - Get all captured requests
- `isDone()` - Check all mocks consumed (AP-QA-INT-004)
- `reset()` - Clear mocks

## Test Patterns

### Pattern 1: Happy Path

```typescript
it('should process all items', async () => {
  // Arrange
  const items = [
    { id: 'item-1', data: 'test 1' },
    { id: 'item-2', data: 'test 2' }
  ]
  db.insertItems(items)
  db.beginTransaction()

  // Mock API responses
  httpIntercept.intercept(
    'https://api.external.com/process',
    'POST',
    200,
    { ok: true }
  )
  httpIntercept.intercept(
    'https://api.external.com/process',
    'POST',
    200,
    { ok: true }
  )

  // Act
  const result = await processQueue(items, db, httpIntercept)
  db.commit()

  // Assert: Result
  expect(result.successful).toBe(2)
  expect(result.failed).toBe(0)

  // Assert: DB (AP-QA-INT-005)
  const processed = db.getProcessedRecords()
  expect(processed).toHaveLength(2)
  expect(processed[0]).toMatchObject({
    item_id: 'item-1',
    status: 'success'
  })
  expect(processed[0].processed_at).toBeDefined()

  // Assert: HTTP calls
  const requests = httpIntercept.getInterceptedRequests()
  expect(requests).toHaveLength(2)
  expect(requests[0].body).toEqual({ id: 'item-1', data: 'test 1' })
})
```

### Pattern 2: Error Handling

```typescript
it('should handle API failures', async () => {
  // Arrange
  const items = [
    { id: 'ok', data: 'success' },
    { id: 'fail', data: 'failure' }
  ]
  db.insertItems(items)
  db.beginTransaction()

  // First item: success, second: failure
  httpIntercept.intercept(URL, 'POST', 200, {})
  httpIntercept.intercept(URL, 'POST', 500, {})

  // Act
  const result = await processQueue(items, db, httpIntercept)
  db.commit()

  // Assert
  expect(result.successful).toBe(1)
  expect(result.failed).toBe(1)

  // Assert: DB state
  const processed = db.getProcessedRecords()
  expect(processed[0].status).toBe('success')
  expect(processed[1].status).toBe('failed')
})
```

### Pattern 3: Rollback & Isolation (AP-QA-INT-001)

```typescript
it('should rollback on error', async () => {
  // Arrange
  db.insertItems([{ id: 'test', data: 'data' }])
  db.beginTransaction()

  httpIntercept.intercept(URL, 'POST', 200, {})

  // Act
  await processQueue([...], db, httpIntercept)

  // Before rollback: records exist
  expect(db.getProcessedCount()).toBe(1)

  // Rollback (simulate error cleanup)
  db.rollback()

  // After rollback: no records
  expect(db.getProcessedCount()).toBe(0)
})
```

## Compliance Rules (AP-QA-INT-xxx)

| Rule | Description | Verification |
|------|-------------|--------------|
| AP-QA-INT-001 | No shared DB state between tests | `beforeEach`: transaction, `afterEach`: rollback |
| AP-QA-INT-003 | No setTimeout/sleep | Use proper async/await |
| AP-QA-INT-004 | Mock verification | `isDone()` returns true |
| AP-QA-INT-005 | Field-level DB assertions | `toMatchObject({field: value})` |

## Example Assertions

### AP-QA-INT-005: Field-Level Assertions (NOT just toBeDefined)

```typescript
// BAD: Not specific enough
const records = db.getProcessedRecords()
expect(records).toBeDefined() // ❌ TST-TRIV-001

// GOOD: Field-level
const records = db.getProcessedRecords()
expect(records).toHaveLength(1)
expect(records[0]).toMatchObject({
  item_id: 'expected-id',
  status: 'success'
})
expect(records[0].processed_at).toBeDefined()
expect(typeof records[0].processed_at).toBe('string')
```

## BDD Format

All tests follow BDD naming:

```typescript
describe('Feature or boundary', () => {
  it('should behavior when condition', async () => {
    // Arrange
    // Act
    // Assert
  })
})
```

Example:
```typescript
describe('Error Handling: External API returns error', () => {
  it('should mark item as failed when API returns 5xx error', async () => {
    // ...
  })
})
```

## Running Tests

```bash
# Run all tests
npm test

# Run only this suite
npm test -- --run src/server/__tests__/queue-processor.integration.test.ts

# Run with verbose output
npm test -- --run src/server/__tests__/queue-processor.integration.test.ts --reporter=verbose

# Run with coverage
npm test -- --coverage src/server/__tests__/queue-processor.integration.test.ts
```

## Test Statistics

- **Total Tests**: 17
- **All Passing**: Yes
- **Duration**: ~197ms
- **Coverage Areas**:
  - Happy path (3 tests)
  - Error handling (3 tests)
  - Transaction isolation (3 tests)
  - Async handling (1 test)
  - Mock verification (2 tests)
  - Edge cases (2 tests)
  - Contract validation (2 tests)
  - Teardown verification (1 test)

## Extending the Tests

To add new tests:

1. Add `it()` block inside appropriate `describe()`
2. Follow Arrange-Act-Assert pattern
3. Use field-level assertions (not toBeDefined)
4. Setup mocks with `intercept()`
5. Verify mocks with `isDone()`
6. Test both success and failure paths

Example:

```typescript
it('should retry on transient failure', async () => {
  // Arrange
  db.insertItems([{ id: 'retry', data: 'test' }])
  db.beginTransaction()

  // First call fails, retry succeeds
  httpIntercept.intercept(URL, 'POST', 503, {})
  httpIntercept.intercept(URL, 'POST', 200, {})

  // Act
  const result = await processQueue([...], db, httpIntercept)
  db.commit()

  // Assert
  expect(result.successful).toBe(1)
  expect(httpIntercept.getInterceptedRequests()).toHaveLength(2)
})
```

---

**Reference**: Full details in `/home/eco-user/projects/M.A.I.S/.claude/Framework/reports/queue-processor-integration-tests.md`
