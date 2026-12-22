// @vitest-environment node
// Infra: SIMULATED (node:http server + handler mocks via direct spy)
// AP-QA-INT-001: Isolation via beforeEach mock clear
// AP-QA-INT-002: Dynamic port allocation (server.listen(0))
// AP-QA-INT-005: POST-Act assertions on response fields + mock state

import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import * as http from 'node:http';
import * as Module from 'node:module';

type JsonRecord = Record<string, unknown>;

type MiddlewareHandler = (
  req: http.IncomingMessage,
  res: http.ServerResponse,
  next: () => void
) => void | Promise<void>;

interface JsonBody {
  [key: string]: unknown;
}

interface RequestResult {
  statusCode: number;
  body: JsonBody;
  headers: http.IncomingHttpHeaders;
}

// Create module-level mock state for isolation
let mockSnapshots: Array<{ id: number; data: JsonRecord }> = [];
let nextSnapshotId = 1;

// Mock shared.ts before importing the plugin
vi.mock('../token-capabilities/shared', async () => {
  const actual = await vi.importActual<typeof import('../token-capabilities/shared.ts')>('../token-capabilities/shared');

  return {
    ...actual,
    tokenRequire: (modulePath: string) => {
      if (modulePath.includes('trends-store')) {
        // Return mock module instead of trying to load real one
        return {
          saveSnapshot: async (category: JsonRecord) => {
            const id = nextSnapshotId++;
            mockSnapshots.push({ id, data: category });
            return id;
          },
        };
      }
      // For other modules, use real require
      return Module.createRequire(import.meta.url)(modulePath);
    },
    tokenRequireResolve: (modulePath: string) => {
      if (modulePath.includes('trends-store')) {
        // Return something that won't be used since we mocked tokenRequire
        return '/mock/trends-store';
      }
      return Module.createRequire(import.meta.url).resolve(modulePath);
    },
  };
});

import { viteTokenRoutesPlugin } from '../token-routes.ts';

interface TestContext {
  server: http.Server | null;
  port: number;
  baseUrl: string;
}

describe('Token Routes - Snapshot Endpoint Integration (AP-QA-INT)', () => {
  const ctx: TestContext = {
    server: null,
    port: 0,
    baseUrl: '',
  };

  function getServer(): http.Server {
    if (!ctx.server) {
      throw new Error('Expected token snapshot test server to be initialized');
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
    // AP-QA-INT-001: Reset mock state for test isolation
    mockSnapshots = [];
    nextSnapshotId = 1;
    vi.clearAllMocks();
  });

  afterEach(async () => {
    // Teardown checks (AP-QA-INT-001 verification)
    // Clear mock state after test completes (isolation check)
    mockSnapshots = [];
    nextSnapshotId = 1;
    vi.resetAllMocks(); // Check 2/5: mocks cleared
    // Checks 3-5 verified by server.close() in afterAll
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

  // TEST 1: Happy path - valid snapshot creation (AP-QA-INT-005)
  it('POST /api/token/snapshot with valid category should return 201 and snapshot ID', async () => {
    // Arrange: Valid single category payload
    const payload = {
      categories: [
        {
          category: 'code_review',
          tokens: 1500,
          files_count: 42,
        },
      ],
    };

    // Act: Send HTTP POST request
    const response = await makeRequest('POST', '/api/token/snapshot', payload);

    // Assert: Response status (AP-QA-INT-005: field-level assertions)
    expect(response.statusCode).toBe(201);
    expect(response.body).toHaveProperty('success');
    expect(response.body.success).toBe(true);
    expect(response.body).toHaveProperty('id');
    expect(typeof response.body.id).toBe('number');
    expect(response.body.id).toBeGreaterThan(0);

    // Post-Act DB assertion: Verify snapshot persisted
    expect(mockSnapshots).toHaveLength(1);
    expect(mockSnapshots[0]).toEqual({
      id: 1,
      data: expect.objectContaining({
        category: 'code_review',
        tokens: 1500,
        files_count: 42,
      }),
    });
  });

  // TEST 2: Invalid input - empty categories array (AP-QA-INT-005)
  it('POST /api/token/snapshot with empty categories should return 400', async () => {
    // Arrange: Empty categories violates min(1) constraint
    const payload = {
      categories: [],
    };

    // Act: Send request
    const response = await makeRequest('POST', '/api/token/snapshot', payload);

    // Assert: 400 validation error
    expect(response.statusCode).toBe(400);
    expect(response.body).toHaveProperty('ok');
    expect(response.body.ok).toBe(false);
    expect(response.body).toHaveProperty('error');
    expect(typeof response.body.error).toBe('string');
    expect(response.body.error).toMatch(/at least one category/i);

    // Post-Act: Verify NO snapshot was saved (validation failed early)
    expect(mockSnapshots).toHaveLength(0);
  });

  // TEST 3: Invalid input - missing required field (category) (AP-QA-INT-005)
  it('POST /api/token/snapshot with missing category field should return 400', async () => {
    // Arrange: Missing 'category' field (required by schema)
    const payload = {
      categories: [
        {
          tokens: 1500,
          files_count: 42,
          // category is MISSING
        },
      ],
    };

    // Act: Send request
    const response = await makeRequest('POST', '/api/token/snapshot', payload);

    // Assert: 400 validation error
    expect(response.statusCode).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(response.body.error).toBeDefined();
    expect(typeof response.body.error).toBe('string');

    // Post-Act: Verify no snapshot saved
    expect(mockSnapshots).toHaveLength(0);
  });

  // TEST 4: Contract coverage - negative tokens validation
  it('POST /api/token/snapshot with negative tokens should return 400', async () => {
    const payload = {
      categories: [
        {
          category: 'code',
          tokens: -100, // Invalid: nonnegative required
          files_count: 5,
        },
      ],
    };

    const response = await makeRequest('POST', '/api/token/snapshot', payload);

    expect(response.statusCode).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(mockSnapshots).toHaveLength(0);
  });

  // TEST 5: Contract coverage - multiple categories
  it('POST /api/token/snapshot with multiple categories should save each separately', async () => {
    const payload = {
      categories: [
        {
          category: 'code_review',
          tokens: 500,
          files_count: 20,
        },
        {
          category: 'documentation',
          tokens: 300,
          files_count: 15,
        },
        {
          category: 'testing',
          tokens: 200,
          files_count: 10,
        },
      ],
    };

    const response = await makeRequest('POST', '/api/token/snapshot', payload);

    // Assert: 201 with ID of first snapshot
    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.id).toBe(1); // First category ID

    // Post-Act: Verify all 3 snapshots persisted in order
    expect(mockSnapshots).toHaveLength(3);
    expect(mockSnapshots[0].data.category).toBe('code_review');
    expect(mockSnapshots[1].data.category).toBe('documentation');
    expect(mockSnapshots[2].data.category).toBe('testing');
  });

  // TEST 6: CORS headers present in response
  it('POST /api/token/snapshot respects CORS headers', async () => {
    const payload = {
      categories: [{ category: 'test', tokens: 100, files_count: 1 }],
    };

    const response = await makeRequest('POST', '/api/token/snapshot', payload, {
      origin: 'http://127.0.0.1:5173',
    });

    expect(response.statusCode).toBe(201);
    // CORS header should be set
    expect(response.headers['access-control-allow-origin']).toBeDefined();
    expect(response.headers['access-control-allow-methods']).toMatch(/POST/);
  });

  // TEST 7: Malformed JSON request returns 500
  it('POST /api/token/snapshot with malformed JSON should return 500', async () => {
    return new Promise<void>((resolve, reject) => {
      const req = http.request(
        `${ctx.baseUrl}/api/token/snapshot`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            host: `localhost:${ctx.port}`,
          },
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => {
            try {
              const body = JSON.parse(data);
              expect(res.statusCode).toBe(500);
              expect(body.ok).toBe(false);
              expect(body.error).toBeDefined();
              // No snapshots should be saved
              expect(mockSnapshots).toHaveLength(0);
              resolve();
            } catch (e) {
              reject(e);
            }
          });
        }
      );

      req.on('error', reject);
      req.write('{ invalid json }'); // Malformed JSON
      req.end();
    });
  });

  // TEST 8: Response Content-Type header
  it('POST /api/token/snapshot response includes JSON Content-Type', async () => {
    const payload = {
      categories: [{ category: 'test', tokens: 50, files_count: 1 }],
    };

    const response = await makeRequest('POST', '/api/token/snapshot', payload);

    expect(response.statusCode).toBe(201);
    expect(response.headers['content-type']).toMatch(/application\/json/);
  });

  // TEST 9: Zero values are valid (nonnegative allows 0)
  it('POST /api/token/snapshot with zero tokens and files_count should be valid', async () => {
    const payload = {
      categories: [
        {
          category: 'empty_category',
          tokens: 0,
          files_count: 0,
        },
      ],
    };

    const response = await makeRequest('POST', '/api/token/snapshot', payload);

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(mockSnapshots).toHaveLength(1);
    expect(mockSnapshots[0].data.tokens).toBe(0);
    expect(mockSnapshots[0].data.files_count).toBe(0);
  });

  // TEST 10: Negative files_count validation
  it('POST /api/token/snapshot with negative files_count should return 400', async () => {
    const payload = {
      categories: [
        {
          category: 'test',
          tokens: 100,
          files_count: -5, // Invalid
        },
      ],
    };

    const response = await makeRequest('POST', '/api/token/snapshot', payload);

    expect(response.statusCode).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(mockSnapshots).toHaveLength(0);
  });

  // TEST 11: Type validation - tokens as string should fail
  it('POST /api/token/snapshot with tokens as string should return 400', async () => {
    const payload = {
      categories: [
        {
          category: 'test',
          tokens: '100', // Should be number
          files_count: 1,
        },
      ],
    } as { categories: Array<Record<string, unknown>> };

    const response = await makeRequest('POST', '/api/token/snapshot', payload);

    expect(response.statusCode).toBe(400);
    expect(response.body.ok).toBe(false);
    expect(mockSnapshots).toHaveLength(0);
  });
});
