// @vitest-environment node
import express from 'express';
import { createServer } from 'http';
import { afterEach, describe, expect, it } from 'vitest';
import { createPipelineRouter } from '../../server/capabilities/pipeline-api/router.js';

async function requestJson(server, path, options = {}) {
  const address = server.address();
  // HF-SEC-2b-01b: Origin exacto del propio servidor.
  const headers = { Origin: `http://127.0.0.1:${address.port}`, ...(options.headers || {}) };
  const res = await fetch(`http://127.0.0.1:${address.port}${path}`, { ...options, headers });
  return { status: res.status, body: await res.json() };
}

describe('pipeline router', () => {
  /** @type {import('http').Server | null} */
  let server = null;

  afterEach(async () => {
    await new Promise((resolve) => server?.close(resolve));
    server = null;
  });

  it('returns typed error when agent is missing', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/pipeline', createPipelineRouter(
      { projectRoot: process.cwd() },
      { broadcastSSE() {}, streamToTerminalAndParseIter() {} },
      { broadcastTerminal() {} }
    ));

    server = createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    const result = await requestJson(server, '/api/pipeline/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    expect(result.status).toBe(400);
    expect(result.body.error.code).toBe('PIPELINE_AGENT_REQUIRED');
  });
});
