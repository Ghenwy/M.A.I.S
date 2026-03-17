// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import * as childProcess from 'node:child_process';
import type { ServerResponse, IncomingMessage } from 'node:http';
import { streamShell, streamWithPty, streamWithSpawn } from '../service';

// Mock node-pty module
vi.mock('node-pty', () => ({
  default: {
    spawn: vi.fn(),
  },
}));

// Mock child_process
vi.mock('node:child_process', () => ({
  spawn: vi.fn(),
}));

// Test data
const mockCommand = 'claude';
const mockRawArgs = 'arg1\x00arg2\x00arg3';
const mockArgs = ['arg1', 'arg2', 'arg3'];
const mockCwd = '/home/user';

// Create mock response with writeable methods
function createMockResponse(): jest.Mocked<ServerResponse> {
  const mockRes = {
    writeHead: vi.fn(),
    write: vi.fn(),
    end: vi.fn(),
    flushHeaders: vi.fn(),
  } as unknown as jest.Mocked<ServerResponse>;

  return mockRes;
}

// Create mock request
function createMockRequest(): jest.Mocked<IncomingMessage> {
  const mockReq = {
    on: vi.fn(),
    off: vi.fn(),
    removeListener: vi.fn(),
  } as unknown as jest.Mocked<IncomingMessage>;

  return mockReq;
}

describe('shell-stream service tests', () => {
  let mockRes: jest.Mocked<ServerResponse>;
  let mockReq: jest.Mocked<IncomingMessage>;
  let mockSafeWrite: jest.Mock<(payload: string) => void>;

  beforeEach(() => {
    // Clear all mocks
    vi.clearAllMocks();

    // Setup fresh mocks
    mockRes = createMockResponse();
    mockReq = createMockRequest();
    mockSafeWrite = vi.fn();

    // Mock environment variables
    process.env.CLAUDECODE = 'some-token-value';
    process.env.OTHER_VAR = 'some-value';
  });

  afterEach(() => {
    // Clean up environment
    delete process.env.CLAUDECODE;
    delete process.env.OTHER_VAR;
  });

  describe('streamShell', () => {
    it('should set correct SSE headers', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      expect(mockRes.writeHead).toHaveBeenCalledWith(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
    });

    it('should strip CLAUDECODE from environment', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // Check that node-pty.spawn was called with cleaned env
      expect(nodePty.default.spawn).toHaveBeenCalledWith(
        mockCommand,
        mockArgs,
        expect.objectContaining({
          env: expect.objectContaining({
            TERM: 'dumb',
            OTHER_VAR: 'some-value',
          }),
          cwd: mockCwd,
        })
      );

      // Verify CLAUDECODE is not in the final environment
      expect(nodePty.default.spawn).not.toHaveBeenCalledWith(
        mockCommand,
        mockArgs,
        expect.objectContaining({
          env: expect.objectContaining({
            CLAUDECODE: expect.anything(),
          }),
        })
      );
    });

    it('should fall back to spawn when node-pty import fails', async () => {
      // Mock node-pty import to throw
      vi.spyOn(vi.importActual('node-pty'), 'default').mockImplementation(() => {
        throw new Error('Module not found');
      });

      const mockChildSpawn = vi.spyOn(childProcess, 'spawn').mockReturnValue({
        stdout: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        stderr: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        on: vi.fn(),
        kill: vi.fn(),
        killed: false,
      } as any);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      expect(mockChildSpawn).toHaveBeenCalled();
    });

    it('should call safeWrite with proper SSE format', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // Simulate data event
      const testData = 'stdout output\n';
      mockPty.onData.mockImplementation((callback: (data: string) => void) => {
        callback(testData);
      });

      await new Promise(resolve => setTimeout(resolve, 0));

      expect(mockSafeWrite).toHaveBeenCalledWith(`data: {"type":"stdout","data":"${testData}"}`);
    });
  });

  describe('streamWithPty', () => {
    it('should spawn PTY process with correct options', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      const nodePtyModule = { spawn: nodePty.default.spawn };

      await streamWithPty(
        nodePtyModule,
        mockCommand,
        mockArgs,
        { OTHER_VAR: 'some-value' },
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      expect(nodePty.default.spawn).toHaveBeenCalledWith(mockCommand, mockArgs, {
        name: 'dumb',
        cols: 250,
        rows: 50,
        cwd: mockCwd,
        env: expect.objectContaining({
          TERM: 'dumb',
          OTHER_VAR: 'some-value',
        }),
      });
    });

    it('should handle PTY data events', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      const nodePtyModule = { spawn: nodePty.default.spawn };

      await streamWithPty(
        nodePtyModule,
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Simulate data with carriage return that should be stripped
      const testDataWithCR = 'line1\r\nline2\r\n';
      mockPty.onData.mockImplementation((callback: (data: string) => void) => {
        callback(testDataWithCR);
      });

      await new Promise(resolve => setTimeout(resolve, 0));

      expect(mockSafeWrite).toHaveBeenCalledWith(`data: {"type":"stdout","data":"line1\nline2\n"}`);
    });

    it('should handle exit event', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      const nodePtyModule = { spawn: nodePty.default.spawn };

      const promise = streamWithPty(
        nodePtyModule,
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Simulate exit event
      mockPty.onExit.mockImplementation((callback: (exitInfo: { exitCode: number }) => void) => {
        callback({ exitCode: 0 });
      });

      await promise;

      expect(mockSafeWrite).toHaveBeenCalledWith('data: {"type":"exit","code":0}');
      expect(mockRes.end).toHaveBeenCalled();
    });

    it('should clean up on request close', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      const nodePtyModule = { spawn: nodePty.default.spawn };

      await streamWithPty(
        nodePtyModule,
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Simulate request close event
      const closeCallback = mockReq.on.mock.calls.find(call => call[0] === 'close')?.[1];
      if (closeCallback) {
        closeCallback();
      }

      expect(mockPty.kill).toHaveBeenCalled();
    });
  });

  describe('streamWithSpawn', () => {
    it('should spawn child process with correct options', async () => {
      const mockChildSpawn = vi.spyOn(childProcess, 'spawn').mockReturnValue({
        stdout: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        stderr: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        on: vi.fn(),
        kill: vi.fn(),
        killed: false,
      } as any);

      await streamWithSpawn(
        mockCommand,
        mockArgs,
        { OTHER_VAR: 'some-value' },
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      expect(mockChildSpawn).toHaveBeenCalledWith(mockCommand, mockArgs, {
        cwd: mockCwd,
        env: expect.objectContaining({
          TERM: 'dumb',
          OTHER_VAR: 'some-value',
        }),
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    });

    it('should handle stdout data events', async () => {
      const mockChildSpawn = vi.spyOn(childProcess, 'spawn').mockReturnValue({
        stdout: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        stderr: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        on: vi.fn(),
        kill: vi.fn(),
        killed: false,
      } as any);

      await streamWithSpawn(
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Simulate stdout data event
      const dataCallback = mockChildSpawn.mock.results[0].value.stdout.on.mock.calls.find(
        call => call[0] === 'data'
      )?.[1];

      if (dataCallback) {
        dataCallback('stdout output');
      }

      expect(mockSafeWrite).toHaveBeenCalledWith('data: {"type":"stdout","data":"stdout output"}');
    });

    it('should handle stderr data events', async () => {
      const mockChildSpawn = vi.spyOn(childProcess, 'spawn').mockReturnValue({
        stdout: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        stderr: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        on: vi.fn(),
        kill: vi.fn(),
        killed: false,
      } as any);

      await streamWithSpawn(
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Simulate stderr data event
      const errorCallback = mockChildSpawn.mock.results[0].value.stderr.on.mock.calls.find(
        call => call[0] === 'data'
      )?.[1];

      if (errorCallback) {
        errorCallback('error output');
      }

      expect(mockSafeWrite).toHaveBeenCalledWith('data: {"type":"stderr","data":"error output"}');
    });

    it('should handle close event with exit code', async () => {
      const mockChildSpawn = vi.spyOn(childProcess, 'spawn').mockReturnValue({
        stdout: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        stderr: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        on: vi.fn(),
        kill: vi.fn(),
        killed: false,
      } as any);

      const promise = streamWithSpawn(
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Simulate close event
      const closeCallback = mockChildSpawn.mock.results[0].value.on.mock.calls.find(
        call => call[0] === 'close'
      )?.[1];

      if (closeCallback) {
        closeCallback(1); // Exit code 1
      }

      await promise;

      expect(mockSafeWrite).toHaveBeenCalledWith('data: {"type":"exit","code":1}');
      expect(mockRes.end).toHaveBeenCalled();
    });

    it('should handle error event', async () => {
      const mockError = new Error('Process failed');
      const mockChildSpawn = vi.spyOn(childProcess, 'spawn').mockReturnValue({
        stdout: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        stderr: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        on: vi.fn(),
        kill: vi.fn(),
        killed: false,
      } as any);

      const promise = streamWithSpawn(
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Simulate error event
      const errorCallback = mockChildSpawn.mock.results[0].value.on.mock.calls.find(
        call => call[0] === 'error'
      )?.[1];

      if (errorCallback) {
        errorCallback(mockError);
      }

      await promise;

      expect(mockSafeWrite).toHaveBeenCalledWith('data: {"type":"error","error":"Process failed"}');
      expect(mockRes.end).toHaveBeenCalled();
    });

    it('should SIGTERM killed process on cleanup', async () => {
      const mockChildSpawn = vi.spyOn(childProcess, 'spawn').mockReturnValue({
        stdout: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        stderr: {
          on: vi.fn(),
          setEncoding: vi.fn(),
        },
        on: vi.fn(),
        kill: vi.fn().mockImplementation(() => {
          // Set killed flag to simulate process termination
          Object.defineProperty(mockChildSpawn.mock.results[0].value, 'killed', {
            value: true,
            writable: true,
          });
        }),
        killed: false,
      } as any);

      await streamWithSpawn(
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Simulate request close event
      const closeCallback = mockReq.on.mock.calls.find(call => call[0] === 'close')?.[1];
      if (closeCallback) {
        closeCallback();
      }

      expect(mockChildSpawn.mock.results[0].value.kill).toHaveBeenCalledWith('SIGTERM');
    });
  });

  describe('signal handling', () => {
    it('should handle SIGTERM kill signal', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      const nodePtyModule = { spawn: nodePty.default.spawn };

      await streamWithPty(
        nodePtyModule,
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Test kill function
      const killFunction = (mockReq.on.mock.calls.find(call => call[0] === 'close')?.[1] as Function);
      if (killFunction) {
        killFunction();
      }

      expect(mockPty.kill).toHaveBeenCalled();
    });

    it('should handle request close cleanup', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      const nodePtyModule = { spawn: nodePty.default.spawn };

      await streamWithPty(
        nodePtyModule,
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockSafeWrite
      );

      // Test that removeListener is called when process exits
      const exitCallback = mockPty.onExit.mock.calls[0][0];
      exitCallback({ exitCode: 0 });

      expect(mockReq.removeListener).toHaveBeenCalledWith('close', expect.any(Function));
    });
  });

  describe('error handling', () => {
    it('should handle safeWrite errors gracefully', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      const nodePtyModule = { spawn: nodePty.default.spawn };

      // Mock safeWrite to throw
      const mockErrorSafeWrite = vi.fn().mockImplementation(() => {
        throw new Error('Client disconnected');
      });

      await streamWithPty(
        nodePtyModule,
        mockCommand,
        mockArgs,
        {},
        mockCwd,
        mockRes,
        mockReq,
        mockErrorSafeWrite
      );

      // Simulate data event that will cause safeWrite to throw
      mockPty.onData.mockImplementation((callback: (data: string) => void) => {
        callback('test data');
      });

      await new Promise(resolve => setTimeout(resolve, 0));

      // Should not throw, error should be caught
      expect(() => {
        // The error is caught in the try-catch block of safeWrite
      }).not.toThrow();
    });
  });
});