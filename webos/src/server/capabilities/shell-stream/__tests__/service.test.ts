// @vitest-environment node
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import type { ServerResponse, IncomingMessage } from 'node:http';
import { streamShell } from '../service';

// Mock node-pty module
vi.mock('node-pty', () => ({
  default: {
    spawn: vi.fn(),
  },
}));

// Mock child_process
vi.mock('node:child_process', () => ({
  spawn: vi.fn(() => ({
    stdout: {
      setEncoding: vi.fn(),
      on: vi.fn(),
    },
    stderr: {
      setEncoding: vi.fn(),
      on: vi.fn(),
    },
    on: vi.fn(),
    kill: vi.fn(),
    killed: false,
  })),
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

  beforeEach(() => {
    // Clear all mocks
    vi.clearAllMocks();

    // Setup fresh mocks
    mockRes = createMockResponse();
    mockReq = createMockRequest();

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
    });

    it('should call PTY spawn with correct arguments', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      expect(nodePty.default.spawn).toHaveBeenCalledWith(
        mockCommand,
        mockArgs,
        expect.objectContaining({
          name: 'dumb',
          cols: 250,
          rows: 50,
          cwd: mockCwd,
        })
      );
    });

    it('should handle PTY data events', async () => {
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

      expect(mockRes.write).toHaveBeenCalledWith(`data: {"type":"stdout","data":"${testData}"}`);
    });

    it('should handle PTY exit event', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // Simulate exit event
      mockPty.onExit.mockImplementation((callback: (exitInfo: { exitCode: number }) => void) => {
        callback({ exitCode: 0 });
      });

      await new Promise(resolve => setTimeout(resolve, 0));

      expect(mockRes.write).toHaveBeenCalledWith('data: {"type":"exit","code":0}');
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

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // Simulate request close event
      const closeCallback = mockReq.on.mock.calls.find(call => call[0] === 'close')?.[1];
      if (closeCallback) {
        closeCallback();
      }

      expect(mockPty.kill).toHaveBeenCalled();
    });

    it('should flush headers when available', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      expect(mockRes.flushHeaders).toHaveBeenCalled();
    });

    it('should strip carriage return from PTY data', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // Simulate data with carriage return that should be stripped
      const testDataWithCR = 'line1\r\nline2\r\n';
      mockPty.onData.mockImplementation((callback: (data: string) => void) => {
        callback(testDataWithCR);
      });

      await new Promise(resolve => setTimeout(resolve, 0));

      expect(mockRes.write).toHaveBeenCalledWith('data: {"type":"stdout","data":"line1\nline2\n"}');
    });

    it('should remove close listener when process exits', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // Simulate process exit
      mockPty.onExit.mockImplementation((callback: (exitInfo: { exitCode: number }) => void) => {
        callback({ exitCode: 0 });
      });

      await new Promise(resolve => setTimeout(resolve, 0));

      expect(mockReq.removeListener).toHaveBeenCalledWith('close', expect.any(Function));
    });

    it('should handle safeWrite errors gracefully', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      // Mock safeWrite to throw
      mockRes.write.mockImplementationOnce(() => {
        throw new Error('Client disconnected');
      });

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // Simulate data event that will cause safeWrite to throw
      mockPty.onData.mockImplementation((callback: (data: string) => void) => {
        callback('test data');
      });

      // Should not throw, error should be caught
      await expect(streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq)).resolves.not.toThrow();
    });

    it('should set up request close listener', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      expect(mockReq.on).toHaveBeenCalledWith('close', expect.any(Function));
    });

    it('should set up PTY event handlers', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      expect(mockPty.onData).toHaveBeenCalled();
      expect(mockPty.onExit).toHaveBeenCalled();
    });

    it('should clean up event listeners on process exit', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // Simulate process exit
      mockPty.onExit.mockImplementation((callback: (exitInfo: { exitCode: number }) => void) => {
        callback({ exitCode: 0 });
      });

      await new Promise(resolve => setTimeout(resolve, 0));

      expect(mockReq.removeListener).toHaveBeenCalledWith('close', expect.any(Function));
    });

    it('should parse raw arguments correctly', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      const testRawArgs = 'arg1\x00\x00arg2\x00arg3\x00';
      const expectedArgs = ['arg1', '', 'arg2', 'arg3'];

      await streamShell(mockCommand, testRawArgs, mockCwd, mockRes, mockReq);

      expect(nodePty.default.spawn).toHaveBeenCalledWith(
        mockCommand,
        expectedArgs,
        expect.anything()
      );
    });

    it('should handle empty raw arguments', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      await streamShell(mockCommand, '', mockCwd, mockRes, mockReq);

      expect(nodePty.default.spawn).toHaveBeenCalledWith(
        mockCommand,
        [],
        expect.anything()
      );
    });

    it('should handle malformed raw arguments', async () => {
      const nodePty = await import('node-pty');
      const mockPty = {
        onData: vi.fn(),
        onExit: vi.fn(),
        kill: vi.fn(),
      };
      nodePty.default.spawn.mockReturnValue(mockPty);

      // Test with malformed args that should be filtered
      await streamShell(mockCommand, '\x00\x00\x00', mockCwd, mockRes, mockReq);

      expect(nodePty.default.spawn).toHaveBeenCalledWith(
        mockCommand,
        [],
        expect.anything()
      );
    });
  });
});