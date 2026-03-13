import { describe, it, expect, beforeEach } from 'vitest';
import { Readable } from 'node:stream';
import { handleCreateUser } from '../router';
import type { RequestContext } from '../../_shared/context';

/**
 * Mock helpers
 */
function createMockRequest(body: string): Readable {
  const req = new Readable();
  req.push(body);
  req.push(null);
  return req as any;
}

function createMockResponse() {
  let statusCode = 200;
  let data: string = '';
  const headers: Record<string, string> = {};

  return {
    writeHead(code: number, head?: Record<string, string>) {
      statusCode = code;
      if (head) Object.assign(headers, head);
    },
    setHeader(key: string, value: string) {
      headers[key] = value;
    },
    end(chunk?: string) {
      if (chunk) data += chunk;
    },
    write(chunk: string) {
      data += chunk;
    },
    getStatusCode() {
      return statusCode;
    },
    getData() {
      return data;
    },
    getHeaders() {
      return headers;
    },
  };
}

function createMockContext(requestBody: string): RequestContext {
  const req = createMockRequest(requestBody);
  const res = createMockResponse();

  return {
    req: req as any,
    res: res as any,
    url: new URL('http://localhost/api/users'),
    capability: {
      request_id: 'req-123',
      correlation_id: 'corr-123',
      actor: 'test-user',
      scope: ['test'],
      workspace_root: '/tmp',
      policy_verdict: 'allow',
    },
  };
}

describe('handleCreateUser', () => {
  it('should create a user with valid input', async () => {
    const validPayload = JSON.stringify({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      age: 25,
    });

    const ctx = createMockContext(validPayload);
    await handleCreateUser(ctx);

    const res = ctx.res as any;
    const statusCode = res.getStatusCode();
    const responseData = JSON.parse(res.getData());

    expect(statusCode).toBe(201);
    expect(responseData.ok).toBe(true);
    expect(responseData.data).toBeDefined();
    expect(responseData.data.id).toBeDefined();
    expect(responseData.data.name).toBe('Alice Johnson');
    expect(responseData.data.email).toBe('alice@example.com');
    expect(responseData.data.age).toBe(25);
    expect(responseData.data.created_at).toBeDefined();
  });

  it('should return 400 when name is missing', async () => {
    const invalidPayload = JSON.stringify({
      email: 'test@example.com',
      age: 25,
    });

    const ctx = createMockContext(invalidPayload);
    await handleCreateUser(ctx);

    const res = ctx.res as any;
    const statusCode = res.getStatusCode();
    const responseData = JSON.parse(res.getData());

    expect(statusCode).toBe(400);
    expect(responseData.ok).toBe(false);
    expect(responseData.error.code).toBe('VALIDATION_ERROR');
  });

  it('should return 400 when email is invalid format', async () => {
    const invalidPayload = JSON.stringify({
      name: 'John Doe',
      email: 'not-an-email',
      age: 30,
    });

    const ctx = createMockContext(invalidPayload);
    await handleCreateUser(ctx);

    const res = ctx.res as any;
    const statusCode = res.getStatusCode();
    const responseData = JSON.parse(res.getData());

    expect(statusCode).toBe(400);
    expect(responseData.error.code).toBe('VALIDATION_ERROR');
  });

  it('should return 400 when age is below 18', async () => {
    const invalidPayload = JSON.stringify({
      name: 'Young User',
      email: 'young@example.com',
      age: 17,
    });

    const ctx = createMockContext(invalidPayload);
    await handleCreateUser(ctx);

    const res = ctx.res as any;
    const statusCode = res.getStatusCode();
    const responseData = JSON.parse(res.getData());

    expect(statusCode).toBe(400);
    expect(responseData.error.code).toBe('VALIDATION_ERROR');
  });

  it('should return 400 when age is not an integer', async () => {
    const invalidPayload = JSON.stringify({
      name: 'Float User',
      email: 'float@example.com',
      age: 25.5,
    });

    const ctx = createMockContext(invalidPayload);
    await handleCreateUser(ctx);

    const res = ctx.res as any;
    const statusCode = res.getStatusCode();
    const responseData = JSON.parse(res.getData());

    expect(statusCode).toBe(400);
    expect(responseData.error.code).toBe('VALIDATION_ERROR');
  });

  it('should return 400 when request body is invalid JSON', async () => {
    const invalidJson = '{invalid json}';

    const ctx = createMockContext(invalidJson);
    await handleCreateUser(ctx);

    const res = ctx.res as any;
    const statusCode = res.getStatusCode();
    const responseData = JSON.parse(res.getData());

    expect(statusCode).toBe(400);
    expect(responseData.error.code).toBe('INVALID_JSON');
  });

  it('should return 400 when request body is empty', async () => {
    const emptyPayload = '';

    const ctx = createMockContext(emptyPayload);
    await handleCreateUser(ctx);

    const res = ctx.res as any;
    const statusCode = res.getStatusCode();
    const responseData = JSON.parse(res.getData());

    expect(statusCode).toBe(400);
    expect(responseData.error.code).toBe('VALIDATION_ERROR');
  });

  it('should return 201 with minimal valid input', async () => {
    const minimalPayload = JSON.stringify({
      name: 'Bob',
      email: 'bob@test.io',
      age: 18,
    });

    const ctx = createMockContext(minimalPayload);
    await handleCreateUser(ctx);

    const res = ctx.res as any;
    const statusCode = res.getStatusCode();
    const responseData = JSON.parse(res.getData());

    expect(statusCode).toBe(201);
    expect(responseData.ok).toBe(true);
    expect(responseData.data.age).toBe(18);
  });

  it('should generate unique IDs for each user', async () => {
    const payload = JSON.stringify({
      name: 'User A',
      email: 'usera@example.com',
      age: 25,
    });

    const ctx1 = createMockContext(payload);
    await handleCreateUser(ctx1);
    const res1 = ctx1.res as any;
    const data1 = JSON.parse(res1.getData());

    const ctx2 = createMockContext(payload);
    await handleCreateUser(ctx2);
    const res2 = ctx2.res as any;
    const data2 = JSON.parse(res2.getData());

    expect(data1.data.id).not.toBe(data2.data.id);
  });

  it('should set correct response headers', async () => {
    const validPayload = JSON.stringify({
      name: 'Alice',
      email: 'alice@example.com',
      age: 25,
    });

    const ctx = createMockContext(validPayload);
    await handleCreateUser(ctx);

    const res = ctx.res as any;
    const headers = res.getHeaders();

    expect(headers['Content-Type']).toBe('application/json');
  });
});
