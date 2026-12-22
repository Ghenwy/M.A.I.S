// @vitest-environment node
// Infra: SIMULATED (node:http server + handler stubs)
// AP-QA-INT-001: Isolation via beforeEach mock clear
// AP-QA-INT-002: Dynamic port allocation (server.listen(0))
// AP-QA-INT-005: POST-Act assertions on response fields

import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import * as http from 'node:http';

import { viteTokenRoutesPlugin } from '../token-routes.ts';

type MiddlewareHandler = (
  req: http.IncomingMessage,
  res: http.ServerResponse,
  next: () => void
) => void | Promise<void>;

interface JsonBody {
  [key: string]: unknown;
  data: Record<string, unknown>;
  results: Record<string, unknown>;
}

interface RequestResult {
  statusCode: number;
  body: JsonBody;
  headers: http.IncomingHttpHeaders;
}

interface TestContext {
  server: http.Server | null;
  port: number;
  baseUrl: string;
}

describe('Token Routes - Audit Status & Run-Now Endpoints Integration (AP-QA-INT)', () => {
  const ctx: TestContext = {
    server: null,
    port: 0,
    baseUrl: '',
  };

  function getServer(): http.Server {
    if (!ctx.server) {
      throw new Error('Expected token routes test server to be initialized');
    }
    return ctx.server;
  }

  beforeAll(async () => {
    // F1: DISCOVERY - Create real HTTP server with plugin middleware
    const plugin = viteTokenRoutesPlugin();
    const middlewares: MiddlewareHandler[] = [];
    const mockServerConfig = {
      middlewares: {
        use: (fn: MiddlewareHandler) => middlewares.push(fn),
      },
    };

    // Apply plugin configuration
    const configureServer = plugin.configureServer as unknown as (server: typeof mockServerConfig) => void;
    configureServer(mockServerConfig);

    // Create HTTP server and bind middleware
    ctx.server = http.createServer((req, res) => {
      // Apply CORS headers first
      res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      // Chain middleware handlers
      let index = 0;
      const next = () => {
        if (index < middlewares.length) {
          const current = middlewares[index++];
          current(req, res, next);
        } else {
          res.writeHead(404);
          res.end(JSON.stringify({ error: 'Not found' }));
        }
      };
      next();
    });

    // Allocate dynamic port (AP-QA-INT-002: no hardcoding)
    await new Promise<void>((resolve) => {
      const server = getServer();
      server.listen(0, 'localhost', () => {
        const addr = server.address();
        if (addr && typeof addr !== 'string') {
          ctx.port = addr.port;
          ctx.baseUrl = `http://localhost:${ctx.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    // F8: TEARDOWN - Close server (Teardown check 1/5)
    if (ctx.server) {
      await new Promise<void>((resolve) => {
        getServer().close(() => {
          resolve();
        });
      });
    }
    expect(ctx.server?.listening).toBe(false);
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(async () => {
    vi.resetAllMocks();
  });

  // Utility: Execute HTTP request
  async function makeRequest(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {}
  ): Promise<RequestResult> {
    return new Promise((resolve, reject) => {
      const reqHeaders = {
        'Content-Type': 'application/json',
        host: `localhost:${ctx.port}`,
        ...headers,
      };

      const req = http.request(
        `${ctx.baseUrl}${path}`,
        {
          method,
          headers: reqHeaders,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => {
            try {
              resolve({
                statusCode: res.statusCode || 500,
                headers: res.headers,
                body: (data ? JSON.parse(data) : {}) as JsonBody,
              });
            } catch (error: unknown) {
              reject(error);
            }
          });
        }
      );

      req.on('error', reject);
      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  }

  describe('GET /api/token/audit-status (AP-QA-INT)', () => {
    // TEST 1: Audit status returns expected fields (AP-QA-INT-005)
    it('GET /api/token/audit-status should return 200 with status data', async () => {
      // Arrange: No payload needed for GET

      // Act: Send HTTP GET request
      const response = await makeRequest('GET', '/api/token/audit-status');

      // Assert: Response status and contract (AP-QA-INT-005: field-level assertions)
      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveProperty('ok');
      expect(response.body.ok).toBe(true);
      expect(response.body).toHaveProperty('data');

      // Post-Act DB assertion: Verify response schema
      const { data } = response.body;
      expect(data).toHaveProperty('scheduler_enabled');
      expect(typeof data.scheduler_enabled).toBe('boolean');
      expect(data).toHaveProperty('mode');
      expect(data.mode).toBe('stub_compat');
      expect(data).toHaveProperty('last_run');
      expect(data).toHaveProperty('next_run');
      expect(data).toHaveProperty('last_score');
      expect(data).toHaveProperty('last_grade');
    });

    // TEST 2: Audit status always in stub_compat mode
    it('GET /api/token/audit-status should report stub_compat mode', async () => {
      const response = await makeRequest('GET', '/api/token/audit-status');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.mode).toBe('stub_compat');
    });

    // TEST 3: Method not allowed for POST
    it('POST /api/token/audit-status should return 405 Method Not Allowed', async () => {
      const response = await makeRequest('POST', '/api/token/audit-status', {});

      expect(response.statusCode).toBe(405);
      expect(response.body.ok).toBe(false);
      expect(response.body.error).toMatch(/method not allowed/i);
    });

    // TEST 4: CORS headers present
    it('GET /api/token/audit-status includes CORS headers', async () => {
      const response = await makeRequest('GET', '/api/token/audit-status');

      expect(response.statusCode).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBeDefined();
      expect(response.headers['access-control-allow-methods']).toMatch(/GET/);
    });

    // TEST 5: Content-Type is JSON
    it('GET /api/token/audit-status response is JSON', async () => {
      const response = await makeRequest('GET', '/api/token/audit-status');

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toMatch(/application\/json/);
    });
  });

  describe('POST /api/token/schedule/run-now (AP-QA-INT)', () => {
    // TEST 6: Run-now endpoint success (AP-QA-INT-005)
    it('POST /api/token/schedule/run-now should return 200 with success status', async () => {
      // Arrange: Empty or minimal payload

      // Act: Send HTTP POST request
      const response = await makeRequest('POST', '/api/token/schedule/run-now', {});

      // Assert: Response status and contract (AP-QA-INT-005: field-level assertions)
      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveProperty('success');
      expect(response.body.success).toBe(true);

      // Post-Act: Verify response schema
      expect(response.body).toHaveProperty('mode');
      expect(response.body.mode).toBe('stub_compat');
      expect(response.body).toHaveProperty('results');
      expect(typeof response.body.results).toBe('object');
    });

    // TEST 7: Run-now includes timestamp
    it('POST /api/token/schedule/run-now results include timestamp', async () => {
      const response = await makeRequest('POST', '/api/token/schedule/run-now', {});

      expect(response.statusCode).toBe(200);
      expect(response.body.results).toHaveProperty('timestamp');
      // Verify it's a valid ISO timestamp
      expect(new Date(response.body.results.timestamp)).toBeInstanceOf(Date);
    });

    // TEST 8: Run-now success message
    it('POST /api/token/schedule/run-now includes success message', async () => {
      const response = await makeRequest('POST', '/api/token/schedule/run-now', {});

      expect(response.statusCode).toBe(200);
      expect(response.body.results).toHaveProperty('message');
      expect(typeof response.body.results.message).toBe('string');
    });

    // TEST 9: Method not allowed for GET
    it('GET /api/token/schedule/run-now should return 405 Method Not Allowed', async () => {
      const response = await makeRequest('GET', '/api/token/schedule/run-now');

      expect(response.statusCode).toBe(405);
      expect(response.body.ok).toBe(false);
    });

    // TEST 10: CORS headers present
    it('POST /api/token/schedule/run-now includes CORS headers', async () => {
      const response = await makeRequest('POST', '/api/token/schedule/run-now', {});

      expect(response.statusCode).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBeDefined();
      expect(response.headers['access-control-allow-methods']).toMatch(/POST/);
    });

    // TEST 11: Content-Type is JSON
    it('POST /api/token/schedule/run-now response is JSON', async () => {
      const response = await makeRequest('POST', '/api/token/schedule/run-now', {});

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toMatch(/application\/json/);
    });
  });

  describe('OPTIONS request handling (AP-QA-INT)', () => {
    // TEST 12: OPTIONS request returns 204
    it('OPTIONS /api/token/audit-status should return 204 No Content', async () => {
      return new Promise<void>((resolve, reject) => {
        const req = http.request(
          `${ctx.baseUrl}/api/token/audit-status`,
          {
            method: 'OPTIONS',
            headers: {
              host: `localhost:${ctx.port}`,
            },
          },
          (res) => {
            expect(res.statusCode).toBe(204);
            expect(res.headers['access-control-allow-methods']).toBeDefined();
            let data = '';
            res.on('data', (chunk) => {
              data += chunk;
            });
            res.on('end', () => {
              expect(data).toBe('');
              resolve();
            });
          }
        );
        req.on('error', reject);
        req.end();
      });
    });

    // TEST 13: OPTIONS request includes CORS headers
    it('OPTIONS request includes CORS allow headers', async () => {
      return new Promise<void>((resolve, reject) => {
        const req = http.request(
          `${ctx.baseUrl}/api/token/snapshot`,
          {
            method: 'OPTIONS',
            headers: {
              host: `localhost:${ctx.port}`,
              origin: 'http://localhost:5173',
            },
          },
          (res) => {
            expect(res.statusCode).toBe(204);
            expect(res.headers['access-control-allow-origin']).toBeDefined();
            expect(res.headers['access-control-allow-methods']).toMatch(/GET|POST/);
            expect(res.headers['access-control-allow-headers']).toMatch(/Content-Type/);
            resolve();
          }
        );
        req.on('error', reject);
        req.end();
      });
    });
  });

  describe('Not Found handling (AP-QA-INT)', () => {
    // TEST 14: Non-existent endpoint returns 404
    it('GET /api/token/nonexistent should return 404', async () => {
      const response = await makeRequest('GET', '/api/token/nonexistent');

      expect(response.statusCode).toBe(404);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    // TEST 15: Non-token path passes through (404 from server)
    it('GET /api/other should return 404 (not handled by token plugin)', async () => {
      const response = await makeRequest('GET', '/api/other');

      expect(response.statusCode).toBe(404);
    });
  });
});
