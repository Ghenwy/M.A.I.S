/**
 * Integration Tests: RSI API Routes
 *
 * Infra: SIMULATED (service layer mocked -- only HTTP routing under test)
 * Isolation: fresh Express app + dynamic port per test (AP-QA-INT-002)
 *
 * Coverage:
 * - GET /history/trends  -> 200 + sessions count
 * - GET /history         -> 200 + entries array
 * - GET /diagnosis       -> 404 when no data
 * - GET /diagnosis       -> 200 with body.agents when data exists
 * - POST /patch/review   -> 200 + approved:false
 * - POST /run            -> 200 + ok:true + started:true
 */

// @vitest-environment node
import { describe, it, beforeEach, afterEach, expect, vi } from 'vitest';
import express from 'express';
import { createServer } from 'http';

// Mock the service module so we test the router contract, not the service logic
vi.mock('../../server/capabilities/rsi-api/service.js', () => ({
  getHistoryTrends: vi.fn(),
  getRsiHistory: vi.fn(),
  getRsiDiagnosis: vi.fn(),
  reviewPatch: vi.fn(),
  startRsiRun: vi.fn(),
}));

import { createRsiRouter } from '../../server/capabilities/rsi-api/router.js';
import {
  getHistoryTrends,
  getRsiHistory,
  getRsiDiagnosis,
  reviewPatch,
  startRsiRun,
} from '../../server/capabilities/rsi-api/service.js';

// ----------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------

function createApp() {
  const app = express();
  app.use(express.json());

  const mockRuntime = { projectRoot: '/test-workspace' };
  const mockEventsGateway = { broadcastSSE: vi.fn(), streamToTerminalAndParseIter: vi.fn() };
  const mockTerminalGateway = { broadcastTerminal: vi.fn() };

  app.use('/api/rsi', createRsiRouter(mockRuntime, mockEventsGateway, mockTerminalGateway));
  return app;
}

async function startServer(app) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}

async function request(server, path, options = {}) {
  const { port } = server.address();
  // HF-SEC-2b-01b: las rutas privilegiadas exigen el Origin exacto del propio
  // servidor (lo que envía el navegador desde la UI servida en ese puerto).
  const headers = { Origin: `http://127.0.0.1:${port}`, ...(options.headers || {}) };
  const res = await fetch(`http://127.0.0.1:${port}${path}`, { ...options, headers });
  const body = await res.json();
  return { status: res.status, body };
}

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe('RSI API -- GET /api/rsi/history/trends', () => {
  let server;

  beforeEach(async () => {
    vi.clearAllMocks();
    server = await startServer(createApp());
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('should return 200 with sessions count from getHistoryTrends', async () => {
    // Arrange
    getHistoryTrends.mockReturnValue({
      sessions: 3,
      agents: { mais_qa_one: [] },
      improvements: {},
    });

    // Act
    const { status, body } = await request(server, '/api/rsi/history/trends');

    // Assert
    expect(status).toBe(200);
    expect(typeof body.sessions).toBe('number');
    expect(body.sessions).toBe(3);
  });

  it('should return agents and improvements keys in the response', async () => {
    // Arrange
    getHistoryTrends.mockReturnValue({
      sessions: 1,
      agents: {},
      improvements: {},
    });

    // Act
    const { status, body } = await request(server, '/api/rsi/history/trends');

    // Assert
    expect(status).toBe(200);
    expect('agents' in body).toBe(true);
    expect('improvements' in body).toBe(true);
  });

  it('should call getHistoryTrends exactly once per request', async () => {
    // Arrange
    getHistoryTrends.mockReturnValue({ sessions: 0, agents: {}, improvements: {} });

    // Act
    await request(server, '/api/rsi/history/trends');

    // Assert
    expect(getHistoryTrends).toHaveBeenCalledTimes(1);
  });
});

describe('RSI API -- GET /api/rsi/history', () => {
  let server;

  beforeEach(async () => {
    vi.clearAllMocks();
    server = await startServer(createApp());
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('should return 200 with entries array from getRsiHistory', async () => {
    // Arrange
    getRsiHistory.mockReturnValue({ entries: [{ ts: '2026-03-12', agent: 'mais_qa_one' }] });

    // Act
    const { status, body } = await request(server, '/api/rsi/history');

    // Assert
    expect(status).toBe(200);
    expect(Array.isArray(body.entries)).toBe(true);
    expect(body.entries).toHaveLength(1);
  });

  it('should return 200 with empty entries when history is empty', async () => {
    // Arrange
    getRsiHistory.mockReturnValue({ entries: [] });

    // Act
    const { status, body } = await request(server, '/api/rsi/history');

    // Assert
    expect(status).toBe(200);
    expect(body.entries).toHaveLength(0);
  });
});

describe('RSI API -- GET /api/rsi/diagnosis', () => {
  let server;

  beforeEach(async () => {
    vi.clearAllMocks();
    server = await startServer(createApp());
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('should return 404 when getRsiDiagnosis returns null', async () => {
    // Arrange
    getRsiDiagnosis.mockReturnValue(null);

    // Act
    const { status, body } = await request(server, '/api/rsi/diagnosis');

    // Assert
    expect(status).toBe(404);
    expect(typeof body.error).toBe('string');
    expect(body.error).toMatch(/not found/i);
  });

  it('should return 200 with agents array when diagnosis exists', async () => {
    // Arrange
    getRsiDiagnosis.mockReturnValue({
      agents: [{ agent: 'mais_qa_one', issues: [] }],
      timestamp: '2026-03-12T00:00:00Z',
    });

    // Act
    const { status, body } = await request(server, '/api/rsi/diagnosis');

    // Assert
    expect(status).toBe(200);
    expect(Array.isArray(body.agents)).toBe(true);
    expect(body.agents[0].agent).toBe('mais_qa_one');
  });

  it('should call getRsiDiagnosis exactly once per request', async () => {
    // Arrange
    getRsiDiagnosis.mockReturnValue(null);

    // Act
    await request(server, '/api/rsi/diagnosis');

    // Assert
    expect(getRsiDiagnosis).toHaveBeenCalledTimes(1);
  });
});

describe('RSI API -- POST /api/rsi/patch/review', () => {
  let server;

  beforeEach(async () => {
    vi.clearAllMocks();
    server = await startServer(createApp());
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('should return 200 with approved:false for a valid patch review request', async () => {
    // Arrange
    reviewPatch.mockReturnValue({
      approved: false,
      reason: 'Manual review required',
      agentName: 'mais_qa_one',
      proposedPatch: 'add P0 bullet',
      dryRun: true,
      timestamp: new Date().toISOString(),
    });

    // Act
    const { status, body } = await request(server, '/api/rsi/patch/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentName: 'mais_qa_one',
        proposedPatch: 'add P0 bullet',
        dryRun: true,
      }),
    });

    // Assert
    expect(status).toBe(200);
    expect(body.approved).toBe(false);
    expect(body.agentName).toBe('mais_qa_one');
  });

  it('should forward request body to reviewPatch service function', async () => {
    // Arrange
    const requestBody = { agentName: 'mais_back_master', proposedPatch: 'fix grammar', dryRun: false };
    reviewPatch.mockReturnValue({ approved: false, ...requestBody, timestamp: '2026-03-12T00:00:00Z' });

    // Act
    await request(server, '/api/rsi/patch/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    // Assert
    expect(reviewPatch).toHaveBeenCalledWith(expect.objectContaining({
      agentName: 'mais_back_master',
      proposedPatch: 'fix grammar',
    }));
  });
});

describe('RSI API -- POST /api/rsi/run', () => {
  let server;

  beforeEach(async () => {
    vi.clearAllMocks();
    server = await startServer(createApp());
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('should return 200 with ok:true and started:true for rsi mode', async () => {
    // Arrange
    startRsiRun.mockImplementation(() => {});

    // Act
    const { status, body } = await request(server, '/api/rsi/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'rsi', agent: 'mais_qa_one' }),
    });

    // Assert
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.started).toBe(true);
  });

  it('should return mode:diagnose when diagnose mode is requested', async () => {
    // Arrange
    startRsiRun.mockImplementation(() => {});

    // Act
    const { status, body } = await request(server, '/api/rsi/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'diagnose', agent: 'mais_qa_one' }),
    });

    // Assert
    expect(status).toBe(200);
    expect(body.data.mode).toBe('diagnose');
  });

  it('should return mode:rsi for non-diagnose modes', async () => {
    // Arrange
    startRsiRun.mockImplementation(() => {});

    // Act
    const { status, body } = await request(server, '/api/rsi/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'rsi' }),
    });

    // Assert
    expect(status).toBe(200);
    expect(body.data.mode).toBe('rsi');
  });
});
