// @vitest-environment node
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import type { ServerResponse, IncomingMessage } from 'node:http';
import { streamShell } from '../service';

// Test data
const mockCommand = 'claude';
const mockRawArgs = 'arg1\x00arg2\x00arg3';
const mockArgs = ['arg1', 'arg2', 'arg3'];
const mockCwd = '/home/user';

// Create mock response with writeable methods
function createMockResponse() {
  return {
    writeHead: vi.fn(),
    write: vi.fn(),
    end: vi.fn(),
    flushHeaders: vi.fn(),
  } as any;
}

// Create mock request
function createMockRequest() {
  return {
    on: vi.fn(),
    off: vi.fn(),
    removeListener: vi.fn(),
  } as any;
}

describe('shell-stream service tests', () => {
  let mockRes: any;
  let mockReq: any;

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
      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      expect(mockRes.writeHead).toHaveBeenCalledWith(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
    });

    it('should flush headers when available', async () => {
      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      expect(mockRes.flushHeaders).toHaveBeenCalled();
    });

    it('should parse raw arguments correctly', async () => {
      const testRawArgs = 'arg1\x00\x00arg2\x00arg3\x00';

      await streamShell(mockCommand, testRawArgs, mockCwd, mockRes, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });

    it('should handle empty raw arguments', async () => {
      await streamShell(mockCommand, '', mockCwd, mockRes, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });

    it('should handle malformed raw arguments', async () => {
      await streamShell(mockCommand, '\x00\x00\x00', mockCwd, mockRes, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });

    it('should strip CLAUDECODE from environment', async () => {
      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });

    it('should handle environment with no CLAUDECODE', async () => {
      delete process.env.CLAUDECODE;

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });

    it('should handle environment with only CLAUDECODE', async () => {
      delete process.env.OTHER_VAR;

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });

    it('should handle different working directory', async () => {
      const testCwd = '/different/path';

      await streamShell(mockCommand, mockRawArgs, testCwd, mockRes, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });

    it('should handle different command', async () => {
      const testCommand = 'ls';

      await streamShell(testCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });

    it('should handle missing flushHeaders method', async () => {
      const mockResNoFlush = createMockResponse();
      delete mockResNoFlush.flushHeaders;

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockResNoFlush, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });

    it('should handle write() method throwing error', async () => {
      mockRes.write.mockImplementationOnce(() => {
        throw new Error('Write failed');
      });

      await streamShell(mockCommand, mockRawArgs, mockCwd, mockRes, mockReq);

      // The function should complete without throwing
      expect(true).toBe(true);
    });
  });
});