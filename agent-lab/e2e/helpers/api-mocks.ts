import type { Page } from '@playwright/test';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = resolve(__dirname, '..', 'fixtures');

function loadFixture(name: string): unknown {
  return JSON.parse(readFileSync(resolve(FIXTURES, name), 'utf8'));
}

/**
 * Mock all standard API endpoints with fixture data.
 * Call in beforeEach for most test files.
 */
export async function mockAllApis(page: Page): Promise<void> {
  const benchmark = loadFixture('benchmark-34-agents.json');
  const history = loadFixture('rsi-history-8-entries.json');
  const trends = loadFixture('trends-response.json');

  await page.route('/api/v2/eval/benchmark', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(benchmark) })
  );

  await page.route('/api/v2/eval/baseline', (route) =>
    route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Baseline not found' }) })
  );

  await page.route('/api/v2/rsi/history', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(history) })
  );

  await page.route('/api/v2/rsi/history/trends', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(trends) })
  );

  // DiagnosePanel fetches this at boot. The real endpoint answers 404 until a
  // diagnosis report exists on disk, which made console-error assertions depend
  // on local state. An empty diagnosis keeps the boot hermetic.
  await page.route('/api/v2/rsi/diagnosis', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ agents: [] }) })
  );

  // SSE: return connected event immediately, then hold open
  await page.route('/api/v2/events', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      headers: { 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' },
      body: `data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`
    })
  );
}

/**
 * Mock benchmark endpoint with regression data.
 */
export async function mockBenchmarkWithRegression(page: Page): Promise<void> {
  const benchmark = loadFixture('benchmark-with-regression.json');
  await page.route('/api/v2/eval/benchmark', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(benchmark) })
  );
}

/**
 * Mock RSI history with empty entries.
 */
export async function mockEmptyRsiHistory(page: Page): Promise<void> {
  const empty = loadFixture('rsi-history-empty.json');
  await page.route('/api/v2/rsi/history', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(empty) })
  );
}

/**
 * Mock SSE endpoint to emit a sequence of events with controlled timing.
 * The body contains all events concatenated so the mock resolves immediately.
 */
export async function mockSseWithEvents(page: Page, events: Array<{ type: string; data: unknown }>): Promise<void> {
  const body = events
    .map(e => `data: ${JSON.stringify({ ...e, timestamp: new Date().toISOString() })}\n\n`)
    .join('');

  await page.route('/api/v2/events', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      headers: { 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' },
      body: `data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n` + body
    })
  );
}

/**
 * Mock POST /api/v2/eval/run to return success immediately without spawning a process.
 */
export async function mockEvalRun(page: Page, ok = true): Promise<void> {
  await page.route('/api/v2/eval/run', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok, data: { message: 'eval complete' } })
    })
  );
}

/**
 * Mock POST /api/v2/rsi/run to return success immediately.
 */
export async function mockRsiRun(page: Page, ok = true): Promise<void> {
  await page.route('/api/v2/rsi/run', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok, data: { message: 'rsi cycle complete' } })
    })
  );
}

/**
 * Mock POST /api/v2/eval/run to simulate a network failure.
 */
export async function mockEvalRunFailure(page: Page): Promise<void> {
  await page.route('/api/v2/eval/run', (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'Internal error' }) })
  );
}
