/**
 * Integration Tests: Pipeline API Routes
 *
 * Infra: SIMULATED (service layer mocked -- only HTTP routing under test)
 * Isolation: fresh Express app + dynamic port per test (AP-QA-INT-002)
 *
 * Coverage:
 * - GET  /history -> 200 + history object with entries
 * - POST /run without agent -> 400 + PIPELINE_AGENT_REQUIRED error code
 * - POST /run with agent -> 200 + ok:true (fire-and-forget pipeline start)
 */

// @vitest-environment node
import { describe, it, beforeEach, afterEach, expect, vi } from 'vitest';
import express from 'express';
import { createServer } from 'http';

// Mock service module before importing router
vi.mock('../../server/capabilities/pipeline-api/service.js', () => ({
  getPipelineHistory: vi.fn(),
  runPipeline: vi.fn(),
}));

import { createPipelineRouter } from '../../server/capabilities/pipeline-api/router.js';
import { getPipelineHistory, runPipeline } from '../../server/capabilities/pipeline-api/service.js';

// ----------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------

function createApp() {
  const app = express();
  app.use(express.json());

  const mockRuntime = { projectRoot: '/test-workspace' };
  const mockEventsGateway = { broadcastSSE: vi.fn(), streamToTerminalAndParseIter: vi.fn() };
  const mockTerminalGateway = { broadcastTerminal: vi.fn() };

  app.use('/api/pipeline', createPipelineRouter(mockRuntime, mockEventsGateway, mockTerminalGateway));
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
// Tests: GET /api/pipeline/history
// ----------------------------------------------------------------

describe('Pipeline API -- GET /api/pipeline/history', () => {
  let server;

  beforeEach(async () => {
    vi.clearAllMocks();
    server = await startServer(createApp());
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('should return 200 with history object containing entries array', async () => {
    // Arrange
    getPipelineHistory.mockReturnValue({
      entries: [
        {
          timestamp: '2026-03-12T10:00:00Z',
          agent: 'mais_qa_one',
          loop: 1,
          baselineScore: 70,
          finalScore: 80,
          delta: 10,
          status: 'IMPROVED',
        },
      ],
    });

    // Act
    const { status, body } = await request(server, '/api/pipeline/history');

    // Assert
    expect(status).toBe(200);
    expect(Array.isArray(body.entries)).toBe(true);
    expect(body.entries).toHaveLength(1);
    expect(body.entries[0].agent).toBe('mais_qa_one');
    expect(body.entries[0].status).toBe('IMPROVED');
  });

  it('should return 200 with empty entries when no pipeline runs exist', async () => {
    // Arrange
    getPipelineHistory.mockReturnValue({ entries: [] });

    // Act
    const { status, body } = await request(server, '/api/pipeline/history');

    // Assert
    expect(status).toBe(200);
    expect(body.entries).toHaveLength(0);
  });

  it('should call getPipelineHistory exactly once per request', async () => {
    // Arrange
    getPipelineHistory.mockReturnValue({ entries: [] });

    // Act
    await request(server, '/api/pipeline/history');

    // Assert
    expect(getPipelineHistory).toHaveBeenCalledTimes(1);
  });

  it('should return delta and score fields on history entries', async () => {
    // Arrange
    getPipelineHistory.mockReturnValue({
      entries: [
        {
          timestamp: '2026-03-12T10:00:00Z',
          agent: 'mais_back_master',
          baselineScore: 65,
          finalScore: 72,
          delta: 7,
          status: 'IMPROVED',
        },
      ],
    });

    // Act
    const { status, body } = await request(server, '/api/pipeline/history');

    // Assert
    expect(status).toBe(200);
    expect(body.entries[0].delta).toBe(7);
    expect(body.entries[0].baselineScore).toBe(65);
    expect(body.entries[0].finalScore).toBe(72);
  });
});

// ----------------------------------------------------------------
// Tests: POST /api/pipeline/run
// ----------------------------------------------------------------

describe('Pipeline API -- POST /api/pipeline/run', () => {
  let server;

  beforeEach(async () => {
    vi.clearAllMocks();
    server = await startServer(createApp());
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('should return 400 with PIPELINE_AGENT_REQUIRED when agent is missing', async () => {
    // Arrange: no agent in body

    // Act
    const { status, body } = await request(server, '/api/pipeline/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    // Assert
    expect(status).toBe(400);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe('PIPELINE_AGENT_REQUIRED');
    expect(body.error.message).toMatch(/agent required/i);
  });

  it('should return 400 with error when body is completely absent', async () => {
    // Act: POST with no Content-Type (body-parser will produce {})
    const { status, body } = await request(server, '/api/pipeline/run', {
      method: 'POST',
    });

    // Assert
    expect(status).toBe(400);
    expect(body.error.code).toBe('PIPELINE_AGENT_REQUIRED');
  });

  it('should return 200 with ok:true when a valid agent is provided', async () => {
    // Arrange: runPipeline is async, mock returns resolved promise
    runPipeline.mockResolvedValue(undefined);

    // Act
    const { status, body } = await request(server, '/api/pipeline/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent: 'mais_qa_one' }),
    });

    // Assert
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.message).toContain('mais_qa_one');
  });

  it('should call runPipeline with the provided agent name', async () => {
    // Arrange
    runPipeline.mockResolvedValue(undefined);

    // Act
    await request(server, '/api/pipeline/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent: 'mais_back_master' }),
    });

    // Assert: pipeline was triggered with the correct agent
    expect(runPipeline).toHaveBeenCalledWith(
      expect.any(Object),    // runtime
      expect.any(Object),    // eventsGateway
      expect.any(Object),    // terminalGateway
      'mais_back_master'     // agent
    );
  });

  it('should not call runPipeline when agent validation fails', async () => {
    // Act
    await request(server, '/api/pipeline/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    // Assert: pipeline must NOT have been triggered
    expect(runPipeline).not.toHaveBeenCalled();
  });
});
