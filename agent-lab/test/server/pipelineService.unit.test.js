/**
 * Unit tests: pipeline service decisions around harness failures.
 *
 * Infra: SIMULATED (child_process.spawn and the history repository are mocked).
 * The benchmark is a fake child that prints one queued report per run.
 */

// @vitest-environment node
import { EventEmitter } from 'events';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const spawnMock = vi.hoisted(() => vi.fn());

vi.mock('child_process', () => ({ spawn: spawnMock, spawnSync: vi.fn() }));
vi.mock('../../server/capabilities/history-repository/service.js', () => ({
  appendHistory: vi.fn(),
  loadPipelineHistory: vi.fn(),
  persistPipelineRun: vi.fn(),
}));

import { runPipeline } from '../../server/capabilities/pipeline-api/service.js';
import { appendHistory, persistPipelineRun } from '../../server/capabilities/history-repository/service.js';

const AGENT = 'mais_back_worker_one';
const AGENT_FILE = `/workspace/.claude/agents/${AGENT}.md`;
const ORIGINAL_AGENT = '# original agent body';
const HARNESS_ERROR = 'HARNESS_UNAVAILABLE: claude exited with status 1: Authentication error';

function realRow(taskScore, missed) {
  return {
    agent: AGENT,
    tier: 'emerald',
    mode: 'REAL',
    task_score: taskScore,
    doc_score: 78,
    task_evidence: { patterns_missed: missed, anti_found: [], evidence: 'code', elapsed_ms: 10 },
  };
}

function notRunRow() {
  return {
    agent: AGENT,
    tier: 'emerald',
    mode: 'DOC_ONLY',
    task_score: null,
    doc_score: 78,
    harness_error: HARNESS_ERROR,
    task_evidence: { patterns_missed: [], anti_found: [], evidence: `[NOT RUN] ${HARNESS_ERROR}`, elapsed_ms: 10 },
  };
}

function fakeChild(stdoutText) {
  const child = new EventEmitter();
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  setImmediate(() => {
    if (stdoutText) child.stdout.emit('data', Buffer.from(stdoutText));
    child.emit('close', 0);
  });
  return child;
}

const PATCH_OK = `${JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: 'patched', total_cost_usd: 0.01, num_turns: 3 })}\n`;
const PATCH_NOT_SIGNED_IN = `${JSON.stringify({ type: 'result', subtype: 'success', is_error: true, terminal_reason: 'api_error', result: 'Authentication error', total_cost_usd: 0, num_turns: 1 })}\n`;

/** Queue one benchmark report per benchmark run; any other spawn is the claude patcher. */
function queueBenchmarkRows(rows, patchStdout = PATCH_OK) {
  const pending = [...rows];
  spawnMock.mockImplementation((command) => {
    if (command !== 'node') return fakeChild(patchStdout);
    const row = pending.shift();
    const report = JSON.stringify({ agents: [row] });
    return fakeChild(report);
  });
}

function createHarness() {
  const runtime = {
    appRoot: '/workspace/agent-lab',
    projectRoot: '/workspace',
    promptsDir: '/workspace/agent-lab/prompts',
    claudeBin: '/fake/claude',
    cleanEnv: {},
    existsSync: vi.fn().mockReturnValue(true),
    readTextFile: vi.fn((filePath) => (filePath === AGENT_FILE ? ORIGINAL_AGENT : 'Prompt for {target_agent}')),
    writeTextFile: vi.fn(),
  };
  const eventsGateway = { broadcastSSE: vi.fn(), streamToTerminalAndParseIter: vi.fn() };
  const terminalGateway = { broadcastTerminal: vi.fn() };
  return { runtime, eventsGateway, terminalGateway };
}

function claudeSpawnCount() {
  return spawnMock.mock.calls.filter(([command]) => command === '/fake/claude').length;
}

function doneEvent(eventsGateway) {
  const events = eventsGateway.broadcastSSE.mock.calls.map(([event]) => event);
  return events.find((event) => event.type === 'pipeline:done');
}

describe('runPipeline with harness failures', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should abort without patching when the first benchmark did not really run', async () => {
    const { runtime, eventsGateway, terminalGateway } = createHarness();
    queueBenchmarkRows([notRunRow()]);

    await runPipeline(runtime, eventsGateway, terminalGateway, AGENT);

    expect(claudeSpawnCount()).toBe(0);
    expect(runtime.writeTextFile).not.toHaveBeenCalled();
    expect(appendHistory).not.toHaveBeenCalled();
    expect(persistPipelineRun).not.toHaveBeenCalled();
    const done = doneEvent(eventsGateway);
    expect(done.data.status).toBe('NO_IMPROVEMENT');
    expect(done.data.reason).toBe(HARNESS_ERROR);
    expect(done.data.loops).toBe(1);
  });

  it('should revert the patch and stop when the re-eval could not run', async () => {
    const { runtime, eventsGateway, terminalGateway } = createHarness();
    queueBenchmarkRows([realRow(58, ['timeout']), notRunRow()]);

    await runPipeline(runtime, eventsGateway, terminalGateway, AGENT);

    expect(claudeSpawnCount()).toBe(1);
    expect(runtime.writeTextFile).toHaveBeenCalledTimes(1);
    expect(runtime.writeTextFile).toHaveBeenCalledWith(AGENT_FILE, ORIGINAL_AGENT);
    expect(appendHistory).toHaveBeenCalledTimes(1);
    expect(persistPipelineRun).not.toHaveBeenCalled();
    const done = doneEvent(eventsGateway);
    expect(done.data.reason).toBe(`re-eval unavailable: ${HARNESS_ERROR}`);
  });

  it('should keep the patch and report IMPROVED when the real re-eval scores higher', async () => {
    const { runtime, eventsGateway, terminalGateway } = createHarness();
    queueBenchmarkRows([realRow(58, ['timeout']), realRow(100, [])]);

    await runPipeline(runtime, eventsGateway, terminalGateway, AGENT);

    expect(claudeSpawnCount()).toBe(1);
    expect(runtime.writeTextFile).not.toHaveBeenCalled();
    expect(persistPipelineRun).toHaveBeenCalledTimes(1);
    const persisted = persistPipelineRun.mock.calls[0][0];
    expect(persisted.status).toBe('IMPROVED');
    expect(persisted.delta).toBe(42);
    const done = doneEvent(eventsGateway);
    expect(done.data.status).toBe('IMPROVED');
    expect(done.data.reason).toBeUndefined();
  });

  it('should revert on every loop when the real re-eval scores lower', async () => {
    const { runtime, eventsGateway, terminalGateway } = createHarness();
    const rows = [realRow(58, ['timeout']), realRow(30, ['timeout']), realRow(58, ['timeout']), realRow(30, ['timeout']), realRow(58, ['timeout']), realRow(30, ['timeout'])];
    queueBenchmarkRows(rows);

    await runPipeline(runtime, eventsGateway, terminalGateway, AGENT);

    expect(claudeSpawnCount()).toBe(3);
    expect(runtime.writeTextFile).toHaveBeenCalledTimes(3);
    expect(runtime.writeTextFile).toHaveBeenLastCalledWith(AGENT_FILE, ORIGINAL_AGENT);
    const persisted = persistPipelineRun.mock.calls[0][0];
    expect(persisted.status).toBe('NO_IMPROVEMENT');
    expect(persisted.delta).toBe(-28);
  });

  it('should revert and stop when the patch step itself reports an error', async () => {
    const { runtime, eventsGateway, terminalGateway } = createHarness();
    queueBenchmarkRows([realRow(58, ['timeout']), realRow(100, [])], PATCH_NOT_SIGNED_IN);

    await runPipeline(runtime, eventsGateway, terminalGateway, AGENT);

    expect(claudeSpawnCount()).toBe(1);
    expect(runtime.writeTextFile).toHaveBeenCalledWith(AGENT_FILE, ORIGINAL_AGENT);
    expect(persistPipelineRun).not.toHaveBeenCalled();
    const done = doneEvent(eventsGateway);
    expect(done.data.status).toBe('NO_IMPROVEMENT');
    expect(done.data.reason).toBe('patch step did not complete: claude reported an error (api_error): Authentication error');
    const benchmarkRuns = spawnMock.mock.calls.filter(([command]) => command === 'node').length;
    expect(benchmarkRuns).toBe(1);
  });

  it('should revert and stop when the patch step ends without a result', async () => {
    const { runtime, eventsGateway, terminalGateway } = createHarness();
    queueBenchmarkRows([realRow(58, ['timeout'])], '');

    await runPipeline(runtime, eventsGateway, terminalGateway, AGENT);

    const done = doneEvent(eventsGateway);
    expect(done.data.reason).toBe('patch step did not complete: claude exited with status 0 without a result');
    expect(runtime.writeTextFile).toHaveBeenCalledWith(AGENT_FILE, ORIGINAL_AGENT);
  });
});
