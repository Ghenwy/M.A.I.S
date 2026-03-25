// @vitest-environment node
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { createTimeoutMiddleware, createErrorHandler, AppError, StructuredLogger } from '../timeout-middleware';

type TimeoutMiddleware = ReturnType<typeof createTimeoutMiddleware>;
type TimeoutRequest = Parameters<TimeoutMiddleware>[0] & {
  correlationId?: string;
  abortSignal?: AbortSignal;
  method: string;
  path: string;
  headers: Record<string, string>;
};

type TimeoutResponse = Parameters<TimeoutMiddleware>[1] & {
  _finishCallback?: () => void;
  _closeCallback?: () => void;
  headersSent: boolean;
  statusCode: number;
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
  on: ReturnType<typeof vi.fn>;
};

function getErrorPayload(response: TimeoutResponse): { error: Record<string, unknown> } {
  return response.json.mock.calls[0]?.[0] as { error: Record<string, unknown> };
}

function getLoggedEntry(method: 'log' | 'error'): Record<string, unknown> {
  const entry = vi.mocked(console[method]).mock.calls[0]?.[0];
  if (typeof entry !== 'string') {
    throw new Error(`Expected JSON ${method} entry`);
  }
  return JSON.parse(entry) as Record<string, unknown>;
}

/**
 * Unit tests for timeout middleware and error handling
 * Focused on core logic without requiring Express/supertest
 */

describe('AppError', () => {
  it('should create error with code, message, and statusCode', () => {
    const error = new AppError(
      'REQUEST_TIMEOUT',
      'Request exceeded timeout',
      503,
      'corr-123'
    );

    expect(error.code).toBe('REQUEST_TIMEOUT');
    expect(error.message).toBe('Request exceeded timeout');
    expect(error.statusCode).toBe(503);
    expect(error.correlationId).toBe('corr-123');
  });

  it('should have default statusCode of 500', () => {
    const error = new AppError('TEST_ERROR', 'Test message');
    expect(error.statusCode).toBe(500);
  });

  it('should convert to JSON with structured format', () => {
    const error = new AppError(
      'VALIDATION_ERROR',
      'Invalid input',
      400,
      'corr-456'
    );

    const json = error.toJSON();

    expect(json.error.code).toBe('VALIDATION_ERROR');
    expect(json.error.message).toBe('Invalid input');
    expect(json.error.correlationId).toBe('corr-456');
    expect(json.error.timestamp).toBeDefined();
    expect(typeof json.error.timestamp).toBe('string');
  });

  it('should be instanceof Error', () => {
    const error = new AppError('TEST', 'test');
    expect(error instanceof Error).toBe(true);
  });
});

describe('createTimeoutMiddleware', () => {
  let mockReq: TimeoutRequest;
  let mockRes: TimeoutResponse;
  let nextCalled: boolean;

  beforeEach(() => {
    mockReq = {
      method: 'GET',
      path: '/test',
      headers: {}
    } as unknown as TimeoutRequest;

    mockRes = {
      headersSent: false,
      statusCode: 200,
      status: vi.fn(function(this: Record<string, unknown>, code: unknown) {
        this.statusCode = code;
        return this;
      }),
      json: vi.fn(function(this: Record<string, unknown>, _body: unknown) {
        return this;
      }),
      on: vi.fn(function(this: Record<string, unknown>, event: string, callback: unknown) {
        if (event === 'finish') mockRes._finishCallback = callback;
        if (event === 'close') mockRes._closeCallback = callback;
        return this;
      })
    } as unknown as TimeoutResponse;

    nextCalled = false;
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('should call next() to proceed to next middleware', () => {
    const middleware = createTimeoutMiddleware(10000);
    const next = vi.fn();

    middleware(mockReq, mockRes, next);

    expect(next).toHaveBeenCalled();
  });

  it('should assign correlationId to request', () => {
    const middleware = createTimeoutMiddleware(10000);
    const next = vi.fn();

    middleware(mockReq, mockRes, next);

    expect(mockReq.correlationId).toBeDefined();
    expect(typeof mockReq.correlationId).toBe('string');
    expect(mockReq.correlationId.length).toBeGreaterThan(0);
  });

  it('should attach abortSignal to request', () => {
    const middleware = createTimeoutMiddleware(10000);
    const next = vi.fn();

    middleware(mockReq, mockRes, next);

    expect(mockReq.abortSignal).toBeDefined();
    expect(mockReq.abortSignal).toBeInstanceOf(AbortSignal);
  });

  it('should set timeout for request termination', () => {
    const setTimeoutSpy = vi.spyOn(global, 'setTimeout');
    const middleware = createTimeoutMiddleware(5000);
    const next = vi.fn();

    middleware(mockReq, mockRes, next);

    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 5000);
    setTimeoutSpy.mockRestore();
  });

  it('should respond with 503 on timeout', () => {
    vi.useFakeTimers();
    const middleware = createTimeoutMiddleware(100);
    const next = vi.fn();

    middleware(mockReq, mockRes, next);
    vi.advanceTimersByTime(100);

    expect(mockRes.status).toHaveBeenCalledWith(503);
    expect(mockRes.json).toHaveBeenCalled();

    const errorResponse = getErrorPayload(mockRes);
    expect(errorResponse.error.code).toBe('REQUEST_TIMEOUT');

    vi.useRealTimers();
  });

  it('should include correlationId in timeout error response', () => {
    vi.useFakeTimers();
    const middleware = createTimeoutMiddleware(100);
    const next = vi.fn();

    middleware(mockReq, mockRes, next);
    const correlationId = mockReq.correlationId;

    vi.advanceTimersByTime(100);

    const errorResponse = getErrorPayload(mockRes);
    expect(errorResponse.error.correlationId).toBe(correlationId);

    vi.useRealTimers();
  });

  it('should cleanup timeout on response finish', () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');
    const middleware = createTimeoutMiddleware(10000);
    const next = vi.fn();

    middleware(mockReq, mockRes, next);

    // Simulate response finish
    mockRes._finishCallback?.();

    expect(clearTimeoutSpy).toHaveBeenCalled();

    vi.useRealTimers();
    clearTimeoutSpy.mockRestore();
  });

  it('should not respond if headers already sent', () => {
    vi.useFakeTimers();
    mockRes.headersSent = true;
    const middleware = createTimeoutMiddleware(100);
    const next = vi.fn();

    middleware(mockReq, mockRes, next);
    vi.advanceTimersByTime(100);

    expect(mockRes.json).not.toHaveBeenCalled();

    vi.useRealTimers();
  });
});

describe('createErrorHandler', () => {
  let mockReq: TimeoutRequest;
  let mockRes: TimeoutResponse;

  beforeEach(() => {
    mockReq = {
      method: 'GET',
      path: '/test',
      correlationId: 'test-corr-id'
    } as unknown as TimeoutRequest;

    mockRes = {
      statusCode: 200,
      status: vi.fn(function(this: Record<string, unknown>, code: unknown) {
        this.statusCode = code;
        return this;
      }),
      json: vi.fn(function(this: Record<string, unknown>, _body: unknown) {
        return this;
      })
    } as unknown as TimeoutResponse;

    // Mock console methods
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should respond with AppError status and JSON', () => {
    const handler = createErrorHandler();
    const error = new AppError('TEST_ERROR', 'Test message', 400, 'corr-123');
    const next = vi.fn();

    handler(error, mockReq, mockRes, next);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalled();
  });

  it('should respond with 500 for generic Error', () => {
    const handler = createErrorHandler();
    const error = new Error('Generic error');
    const next = vi.fn();

    handler(error, mockReq, mockRes, next);

    expect(mockRes.status).toHaveBeenCalledWith(500);
    expect(mockRes.json).toHaveBeenCalled();
  });

  it('should mask generic error messages', () => {
    const handler = createErrorHandler();
    const error = new Error('Sensitive: password_hash exposed');
    const next = vi.fn();

    handler(error, mockReq, mockRes, next);

    const response = getErrorPayload(mockRes);
    expect(response.error.message).toBe('Internal server error');
    expect(response.error.message).not.toContain('password');
  });

  it('should use correlationId from request', () => {
    const handler = createErrorHandler();
    mockReq.correlationId = 'test-corr-id-123';
    const error = new Error('Test');
    const next = vi.fn();

    handler(error, mockReq, mockRes, next);

    const response = getErrorPayload(mockRes);
    expect(response.error.correlationId).toBe('test-corr-id-123');
  });

  it('should generate correlationId if missing from request', () => {
    const handler = createErrorHandler();
    delete mockReq.correlationId;
    const error = new Error('Test');
    const next = vi.fn();

    handler(error, mockReq, mockRes, next);

    const response = getErrorPayload(mockRes);
    expect(response.error.correlationId).toBeDefined();
    expect(typeof response.error.correlationId).toBe('string');
  });
});

describe('Structured Logging', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should log with JSON structure', () => {
    StructuredLogger.info('test_event', 'corr-123');

    const parsed = getLoggedEntry('log');

    expect(parsed.timestamp_utc).toBeDefined();
    expect(parsed.correlation_id).toBe('corr-123');
    expect(parsed.level).toBe('info');
    expect(parsed.message).toBe('test_event');
  });

  it('should include metadata in JSON log', () => {
    StructuredLogger.info('test_event', 'corr-123', { method: 'GET', path: '/api' });

    const parsed = getLoggedEntry('log');

    expect(parsed.method).toBe('GET');
    expect(parsed.path).toBe('/api');
  });

  it('should log errors with error level', () => {
    StructuredLogger.error('error_event', 'corr-456', { code: 'TIMEOUT' });

    const parsed = getLoggedEntry('error');

    expect(parsed.level).toBe('error');
    expect(parsed.code).toBe('TIMEOUT');
  });
});
