// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { ok, err } from '../../server/capabilities/_shared/result.js';
import { capabilityError } from '../../server/capabilities/_shared/errors.js';
import { createCapabilityContext } from '../../server/capabilities/_shared/context.js';
import { sendJson, sendCapabilityError } from '../../server/capabilities/_shared/http.js';

// ============================================================
// result.js
// ============================================================

describe('result helpers', () => {
  describe('ok()', () => {
    it('should return an ok-shaped object with ok:true and the given value', () => {
      // Arrange
      const payload = { id: 42, name: 'test' };

      // Act
      const result = ok(payload);

      // Assert
      expect(result.ok).toBe(true);
      expect(result.value).toStrictEqual(payload);
    });

    it('should return ok:true for primitive value', () => {
      // Arrange + Act
      const result = ok(0);

      // Assert
      expect(result.ok).toBe(true);
      expect(result.value).toBe(0);
    });

    it('should return ok:true for null value', () => {
      // Arrange + Act
      const result = ok(null);

      // Assert
      expect(result.ok).toBe(true);
      expect(result.value).toBeNull();
    });

    it('should not include an error field', () => {
      // Act
      const result = ok('data');

      // Assert
      expect('error' in result).toBe(false);
    });
  });

  describe('err()', () => {
    it('should return an error-shaped object with ok:false and the given error', () => {
      // Arrange
      const errorPayload = { code: 'NOT_FOUND', message: 'resource not found' };

      // Act
      const result = err(errorPayload);

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toStrictEqual(errorPayload);
    });

    it('should return ok:false for string error', () => {
      // Act
      const result = err('VALIDATION_FAILED');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('VALIDATION_FAILED');
    });

    it('should not include a value field', () => {
      // Act
      const result = err('some error');

      // Assert
      expect('value' in result).toBe(false);
    });
  });

  describe('result type discrimination', () => {
    it('should distinguish ok from err via the ok flag', () => {
      // Arrange
      const success = ok({ data: 1 });
      const failure = err({ code: 'FAIL' });

      // Assert
      expect(success.ok).not.toBe(failure.ok);
    });
  });
});

// ============================================================
// errors.js
// ============================================================

describe('capabilityError()', () => {
  it('should create an error object with all required fields', () => {
    // Act
    const error = capabilityError('AGENT_NOT_FOUND', 404, 'agent not found');

    // Assert
    expect(error.code).toBe('AGENT_NOT_FOUND');
    expect(error.http_status).toBe(404);
    expect(error.message).toBe('agent not found');
  });

  it('should include details when provided', () => {
    // Arrange
    const details = { agentId: 'mais_qa_one', tier: 'diamond' };

    // Act
    const error = capabilityError('AGENT_NOT_FOUND', 404, 'not found', details);

    // Assert
    expect(error.details).toStrictEqual(details);
  });

  it('should omit details field when details is undefined', () => {
    // Act
    const error = capabilityError('INTERNAL', 500, 'server error');

    // Assert
    expect('details' in error).toBe(false);
  });

  it('should support 400-level status codes for client errors', () => {
    // Act
    const error = capabilityError('BAD_REQUEST', 400, 'invalid input');

    // Assert
    expect(error.http_status).toBe(400);
    expect(error.code).toBe('BAD_REQUEST');
  });

  it('should support 500-level status codes for server errors', () => {
    // Act
    const error = capabilityError('INTERNAL_ERROR', 503, 'service unavailable');

    // Assert
    expect(error.http_status).toBe(503);
  });
});

// ============================================================
// context.js
// ============================================================

describe('createCapabilityContext()', () => {
  function makeReq(headers = {}, remoteAddress = '127.0.0.1', localPort = 4175) {
    return {
      headers,
      get: (name) => headers[name.toLowerCase()] ?? undefined,
      socket: { remoteAddress, localPort },
      connection: { remoteAddress },
      ip: remoteAddress,
    };
  }

  // HF-SEC-2b-01b: petición del propio navegador (Host y Origin exactos).
  const SAME_ORIGIN = { host: '127.0.0.1:4175', origin: 'http://127.0.0.1:4175' };

  it('should use x-correlation-id header when provided', () => {
    // Arrange
    const req = makeReq({ 'x-correlation-id': 'corr-abc-123' });

    // Act
    const ctx = createCapabilityContext(req, '/workspace');

    // Assert
    expect(ctx.correlation_id).toBe('corr-abc-123');
  });

  it('should generate a correlation_id when header is absent', () => {
    // Arrange
    const req = makeReq({});

    // Act
    const ctx = createCapabilityContext(req, '/workspace');

    // Assert
    expect(ctx.correlation_id).toMatch(/^corr-\d+-[a-z0-9]+$/);
  });

  it('should use x-request-id header when provided', () => {
    // Arrange
    const req = makeReq({ 'x-request-id': 'req-xyz-789' });

    // Act
    const ctx = createCapabilityContext(req, '/workspace');

    // Assert
    expect(ctx.request_id).toBe('req-xyz-789');
  });

  it('should derive request_id from correlation_id when x-request-id is absent', () => {
    // Arrange
    const req = makeReq({ 'x-correlation-id': 'corr-test' });

    // Act
    const ctx = createCapabilityContext(req, '/workspace');

    // Assert
    expect(ctx.request_id).toBe('corr-test-req');
  });

  it('should use x-mais-actor header as actor', () => {
    // Arrange
    const req = makeReq({ 'x-mais-actor': 'mais_qa_one' });

    // Act
    const ctx = createCapabilityContext(req, '/workspace');

    // Assert
    expect(ctx.actor).toBe('mais_qa_one');
  });

  it('should default actor to "agent-lab-ui" when header is absent', () => {
    // Act
    const ctx = createCapabilityContext(makeReq({}), '/workspace');

    // Assert
    expect(ctx.actor).toBe('agent-lab-ui');
  });

  it('should split x-mais-scope by comma into an array', () => {
    // Arrange
    const req = makeReq({ 'x-mais-scope': 'dev,admin,read' });

    // Act
    const ctx = createCapabilityContext(req, '/workspace');

    // Assert
    expect(ctx.scope).toStrictEqual(['dev', 'admin', 'read']);
  });

  it('should trim whitespace from scope values', () => {
    // Arrange
    const req = makeReq({ 'x-mais-scope': 'dev , admin , read' });

    // Act
    const ctx = createCapabilityContext(req, '/workspace');

    // Assert
    expect(ctx.scope).toStrictEqual(['dev', 'admin', 'read']);
  });

  it('should default scope to ["dev"] when header is absent', () => {
    // Act
    const ctx = createCapabilityContext(makeReq({}), '/workspace');

    // Assert
    expect(ctx.scope).toStrictEqual(['dev']);
  });

  it('should set workspace_root from the provided argument', () => {
    // Arrange
    const req = makeReq({});

    // Act
    const ctx = createCapabilityContext(req, '/projects/mais');

    // Assert
    expect(ctx.workspace_root).toBe('/projects/mais');
  });

  it('should set policy_verdict to "allow" for loopback requests with the exact Origin and Host', () => {
    // Act
    const ctx = createCapabilityContext(makeReq(SAME_ORIGIN, '127.0.0.1'), '/workspace');

    // Assert
    expect(ctx.policy_verdict).toBe('allow');
  });

  it('should set policy_verdict to "deny" for loopback requests without Origin nor local token', () => {
    const ctx = createCapabilityContext(makeReq({ host: '127.0.0.1:4175' }, '127.0.0.1'), '/workspace');
    expect(ctx.policy_verdict).toBe('deny');
  });

  it('should set policy_verdict to "deny" for a localhost Origin on another port', () => {
    const ctx = createCapabilityContext(
      makeReq({ host: '127.0.0.1:4175', origin: 'http://localhost:9999' }, '127.0.0.1'),
      '/workspace'
    );
    expect(ctx.policy_verdict).toBe('deny');
  });

  it('should set policy_verdict to "deny" for non-loopback requests', () => {
    // Act
    const ctx = createCapabilityContext(makeReq(SAME_ORIGIN, '203.0.113.10'), '/workspace');

    // Assert
    expect(ctx.policy_verdict).toBe('deny');
  });

  it('should ignore X-Forwarded-For from a non-loopback socket', () => {
    const ctx = createCapabilityContext(
      makeReq({ ...SAME_ORIGIN, 'x-forwarded-for': '127.0.0.1' }, '203.0.113.10'),
      '/workspace'
    );
    expect(ctx.policy_verdict).toBe('deny');
  });
});

// ============================================================
// http.js
// ============================================================

describe('sendJson()', () => {
  function makeRes() {
    const res = {
      _status: null,
      _body: null,
      status(code) {
        this._status = code;
        return this;
      },
      json(body) {
        this._body = body;
        return this;
      },
    };
    return res;
  }

  it('should call res.status(200) and res.json() with the given data', () => {
    // Arrange
    const res = makeRes();
    const data = { agents: ['mais_qa_one'], count: 1 };

    // Act
    sendJson(res, data);

    // Assert
    expect(res._status).toBe(200);
    expect(res._body).toStrictEqual(data);
  });

  it('should use the provided status code when specified', () => {
    // Arrange
    const res = makeRes();

    // Act
    sendJson(res, { created: true }, 201);

    // Assert
    expect(res._status).toBe(201);
  });

  it('should send null data without error', () => {
    // Arrange
    const res = makeRes();

    // Act
    sendJson(res, null);

    // Assert
    expect(res._status).toBe(200);
    expect(res._body).toBeNull();
  });
});

describe('sendCapabilityError()', () => {
  function makeRes() {
    const res = {
      _status: null,
      _body: null,
      status(code) {
        this._status = code;
        return this;
      },
      json(body) {
        this._body = body;
        return this;
      },
    };
    return res;
  }

  it('should set HTTP status from error.http_status', () => {
    // Arrange
    const res = makeRes();
    const error = capabilityError('NOT_FOUND', 404, 'resource not found');

    // Act
    sendCapabilityError(res, error);

    // Assert
    expect(res._status).toBe(404);
  });

  it('should return ok:false in the response body', () => {
    // Arrange
    const res = makeRes();
    const error = capabilityError('BAD_REQUEST', 400, 'invalid input');

    // Act
    sendCapabilityError(res, error);

    // Assert
    expect(res._body.ok).toBe(false);
  });

  it('should include the error code and message in the response', () => {
    // Arrange
    const res = makeRes();
    const error = capabilityError('AGENT_REQUIRED', 400, 'agent parameter is required');

    // Act
    sendCapabilityError(res, error);

    // Assert
    expect(res._body.error.code).toBe('AGENT_REQUIRED');
    expect(res._body.error.message).toBe('agent parameter is required');
  });

  it('should include details in the response when provided', () => {
    // Arrange
    const res = makeRes();
    const error = capabilityError('VALIDATION', 422, 'schema mismatch', { field: 'agent', got: 'null' });

    // Act
    sendCapabilityError(res, error);

    // Assert
    expect(res._body.error.details).toStrictEqual({ field: 'agent', got: 'null' });
  });

  it('should omit details from the response when error has no details', () => {
    // Arrange
    const res = makeRes();
    const error = capabilityError('INTERNAL', 500, 'server error');

    // Act
    sendCapabilityError(res, error);

    // Assert
    expect('details' in res._body.error).toBe(false);
  });
});
