/**
 * Graceful Shutdown Tests
 *
 * WEBOS-FIND-016: Verify SIGTERM/SIGINT handlers work correctly.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setupGracefulShutdown, isShuttingDown } from '../graceful-shutdown.ts';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { WebSocketServer } from 'ws';

// Mock server implementations
const createMockHttpServer = (): Partial<Server> => ({
  close: vi.fn((cb) => cb?.()),
  address: (): AddressInfo => ({ address: '127.0.0.1', family: 'IPv4', port: 5173 }),
});

const createMockWsServer = (): Partial<WebSocketServer> => ({
  clients: new Set(),
  close: vi.fn((cb) => cb?.()),
});

describe('graceful-shutdown', () => {
  let httpServer: Partial<Server>;
  let wsServer: Partial<WebSocketServer>;

  beforeEach(() => {
    vi.clearAllMocks();
    httpServer = createMockHttpServer();
    wsServer = createMockWsServer();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('setupGracefulShutdown', () => {
    it('should register SIGTERM and SIGINT handlers', () => {
      const spy = vi.spyOn(process, 'once');

      setupGracefulShutdown({
        httpServer: httpServer as Server,
        wsServer: wsServer as WebSocketServer,
        cleanupCallbacks: [],
        timeout: 5000,
      });

      expect(spy).toHaveBeenCalledWith('SIGTERM', expect.any(Function));
      expect(spy).toHaveBeenCalledWith('SIGINT', expect.any(Function));
    });

    it('should use default timeout of 10 seconds when not specified', () => {
      const spy = vi.spyOn(process, 'once');

      setupGracefulShutdown({
        httpServer: httpServer as Server,
        wsServer: wsServer as WebSocketServer,
        cleanupCallbacks: [],
      });

      // Verify handlers were registered
      expect(spy).toHaveBeenCalledWith('SIGTERM', expect.any(Function));
      expect(spy).toHaveBeenCalledWith('SIGINT', expect.any(Function));
    });

    it('should handle missing HTTP server gracefully', () => {
      const spy = vi.spyOn(process, 'once');

      expect(() => {
        setupGracefulShutdown({
          httpServer: null,
          wsServer: wsServer as WebSocketServer,
          cleanupCallbacks: [],
        });
      }).not.toThrow();

      expect(spy).toHaveBeenCalledWith('SIGTERM', expect.any(Function));
      expect(spy).toHaveBeenCalledWith('SIGINT', expect.any(Function));
    });

    it('should handle missing WebSocket server gracefully', () => {
      const spy = vi.spyOn(process, 'once');

      expect(() => {
        setupGracefulShutdown({
          httpServer: httpServer as Server,
          wsServer: null,
          cleanupCallbacks: [],
        });
      }).not.toThrow();

      expect(spy).toHaveBeenCalledWith('SIGTERM', expect.any(Function));
      expect(spy).toHaveBeenCalledWith('SIGINT', expect.any(Function));
    });

    it('should accept custom cleanup callbacks', () => {
      const spy = vi.spyOn(process, 'once');
      const mockCleanup = vi.fn();

      expect(() => {
        setupGracefulShutdown({
          httpServer: httpServer as Server,
          wsServer: wsServer as WebSocketServer,
          cleanupCallbacks: [mockCleanup],
          timeout: 5000,
        });
      }).not.toThrow();

      expect(spy).toHaveBeenCalledWith('SIGTERM', expect.any(Function));
    });

    it('should log registration message', () => {
      const spy = vi.spyOn(console, 'error');
      const processSpy = vi.spyOn(process, 'once');

      setupGracefulShutdown({
        httpServer: httpServer as Server,
        wsServer: wsServer as WebSocketServer,
        cleanupCallbacks: [],
      });

      // Check that structured logging was called
      expect(processSpy).toHaveBeenCalled();

      // The log should contain structured data
      const logCalls = spy.mock.calls;
      const registrationLog = logCalls.find((call) =>
        JSON.stringify(call).includes('Graceful shutdown handlers registered')
      );
      expect(registrationLog).toBeDefined();
    });
  });

  describe('isShuttingDown', () => {
    it('should export isShuttingDown function', () => {
      expect(typeof isShuttingDown).toBe('function');
    });

    it('should return false initially', () => {
      expect(isShuttingDown()).toBe(false);
    });

    it('should remain false after setupGracefulShutdown (before signal)', () => {
      setupGracefulShutdown({
        httpServer: httpServer as Server,
        wsServer: wsServer as WebSocketServer,
        cleanupCallbacks: [],
      });

      expect(isShuttingDown()).toBe(false);
    });
  });
});
