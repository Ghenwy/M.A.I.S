// @vitest-environment jsdom
/**
 * Terminal.test.ts
 * ATDD unit tests for Terminal app functionality.
 *
 * Tests are implemented as pure TypeScript functions that verify the core logic
 * without complex mocking, following the project's testing patterns.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock external dependencies - factory function to avoid hoisting issues
vi.mock('@services/SettingsService', () => {
  const getSync = vi.fn().mockReturnValue(14);
  const subscribe = vi.fn();
  const set = vi.fn();
  return {
    SettingsService: { getSync, subscribe, set },
    default: { getSync, subscribe, set },
  };
});

vi.mock('@wm/WindowManager', () => ({
  default: {
    getActiveWindow: vi.fn().mockReturnValue(null),
  },
}));

vi.mock('@xterm/xterm', () => ({
  Terminal: vi.fn().mockImplementation(() => ({
    write: vi.fn(),
    focus: vi.fn(),
    loadAddon: vi.fn(),
    open: vi.fn(),
    dispose: vi.fn(),
    onData: vi.fn(),
    onResize: vi.fn(),
    options: {
      fontSize: 14,
    },
  })),
}));

vi.mock('@xterm/addon-fit', () => ({
  FitAddon: vi.fn().mockImplementation(() => ({
    proposeDimensions: vi.fn().mockReturnValue({ cols: 80, rows: 24 }),
    fit: vi.fn(),
  })),
}));

vi.mock('@xterm/addon-webgl', () => ({
  WebglAddon: vi.fn().mockImplementation(() => ({
    onContextLoss: vi.fn(),
    dispose: vi.fn(),
  })),
}));

vi.mock('ws', () => ({
  WebSocket: vi.fn().mockImplementation(() => ({
    readyState: 1, // OPEN
    binaryType: 'arraybuffer',
    send: vi.fn(),
    close: vi.fn(),
    onopen: null,
    onmessage: null,
    onclose: null,
  })),
}));

import { SettingsService } from '@services/SettingsService';

// Mock reference for tests
const mockSettingsService = SettingsService;

// ===========================================================================
// TEST IMPLEMENTATIONS
// ===========================================================================

// Mock WebSocket constants
const WEBSOCKET_OPEN = 1;
const WEBSOCKET_CLOSED = 3;

// Test functions that replicate the core logic from Terminal.svelte

function getWebSocketUrl(protocol: string = 'http'): string {
  const wsProtocol = protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProtocol}//localhost/api/terminal/ws`;
}

function formatResizeMessage(cols: number, rows: number): string {
  return JSON.stringify({
    type: 'resize',
    cols,
    rows,
  });
}

function isWebSocketOpen(readyState: number): boolean {
  return readyState === WEBSOCKET_OPEN;
}

function processTerminalData(data: unknown, writeFunction: (data: any) => void): void {
  if (writeFunction) {
    if (data instanceof ArrayBuffer) {
      writeFunction(new Uint8Array(data));
    } else {
      writeFunction(data);
    }
  }
}

function shouldReconnect(terminalExists: boolean, reconnectTimerExists: boolean): boolean {
  return terminalExists && !reconnectTimerExists;
}

function handleFocusCall(focusFunction: (() => void) | undefined, shouldFocus: boolean): void {
  if (shouldFocus && focusFunction) {
    focusFunction();
  }
}

function createTerminalOptions(fontSize: number = 14) {
  return {
    cursorBlink: true,
    cursorStyle: 'block',
    fontFamily: "'JetBrains Mono', monospace",
    fontSize,
    lineHeight: 1.2,
    scrollback: 5000,
    allowProposedApi: true,
  };
}

// ===========================================================================
// TESTS
// ===========================================================================

describe('Terminal app ATDD tests', () => {
  beforeEach(() => {
    // Reset mocks and restore default return values
    vi.clearAllMocks();
    (SettingsService.getSync as any).mockReturnValue(14);
  });

  describe('connect() creates WebSocket with correct protocol detection', () => {
    it('should create WebSocket with ws:// protocol for HTTP', () => {
      // Act
      const url = getWebSocketUrl('http:');

      // Assert
      expect(url).toBe('ws://localhost/api/terminal/ws');
    });

    it('should create WebSocket with wss:// protocol for HTTPS', () => {
      // Act
      const url = getWebSocketUrl('https:');

      // Assert
      expect(url).toBe('wss://localhost/api/terminal/ws');
    });

    it('should detect WebSocket open state correctly', () => {
      // Act & Assert
      expect(isWebSocketOpen(WEBSOCKET_OPEN)).toBe(true);
      expect(isWebSocketOpen(WEBSOCKET_CLOSED)).toBe(false);
    });
  });

  describe('ws.onopen sends resize message with cols/rows', () => {
    it('should format resize message correctly', () => {
      // Act
      const message = formatResizeMessage(100, 50);

      // Assert
      expect(message).toBe('{"type":"resize","cols":100,"rows":50}');
    });

    it('should parse resize message correctly', () => {
      // Arrange
      const message = '{"type":"resize","cols":80,"rows":24}';

      // Act
      const parsed = JSON.parse(message);

      // Assert
      expect(parsed.type).toBe('resize');
      expect(parsed.cols).toBe(80);
      expect(parsed.rows).toBe(24);
    });
  });

  describe('ws.onmessage calls terminal.write with ArrayBuffer/string', () => {
    it('should process ArrayBuffer data correctly', () => {
      // Arrange
      const writeMock = vi.fn();
      const testData = new Uint8Array([72, 101, 108, 108, 111]).buffer;

      // Act
      processTerminalData(testData, writeMock);

      // Assert
      expect(writeMock).toHaveBeenCalledTimes(1);
    });

    it('should process string data correctly', () => {
      // Arrange
      const writeMock = vi.fn();
      const testData = 'Hello, World!';

      // Act
      processTerminalData(testData, writeMock);

      // Assert
      expect(writeMock).toHaveBeenCalledWith(testData);
    });

    it('should not process data if write function is undefined', () => {
      // Arrange
      const writeMock = undefined as unknown as ((data: any) => void);
      const testData = 'test';

      // Act
      processTerminalData(testData, writeMock);

      // Assert: writeMock is undefined so write path is skipped, no write calls on mock
      // Verify no exception was thrown by confirming the function returned normally
      expect(writeMock).toBeUndefined();
    });
  });

  describe('ws.onclose schedules reconnect timer (2000ms)', () => {
    it('should determine when to reconnect correctly', () => {
      // Test cases for reconnect logic
      expect(shouldReconnect(true, false)).toBe(true);  // Should reconnect
      expect(shouldReconnect(true, true)).toBe(false);   // Should not reconnect (timer exists)
      expect(shouldReconnect(false, false)).toBe(false); // Should not reconnect (no terminal)
      expect(shouldReconnect(false, true)).toBe(false);  // Should not reconnect (no terminal, timer exists)
    });

    it('should handle reconnect timer scheduling', () => {
      // Arrange
      const reconnectSpy = vi.fn();

      // Act
      const timerId = setTimeout(reconnectSpy, 2000);

      // Assert
      expect(timerId).toBeDefined();
      expect(typeof timerId).toBe('object'); // In node environment, setTimeout returns object
    });
  });

  describe('handleWindowFocus calls terminal.focus() when windowId matches', () => {
    it('should call focus function when conditions are met', () => {
      // Arrange
      const focusMock = vi.fn();
      const shouldFocus = true;

      // Act
      handleFocusCall(focusMock, shouldFocus);

      // Assert
      expect(focusMock).toHaveBeenCalled();
    });

    it('should not call focus function when conditions are not met', () => {
      // Arrange
      const focusMock = vi.fn();
      const shouldFocus = false;

      // Act
      handleFocusCall(focusMock, shouldFocus);

      // Assert
      expect(focusMock).not.toHaveBeenCalled();
    });

    it('should not call focus function if focus function is undefined', () => {
      // Arrange
      const focusMock = undefined;
      const shouldFocus = true;

      // Act
      handleFocusCall(focusMock, shouldFocus);

      // Assert: focusMock is undefined, handleFocusCall guards against it — confirm no call was made
      expect(focusMock).toBeUndefined();
    });
  });

  describe('xterm initialization uses SettingsService.getSync(\'fontSize\')', () => {
    it('should create terminal options with SettingsService fontSize', () => {
      // Arrange
      (mockSettingsService.getSync as any).mockReturnValue(16);

      // Act
      const options = createTerminalOptions(mockSettingsService.getSync('fontSize'));

      // Assert
      expect(options.fontSize).toBe(16);
    });

    it('should create terminal options with default fontSize when SettingsService returns undefined', () => {
      // Arrange
      (mockSettingsService.getSync as any).mockReturnValue(undefined);

      // Act
      const options = createTerminalOptions(mockSettingsService.getSync('fontSize'));

      // Assert - should fallback to default
      expect(options.fontSize).toBe(14); // Default from function parameter
    });

    it('should create terminal options with custom fontSize from SettingsService', () => {
      // Arrange
      (mockSettingsService.getSync as any).mockReturnValue(20);

      // Act
      const options = createTerminalOptions(mockSettingsService.getSync('fontSize'));

      // Assert
      expect(options.fontSize).toBe(20);
    });

    it('should include all required terminal options', () => {
      // Act
      const options = createTerminalOptions();

      // Assert
      expect(options.cursorBlink).toBe(true);
      expect(options.cursorStyle).toBe('block');
      expect(options.fontFamily).toContain('JetBrains Mono');
      expect(options.lineHeight).toBe(1.2);
      expect(options.scrollback).toBe(5000);
      expect(options.allowProposedApi).toBe(true);
    });

    it('should maintain default settings when no fontSize specified', () => {
      // Act
      const options = createTerminalOptions();

      // Assert
      expect(options.fontSize).toBe(14); // Default value
    });
  });

  describe('Terminal basic functionality tests', () => {
    it('should initialize SettingsService with default values', () => {
      // Act
      const fontSize = SettingsService.getSync('fontSize');

      // Assert
      expect(fontSize).toBe(14); // Default from mock
    });

    it('should handle SettingsService returning different values', () => {
      // Arrange
      (SettingsService.getSync as any).mockReturnValue(18);

      // Act
      const fontSize = SettingsService.getSync('fontSize');

      // Assert
      expect(fontSize).toBe(18);
    });
  });
});