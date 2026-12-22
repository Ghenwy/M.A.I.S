// @vitest-environment node
// Unit tests for correlation middleware.
// BDD format: describe + it('should...'). AAA pattern. No I/O.
import { describe, it, expect, vi } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'http';
import { correlationMiddleware, getCorrelationId } from '../correlation.ts';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeReq(headers: Record<string, string> = {}): IncomingMessage {
  return { headers } as unknown as IncomingMessage;
}

function makeRes(): ServerResponse & { headers: Record<string, string> } {
  const headers: Record<string, string> = {};
  return {
    setHeader: vi.fn((name: string, value: string) => { headers[name] = value; }),
    headers,
  } as unknown as ServerResponse & { headers: Record<string, string> };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('correlationMiddleware()', () => {
  it('should propagate an existing x-correlation-id header to the response', () => {
    // Arrange
    const req = makeReq({ 'x-correlation-id': 'existing-corr-id' });
    const res = makeRes();
    const next = vi.fn();
    // Act
    correlationMiddleware(req, res, next);
    // Assert
    expect(res.setHeader).toHaveBeenCalledWith('x-correlation-id', 'existing-corr-id');
  });

  it('should generate a new correlation ID when x-correlation-id header is absent', () => {
    // Arrange
    const req = makeReq({});
    const res = makeRes();
    const next = vi.fn();
    // Act
    correlationMiddleware(req, res, next);
    // Assert
    expect(res.setHeader).toHaveBeenCalledWith(
      'x-correlation-id',
      expect.stringMatching(/^corr-\d+-[a-z0-9]+$/),
    );
  });

  it('should attach the correlation ID to the request object', () => {
    // Arrange
    const req = makeReq({ 'x-correlation-id': 'injected-id' });
    const res = makeRes();
    const next = vi.fn();
    // Act
    correlationMiddleware(req, res, next);
    // Assert
    expect((req as unknown as Record<string, unknown>).correlationId).toBe('injected-id');
  });

  it('should call next() exactly once', () => {
    // Arrange
    const req = makeReq();
    const res = makeRes();
    const next = vi.fn();
    // Act
    correlationMiddleware(req, res, next);
    // Assert
    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe('getCorrelationId()', () => {
  it('should return the correlationId attached to the request', () => {
    // Arrange
    const req = makeReq();
    (req as unknown as Record<string, unknown>).correlationId = 'my-corr-id';
    // Act
    const id = getCorrelationId(req);
    // Assert
    expect(id).toBe('my-corr-id');
  });

  it('should return "unknown" when no correlationId is attached', () => {
    // Arrange
    const req = makeReq();
    // Act
    const id = getCorrelationId(req);
    // Assert
    expect(id).toBe('unknown');
  });
});
