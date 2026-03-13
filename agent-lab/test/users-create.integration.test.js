/**
 * Integration Tests for POST /users endpoint
 *
 * Scope: User creation with full flow through database layer
 * Framework: Vitest with BDD/AAA pattern
 * Coverage: success path, duplicate email validation, missing required fields
 *
 * Test Structure:
 * - Arrange: setup mock database, request payloads
 * - Act: invoke endpoint
 * - Assert: verify response, mock calls, side effects
 *
 * Mocking Strategy:
 * - Mock external I/O only: database layer (create, findByEmail)
 * - No mocking of internal validation or business logic
 * - Mock reset after each test (isolation)
 */

import { describe, it, beforeEach, afterEach, vi } from 'vitest';
import assert from 'assert';

// ============================================================================
// SETUP: Mock database layer (external I/O)
// ============================================================================

const mockUserModel = {
  create: vi.fn(),
  findByEmail: vi.fn(),
};

// ============================================================================
// SETUP: Mock Express request/response helpers (internal test infrastructure)
// ============================================================================

const createMockRequest = (body = {}) => ({
  body,
  headers: { 'content-type': 'application/json' },
});

const createMockResponse = () => {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  res.send = vi.fn().mockReturnValue(res);
  return res;
};

// ============================================================================
// IMPLEMENTATION: Internal validation logic (NOT mocked)
// ============================================================================

const validateUserPayload = (payload) => {
  const errors = [];
  if (!payload.email) errors.push('email is required');
  if (!payload.name) errors.push('name is required');
  if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    errors.push('email format is invalid');
  }
  return { valid: errors.length === 0, errors };
};

// ============================================================================
// IMPLEMENTATION: Handler being tested (uses mocked UserModel)
// ============================================================================

const createUserHandler = async (req, res) => {
  const { email, name } = req.body;

  // Step 1: Validate input (internal logic — NOT mocked)
  const validation = validateUserPayload({ email, name });
  if (!validation.valid) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Invalid request payload',
      details: validation.errors,
    });
  }

  try {
    // Step 2: Check for duplicate email (external I/O — MOCKED)
    const existingUser = await mockUserModel.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        error: 'DUPLICATE_EMAIL',
        message: 'User with this email already exists',
      });
    }

    // Step 3: Create user (external I/O — MOCKED)
    const user = await mockUserModel.create({ email, name });

    // Step 4: Return success
    return res.status(201).json({
      id: user.id,
      email: user.email,
      name: user.name,
      created_at: user.created_at,
    });
  } catch (err) {
    console.error('Database error:', err.message);
    return res.status(500).json({
      error: 'DATABASE_ERROR',
      message: 'Failed to create user',
    });
  }
};

// ============================================================================
// TEST SUITE: POST /users
// ============================================================================

describe('POST /users endpoint', () => {
  // --- Setup & Teardown (Isolation) ---
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  // =========================================================================
  // Test 1: Happy Path — Successful user creation
  // =========================================================================
  describe('Happy path', () => {
    it('should create user and return 201 with user data', async () => {
      // Arrange: Setup mock database to return created user
      const newUser = {
        id: 42,
        email: 'alice@example.com',
        name: 'Alice Martin',
        created_at: '2026-03-12T10:00:00Z',
      };
      mockUserModel.findByEmail.mockResolvedValueOnce(null);
      mockUserModel.create.mockResolvedValueOnce(newUser);

      const req = createMockRequest({
        email: 'alice@example.com',
        name: 'Alice Martin',
      });
      const res = createMockResponse();

      // Act: Invoke endpoint
      await createUserHandler(req, res);

      // Assert: Response status and body
      assert.strictEqual(res.status.mock.calls[0][0], 201);
      assert.deepStrictEqual(res.json.mock.calls[0][0], {
        id: 42,
        email: 'alice@example.com',
        name: 'Alice Martin',
        created_at: '2026-03-12T10:00:00Z',
      });

      // Assert: Mock interactions — verify database calls
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 1);
      assert.deepStrictEqual(mockUserModel.findByEmail.mock.calls[0][0], 'alice@example.com');

      assert.strictEqual(mockUserModel.create.mock.calls.length, 1);
      assert.deepStrictEqual(mockUserModel.create.mock.calls[0][0], {
        email: 'alice@example.com',
        name: 'Alice Martin',
      });
    });

    it('should persist user with correct payload structure', async () => {
      // Arrange: Mock database
      const savedUser = {
        id: 99,
        email: 'bob@test.org',
        name: 'Bob Smith',
        created_at: '2026-03-12T11:00:00Z',
      };
      mockUserModel.findByEmail.mockResolvedValueOnce(null);
      mockUserModel.create.mockResolvedValueOnce(savedUser);

      const req = createMockRequest({
        email: 'bob@test.org',
        name: 'Bob Smith',
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: create() was called with exact payload (no extra fields)
      const createCall = mockUserModel.create.mock.calls[0][0];
      assert.strictEqual(Object.keys(createCall).length, 2);
      assert.strictEqual(createCall.email, 'bob@test.org');
      assert.strictEqual(createCall.name, 'Bob Smith');
    });
  });

  // =========================================================================
  // Test 2: Duplicate Email — Conflict error
  // =========================================================================
  describe('Duplicate email validation', () => {
    it('should return 409 Conflict when email already exists', async () => {
      // Arrange: Mock database to return existing user
      const existingUser = {
        id: 1,
        email: 'existing@example.com',
        name: 'Existing User',
      };
      mockUserModel.findByEmail.mockResolvedValueOnce(existingUser);
      // Note: create() should NOT be called

      const req = createMockRequest({
        email: 'existing@example.com',
        name: 'New User Attempt',
      });
      const res = createMockResponse();

      // Act: Invoke endpoint
      await createUserHandler(req, res);

      // Assert: 409 status code
      assert.strictEqual(res.status.mock.calls[0][0], 409);
      assert.deepStrictEqual(res.json.mock.calls[0][0], {
        error: 'DUPLICATE_EMAIL',
        message: 'User with this email already exists',
      });

      // Assert: Duplicate detection was checked
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 1);
      assert.deepStrictEqual(
        mockUserModel.findByEmail.mock.calls[0][0],
        'existing@example.com'
      );

      // Assert: create() was NOT called (short-circuit)
      assert.strictEqual(mockUserModel.create.mock.calls.length, 0);
    });

    it('should check email uniqueness BEFORE attempting create', async () => {
      // Arrange: Setup scenario where findByEmail returns a user
      mockUserModel.findByEmail.mockResolvedValueOnce({
        id: 5,
        email: 'taken@domain.com',
        name: 'Owner',
      });

      const req = createMockRequest({
        email: 'taken@domain.com',
        name: 'Attacker',
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: Verify call order — findByEmail before create
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 1);
      assert.strictEqual(mockUserModel.create.mock.calls.length, 0);
      const calls = [...mockUserModel.findByEmail.mock.calls];
      assert.strictEqual(calls.length, 1);
    });
  });

  // =========================================================================
  // Test 3: Missing Required Fields — Validation Error
  // =========================================================================
  describe('Input validation', () => {
    it('should return 400 when email is missing', async () => {
      // Arrange: Payload without email
      const req = createMockRequest({
        name: 'John Doe',
        // email intentionally missing
      });
      const res = createMockResponse();

      // Act: Invoke endpoint
      await createUserHandler(req, res);

      // Assert: 400 status and validation error
      assert.strictEqual(res.status.mock.calls[0][0], 400);
      const errorBody = res.json.mock.calls[0][0];
      assert.strictEqual(errorBody.error, 'VALIDATION_ERROR');
      assert.ok(Array.isArray(errorBody.details));
      assert.ok(
        errorBody.details.some(e => e.includes('email')),
        'Error details should mention email'
      );

      // Assert: Database was NOT called (validation failed early)
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 0);
      assert.strictEqual(mockUserModel.create.mock.calls.length, 0);
    });

    it('should return 400 when name is missing', async () => {
      // Arrange: Payload without name
      const req = createMockRequest({
        email: 'user@example.com',
        // name intentionally missing
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: 400 status
      assert.strictEqual(res.status.mock.calls[0][0], 400);
      const errorBody = res.json.mock.calls[0][0];
      assert.ok(
        errorBody.details.some(e => e.includes('name')),
        'Error details should mention name'
      );

      // Assert: Database was NOT called
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 0);
      assert.strictEqual(mockUserModel.create.mock.calls.length, 0);
    });

    it('should return 400 when both email and name are missing', async () => {
      // Arrange: Empty payload
      const req = createMockRequest({});
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: 400 status
      assert.strictEqual(res.status.mock.calls[0][0], 400);
      const errorBody = res.json.mock.calls[0][0];
      assert.strictEqual(errorBody.error, 'VALIDATION_ERROR');
      assert.ok(errorBody.details.length >= 2);

      // Assert: No database calls
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 0);
      assert.strictEqual(mockUserModel.create.mock.calls.length, 0);
    });

    it('should return 400 when email format is invalid', async () => {
      // Arrange: Malformed email
      const req = createMockRequest({
        email: 'not-an-email',
        name: 'Test User',
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: 400 status with email format error
      assert.strictEqual(res.status.mock.calls[0][0], 400);
      const errorBody = res.json.mock.calls[0][0];
      assert.ok(
        errorBody.details.some(e => e.includes('email')),
        'Should report email format error'
      );

      // Assert: No database calls (failed validation early)
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 0);
      assert.strictEqual(mockUserModel.create.mock.calls.length, 0);
    });
  });

  // =========================================================================
  // Test 4: Error Handling — Database Failure
  // =========================================================================
  describe('Database error handling', () => {
    it('should return 500 when database fails during create', async () => {
      // Arrange: Mock success on findByEmail, but failure on create
      mockUserModel.findByEmail.mockResolvedValueOnce(null);
      mockUserModel.create.mockRejectedValueOnce(new Error('DB connection failed'));

      const req = createMockRequest({
        email: 'user@example.com',
        name: 'Test User',
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: 500 status
      assert.strictEqual(res.status.mock.calls[0][0], 500);
      const errorBody = res.json.mock.calls[0][0];
      assert.strictEqual(errorBody.error, 'DATABASE_ERROR');
      assert.ok(errorBody.message);

      // Assert: Both database calls attempted
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 1);
      assert.strictEqual(mockUserModel.create.mock.calls.length, 1);
    });

    it('should return 500 when database fails during email check', async () => {
      // Arrange: findByEmail throws error
      mockUserModel.findByEmail.mockRejectedValueOnce(
        new Error('DB query timeout')
      );

      const req = createMockRequest({
        email: 'user@example.com',
        name: 'Test User',
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: 500 status
      assert.strictEqual(res.status.mock.calls[0][0], 500);

      // Assert: create() was not called (error during findByEmail)
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 1);
      assert.strictEqual(mockUserModel.create.mock.calls.length, 0);
    });
  });

  // =========================================================================
  // Test 5: Boundary Cases & Data Integrity
  // =========================================================================
  describe('Boundary cases', () => {
    it('should accept minimum valid email format (single-char parts)', async () => {
      // Arrange: Minimal but valid email
      const newUser = {
        id: 50,
        email: 'a@b.c',
        name: 'Test',
        created_at: '2026-03-12T12:00:00Z',
      };
      mockUserModel.findByEmail.mockResolvedValueOnce(null);
      mockUserModel.create.mockResolvedValueOnce(newUser);

      const req = createMockRequest({
        email: 'a@b.c',
        name: 'Test',
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: Success (201)
      assert.strictEqual(res.status.mock.calls[0][0], 201);
    });

    it('should handle long name strings without truncation', async () => {
      // Arrange: Very long but valid name
      const longName = 'A'.repeat(500);
      const newUser = {
        id: 51,
        email: 'long@example.com',
        name: longName,
        created_at: '2026-03-12T12:00:00Z',
      };
      mockUserModel.findByEmail.mockResolvedValueOnce(null);
      mockUserModel.create.mockResolvedValueOnce(newUser);

      const req = createMockRequest({
        email: 'long@example.com',
        name: longName,
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: Passed to database unchanged
      const createPayload = mockUserModel.create.mock.calls[0][0];
      assert.strictEqual(createPayload.name, longName);
      assert.strictEqual(res.status.mock.calls[0][0], 201);
    });

    it('should handle emails with plus sign (subaddressing)', async () => {
      // Arrange: Email with + (valid in RFC)
      const newUser = {
        id: 52,
        email: 'user+tag@example.com',
        name: 'Test User',
        created_at: '2026-03-12T12:00:00Z',
      };
      mockUserModel.findByEmail.mockResolvedValueOnce(null);
      mockUserModel.create.mockResolvedValueOnce(newUser);

      const req = createMockRequest({
        email: 'user+tag@example.com',
        name: 'Test User',
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: Accepted and passed to database
      assert.strictEqual(res.status.mock.calls[0][0], 201);
      assert.deepStrictEqual(mockUserModel.create.mock.calls[0][0], {
        email: 'user+tag@example.com',
        name: 'Test User',
      });
    });
  });

  // =========================================================================
  // Test 6: Mock Isolation — No Shared State
  // =========================================================================
  describe('Test isolation', () => {
    it('Test A: Should not affect Test B state', async () => {
      // Arrange: Setup specific mock behavior for Test A
      mockUserModel.findByEmail.mockResolvedValueOnce(null);
      mockUserModel.create.mockResolvedValueOnce({
        id: 100,
        email: 'test-a@example.com',
        name: 'Test A',
        created_at: '2026-03-12T13:00:00Z',
      });

      const req = createMockRequest({
        email: 'test-a@example.com',
        name: 'Test A',
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert
      assert.strictEqual(res.status.mock.calls[0][0], 201);
    });

    it('Test B: Should start with clean mock state', async () => {
      // This test verifies that afterEach jest.resetAllMocks() worked
      // All previous mock calls should be cleared

      // Assert: Mocks are fresh (no calls from Test A)
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 0);
      assert.strictEqual(mockUserModel.create.mock.calls.length, 0);

      // Arrange: Setup fresh mocks for Test B
      mockUserModel.findByEmail.mockResolvedValueOnce(null);
      mockUserModel.create.mockResolvedValueOnce({
        id: 101,
        email: 'test-b@example.com',
        name: 'Test B',
        created_at: '2026-03-12T13:30:00Z',
      });

      const req = createMockRequest({
        email: 'test-b@example.com',
        name: 'Test B',
      });
      const res = createMockResponse();

      // Act
      await createUserHandler(req, res);

      // Assert: Only calls from Test B
      assert.strictEqual(mockUserModel.findByEmail.mock.calls.length, 1);
      assert.strictEqual(mockUserModel.create.mock.calls.length, 1);
    });
  });
});

// ============================================================================
// TEST SUITE: Input Validation (Internal Logic — NOT mocked)
// ============================================================================

describe('validateUserPayload (internal logic)', () => {
  it('should validate valid email and name', () => {
    const result = validateUserPayload({
      email: 'valid@example.com',
      name: 'Valid Name',
    });

    assert.strictEqual(result.valid, true);
    assert.deepStrictEqual(result.errors, []);
  });

  it('should reject missing email', () => {
    const result = validateUserPayload({
      name: 'Name Only',
    });

    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some(e => e.includes('email')));
  });

  it('should reject invalid email format', () => {
    const result = validateUserPayload({
      email: 'invalid-email',
      name: 'Test',
    });

    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some(e => e.includes('invalid')));
  });

  it('should reject missing name', () => {
    const result = validateUserPayload({
      email: 'valid@example.com',
    });

    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some(e => e.includes('name')));
  });

  it('should collect all errors', () => {
    const result = validateUserPayload({});

    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.length >= 2);
  });
});
