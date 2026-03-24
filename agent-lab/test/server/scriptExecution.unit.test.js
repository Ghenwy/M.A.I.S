// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { spawnMock, spawnSyncMock } = vi.hoisted(() => ({
  spawnMock: vi.fn(),
  spawnSyncMock: vi.fn(),
}));

vi.mock('child_process', () => ({
  spawn: spawnMock,
  spawnSync: spawnSyncMock,
}));

vi.mock('../../server/capabilities/history-repository/service.js', () => ({
  loadTrendSessions: vi.fn(),
  loadRsiHistory: vi.fn(),
  loadRsiDiagnosis: vi.fn(),
  loadEvalBenchmark: vi.fn(),
  loadEvalBaseline: vi.fn(),
  loadEvalReport: vi.fn(),
  appendHistory: vi.fn(),
}));

import { runNodeScript } from '../../server/runtime.js';
import { startEvalRun } from '../../server/capabilities/eval-api/service.js';
import { startRsiRun } from '../../server/capabilities/rsi-api/service.js';

function makeRuntime(overrides = {}) {
  return {
    projectRoot: '/repo',
    hardeningDir: '/repo/.claude/core/scripts/hardening',
    promptsDir: '/repo/agent-lab/prompts',
    claudeBin: '/usr/local/bin/claude',
    cleanEnv: { PATH: '/usr/bin' },
    readTextFile: vi.fn().mockReturnValue('Prompt body'),
    runNodeScript,
    ...overrides,
  };
}

function makeGateways() {
  return {
    eventsGateway: {
      streamToTerminalAndParseIter: vi.fn(),
    },
    terminalGateway: {
      broadcastTerminal: vi.fn(),
    },
  };
}

describe('runNodeScript()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('executes node with explicit args and shell disabled', () => {
    spawnSyncMock.mockReturnValue({
      status: 0,
      stdout: '{"ok":true}',
      stderr: '',
      error: undefined,
    });

    const output = runNodeScript(
      { projectRoot: '/repo', cleanEnv: { PATH: '/usr/bin' } },
      '/repo/script.js',
      ['--output', 'json'],
      { timeout: 12_345 }
    );

    expect(output).toBe('{"ok":true}');
    expect(spawnSyncMock).toHaveBeenCalledWith(
      'node',
      ['/repo/script.js', '--output', 'json'],
      expect.objectContaining({
        cwd: '/repo',
        env: { PATH: '/usr/bin' },
        encoding: 'utf8',
        timeout: 12_345,
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })
    );
  });

  it('throws stderr details when the script exits non-zero', () => {
    spawnSyncMock.mockReturnValue({
      status: 1,
      stdout: '',
      stderr: 'diagnosis failed',
      error: undefined,
    });

    expect(() => runNodeScript({ projectRoot: '/repo', cleanEnv: {} }, '/repo/script.js')).toThrow(
      'diagnosis failed'
    );
  });
});

describe('static analysis execution adapters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    spawnMock.mockReturnValue({ pid: 42 });
  });

  it('startEvalRun uses the runtime node-script adapter with args[]', () => {
    const runtime = makeRuntime({
      runNodeScript: vi.fn().mockReturnValue('{"summary":"ok"}'),
    });
    const { eventsGateway, terminalGateway } = makeGateways();

    startEvalRun(runtime, eventsGateway, terminalGateway);

    expect(runtime.runNodeScript).toHaveBeenCalledWith(
      runtime,
      '/repo/.claude/core/scripts/hardening/agent-eval-autopilot.js',
      ['--output', 'json'],
      { timeout: 30_000 }
    );
    expect(spawnMock).toHaveBeenCalledWith(
      '/usr/local/bin/claude',
      expect.arrayContaining([
        '-p',
        expect.stringContaining('STATIC DATA:\n{"summary":"ok"}'),
      ]),
      expect.objectContaining({
        cwd: '/repo',
        env: { PATH: '/usr/bin' },
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    );
    expect(eventsGateway.streamToTerminalAndParseIter).toHaveBeenCalledWith({ pid: 42 }, true);
  });

  it('startRsiRun diagnose mode uses the runtime node-script adapter with args[]', () => {
    const runtime = makeRuntime({
      runNodeScript: vi.fn().mockReturnValue('{"diagnosis":"ready"}'),
    });
    const { eventsGateway, terminalGateway } = makeGateways();

    startRsiRun(runtime, eventsGateway, terminalGateway, 'diagnose');

    expect(runtime.runNodeScript).toHaveBeenCalledWith(
      runtime,
      '/repo/.claude/core/scripts/hardening/rsi-loop.js',
      ['--diagnose-only', '--all-eligible'],
      { timeout: 30_000 }
    );
    expect(spawnMock).toHaveBeenCalledWith(
      '/usr/local/bin/claude',
      expect.arrayContaining([
        '-p',
        expect.stringContaining('STATIC DIAGNOSIS:\n{"diagnosis":"ready"}'),
      ]),
      expect.objectContaining({
        cwd: '/repo',
        env: { PATH: '/usr/bin' },
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    );
    expect(eventsGateway.streamToTerminalAndParseIter).toHaveBeenCalledWith({ pid: 42 }, false);
  });
});
