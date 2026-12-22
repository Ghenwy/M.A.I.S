// @vitest-environment node
// Tests for ShellStreamService (shell-stream/service.ts)
// BDD format: describe + it('should...'). AAA pattern.
// Mocks only child_process.spawn (external I/O). No real shell processes spawned.
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import type { ServerResponse, IncomingMessage } from 'node:http';
import { EventEmitter } from 'node:events';

// ─── Top-level mocks (hoisted by Vitest) ────────────────────────────────────

vi.mock('node:child_process', () => ({
  spawn: vi.fn(),
}));

// Force node-pty path to fail — uses the spawn fallback path in all tests.
// The factory must RETURN a module (not throw) for dynamic imports to be intercepted.
vi.mock('node-pty', () => ({
  spawn: () => { throw new Error('node-pty not available in test environment'); },
}));

// ─── Import under test (after mocks) ────────────────────────────────────────

import * as childProcess from 'node:child_process';
import { streamShell } from '../service.ts';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function createMockResponse() {
  return {
    writeHead: vi.fn(),
    write: vi.fn(),
    end: vi.fn(),
    flushHeaders: vi.fn(),
  } as unknown as ServerResponse;
}

function createMockRequest() {
  const emitter = new EventEmitter();
  return Object.assign(emitter, {
    on: emitter.on.bind(emitter),
    off: emitter.off.bind(emitter),
    removeListener: emitter.removeListener.bind(emitter),
  }) as unknown as IncomingMessage;
}

/**
 * Build a fake child process whose stdout/stderr/close events
 * can be triggered from test code.
 *
 * Because streamShell is async (awaits the node-pty import rejection),
 * child events must be deferred with setImmediate so the 'close'/'error'
 * listeners registered inside streamWithSpawn are set up before firing.
 */
function buildFakeChild() {
  const stdout = new EventEmitter() as EventEmitter & { setEncoding: ReturnType<typeof vi.fn> };
  stdout.setEncoding = vi.fn();
  const stderr = new EventEmitter() as EventEmitter & { setEncoding: ReturnType<typeof vi.fn> };
  stderr.setEncoding = vi.fn();

  const child = new EventEmitter() as EventEmitter & {
    stdout: typeof stdout;
    stderr: typeof stderr;
    killed: boolean;
    kill: ReturnType<typeof vi.fn>;
  };

  child.stdout = stdout;
  child.stderr = stderr;
  child.killed = false;
  child.kill = vi.fn(() => { child.killed = true; });

  return child;
}

/**
 * Defer an event emission to the next iteration of the event loop.
 * The spawn fallback path in service.ts registers all child listeners
 * synchronously in `streamWithSpawn`, but `streamShell` first awaits
 * the node-pty import (which rejects asynchronously).  We must wait
 * one tick after `streamShell` returns the Promise before emitting.
 */
function deferEmit(target: EventEmitter, event: string, ...args: unknown[]): void {
  setImmediate(() => target.emit(event, ...args));
}

// ─── Test suite ───────────────────────────────────────────────────────────────

describe('ShellStreamService', () => {
  let mockRes: ReturnType<typeof createMockResponse>;
  let mockReq: ReturnType<typeof createMockRequest>;
  let fakeChild: ReturnType<typeof buildFakeChild>;
  const spawnMock = childProcess.spawn as ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRes = createMockResponse();
    mockReq = createMockRequest();
    fakeChild = buildFakeChild();
    spawnMock.mockReturnValue(fakeChild);

    process.env.CLAUDECODE = 'some-token';
    process.env.OTHER_VAR = 'some-value';
  });

  afterEach(() => {
    delete process.env.CLAUDECODE;
    delete process.env.OTHER_VAR;
  });

  // ── Header setup ────────────────────────────────────────────────────────────

  describe('SSE header setup', () => {
    it('should set correct SSE headers before any output', async () => {
      // Arrange
      const commandDone = streamShell('echo', 'hello\x00world', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert
      expect(mockRes.writeHead).toHaveBeenCalledWith(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      expect(mockRes.writeHead).toHaveBeenCalledTimes(1);
    });

    it('should call flushHeaders when the method exists on response', async () => {
      // Arrange
      const commandDone = streamShell('echo', 'arg', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert
      expect(mockRes.flushHeaders).toHaveBeenCalledTimes(1);
    });

    it('should not throw when flushHeaders is absent on response', async () => {
      // Arrange
      const resNoFlush = createMockResponse();
      (resNoFlush as unknown as Record<string, unknown>).flushHeaders = undefined;
      const commandDone = streamShell('echo', '', '/tmp', resNoFlush, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act + Assert — must not throw
      await expect(commandDone).resolves.toBeUndefined();
    });
  });

  // ── spawn args ──────────────────────────────────────────────────────────────

  describe('spawn invocation', () => {
    it('should spawn the command with parsed NUL-separated args', async () => {
      // Arrange
      const rawArgs = 'arg1\x00arg2\x00arg3';
      const commandDone = streamShell('claude', rawArgs, '/home/user', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert
      expect(spawnMock).toHaveBeenCalledWith(
        'claude',
        ['arg1', 'arg2', 'arg3'],
        expect.objectContaining({ cwd: '/home/user' }),
      );
    });

    it('should strip CLAUDECODE from environment passed to spawn', async () => {
      // Arrange
      const commandDone = streamShell('ls', '', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert
      const spawnOpts = spawnMock.mock.calls[0][2] as { env: Record<string, string> };
      expect(spawnOpts.env).not.toHaveProperty('CLAUDECODE');
    });

    it('should preserve other environment variables passed to spawn', async () => {
      // Arrange
      const commandDone = streamShell('ls', '', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert
      const spawnOpts = spawnMock.mock.calls[0][2] as { env: Record<string, string> };
      expect(spawnOpts.env['OTHER_VAR']).toBe('some-value');
    });

    it('should filter out empty segments from NUL-separated args', async () => {
      // Arrange: double NUL and trailing NUL
      const rawArgs = 'arg1\x00\x00arg2\x00';
      const commandDone = streamShell('cmd', rawArgs, '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert
      expect(spawnMock).toHaveBeenCalledWith(
        'cmd',
        ['arg1', 'arg2'],
        expect.any(Object),
      );
    });

    it('should spawn with empty args array when rawArgs is empty string', async () => {
      // Arrange
      const commandDone = streamShell('pwd', '', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert
      expect(spawnMock).toHaveBeenCalledWith('pwd', [], expect.any(Object));
    });
  });

  // ── stdout SSE output ───────────────────────────────────────────────────────

  describe('stdout output formatting', () => {
    it('should emit stdout data in SSE format data: {...}\\n\\n', async () => {
      // Arrange
      const commandDone = streamShell('cat', 'file', '/tmp', mockRes, mockReq);
      setImmediate(() => {
        fakeChild.stdout.emit('data', 'hello output');
        deferEmit(fakeChild, 'close', 0);
      });
      // Act
      await commandDone;
      // Assert — first write call should be SSE-formatted stdout event
      const firstWrite = (mockRes.write as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
      const parsed = JSON.parse(firstWrite.replace(/^data: /, '').replace(/\n\n$/, ''));
      expect(parsed.type).toBe('stdout');
      expect(parsed.data).toBe('hello output');
    });

    it('should emit exit event in SSE format after process closes', async () => {
      // Arrange
      const commandDone = streamShell('cmd', '', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert — last write before end() is the exit event
      const writeCalls = (mockRes.write as ReturnType<typeof vi.fn>).mock.calls;
      const lastWrite = writeCalls[writeCalls.length - 1][0] as string;
      const parsed = JSON.parse(lastWrite.replace(/^data: /, '').replace(/\n\n$/, ''));
      expect(parsed.type).toBe('exit');
      expect(typeof parsed.code).toBe('number');
    });

    it('should call res.end() after process closes', async () => {
      // Arrange
      const commandDone = streamShell('cmd', '', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert
      expect(mockRes.end).toHaveBeenCalledTimes(1);
    });
  });

  // ── stderr output ───────────────────────────────────────────────────────────

  describe('stderr error event emission', () => {
    it('should emit stderr data as SSE stderr event', async () => {
      // Arrange
      const commandDone = streamShell('bad', '', '/tmp', mockRes, mockReq);
      setImmediate(() => {
        fakeChild.stderr.emit('data', 'something went wrong');
        deferEmit(fakeChild, 'close', 1);
      });
      // Act
      await commandDone;
      // Assert — first write is the stderr event
      const firstWrite = (mockRes.write as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
      const parsed = JSON.parse(firstWrite.replace(/^data: /, '').replace(/\n\n$/, ''));
      expect(parsed.type).toBe('stderr');
      expect(parsed.data).toBe('something went wrong');
    });
  });

  // ── exit code capture ───────────────────────────────────────────────────────

  describe('exit code capture', () => {
    it('should capture non-zero exit code in the exit SSE event', async () => {
      // Arrange
      const commandDone = streamShell('failing', '', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', 42);
      // Act
      await commandDone;
      // Assert
      const writeCalls = (mockRes.write as ReturnType<typeof vi.fn>).mock.calls;
      const exitWrite = writeCalls[writeCalls.length - 1][0] as string;
      const parsed = JSON.parse(exitWrite.replace(/^data: /, '').replace(/\n\n$/, ''));
      expect(parsed.type).toBe('exit');
      expect(parsed.code).toBe(42);
    });

    it('should default exit code to 0 when process closes with null', async () => {
      // Arrange
      const commandDone = streamShell('cmd', '', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'close', null);
      // Act
      await commandDone;
      // Assert
      const writeCalls = (mockRes.write as ReturnType<typeof vi.fn>).mock.calls;
      const exitWrite = writeCalls[writeCalls.length - 1][0] as string;
      const parsed = JSON.parse(exitWrite.replace(/^data: /, '').replace(/\n\n$/, ''));
      expect(parsed.code).toBe(0);
    });
  });

  // ── stream cleanup ──────────────────────────────────────────────────────────

  describe('stream lifecycle and cleanup', () => {
    it('should resolve the promise after process exits', async () => {
      // Arrange
      let resolved = false;
      const commandDone = streamShell('cmd', '', '/tmp', mockRes, mockReq).then(() => {
        resolved = true;
      });
      deferEmit(fakeChild, 'close', 0);
      // Act
      await commandDone;
      // Assert
      expect(resolved).toBe(true);
    });

    it('should kill the child process when request closes', async () => {
      // Arrange
      const commandDone = streamShell('long-cmd', '', '/tmp', mockRes, mockReq);
      setImmediate(() => {
        mockReq.emit('close');
        deferEmit(fakeChild, 'close', 0);
      });
      // Act
      await commandDone;
      // Assert
      expect(fakeChild.kill).toHaveBeenCalled();
    });

    it('should emit error SSE event when process emits an error', async () => {
      // Arrange
      const commandDone = streamShell('cmd', '', '/tmp', mockRes, mockReq);
      deferEmit(fakeChild, 'error', new Error('spawn ENOENT'));
      // Act
      await commandDone;
      // Assert — an error event should be written before end()
      const writeCalls = (mockRes.write as ReturnType<typeof vi.fn>).mock.calls;
      expect(writeCalls.length).toBeGreaterThanOrEqual(1);
      const errorWrite = writeCalls[0][0] as string;
      const parsed = JSON.parse(errorWrite.replace(/^data: /, '').replace(/\n\n$/, ''));
      expect(parsed.type).toBe('error');
      expect(parsed.error).toContain('ENOENT');
    });
  });
});
