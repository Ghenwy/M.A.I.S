// @vitest-environment node
/**
 * Health router: the liveness payload of /api/v2/health and of the deprecated
 * /api/health mount, wired the same way server.js wires them.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import { createServer } from 'node:http';
import { createHealthRouter } from '../../server/capabilities/health-api/router.js';
import { deprecationMiddleware } from '../../server/middleware/deprecation.js';

let server;
let baseUrl;

beforeAll(async () => {
  const app = express();
  app.use('/api/v2', createHealthRouter({ version: 'v2' }));
  app.use('/api', deprecationMiddleware, createHealthRouter());
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe('health router', () => {
  it('should report status, version and an ISO timestamp on /api/v2/health', async () => {
    const response = await fetch(`${baseUrl}/api/v2/health`);
    const body = await response.json();
    const parsedTimestamp = new Date(body.timestamp);

    expect(response.status).toBe(200);
    expect(body.status).toBe('ok');
    expect(body.version).toBe('v2');
    expect(parsedTimestamp.toISOString()).toBe(body.timestamp);
    expect(response.headers.get('deprecation')).toBeNull();
  });

  it('should keep the v1 payload without a version field on /api/health', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();
    const bodyKeys = Object.keys(body).sort();

    expect(response.status).toBe(200);
    expect(bodyKeys).toEqual(['status', 'timestamp']);
    expect(body.status).toBe('ok');
  });

  it('should mark the v1 mount as deprecated with a sunset date', async () => {
    const response = await fetch(`${baseUrl}/api/health`);

    expect(response.headers.get('deprecation')).toBe('true');
    expect(response.headers.get('sunset')).toBeTruthy();
  });

  it('should answer 404 for the removed sample users routes', async () => {
    const v2Response = await fetch(`${baseUrl}/api/v2/users`);
    const v1Response = await fetch(`${baseUrl}/api/users`);

    expect(v2Response.status).toBe(404);
    expect(v1Response.status).toBe(404);
  });
});
