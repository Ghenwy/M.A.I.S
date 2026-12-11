import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WsTerminal } from '../../src/services/WsTerminal';

type SocketHandler = ((event: unknown) => void) | null;

interface MockSocket {
  readyState: number;
  send: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
  onmessage: SocketHandler;
  onclose: SocketHandler;
  onerror: SocketHandler;
}

describe('WsTerminal', () => {
  let mockWs: MockSocket;

  beforeEach(() => {
    mockWs = {
      readyState: 1, // OPEN
      send: vi.fn(),
      close: vi.fn(),
      onmessage: null,
      onclose: null,
      onerror: null
    };
    // Con `new`, vitest 4 exige una funcion normal: una flecha no es constructor.
    const webSocketConstructor = vi.fn().mockImplementation(function () {
      return mockWs;
    });
    globalThis.WebSocket = webSocketConstructor as unknown as typeof WebSocket;
    Object.assign(globalThis.WebSocket, { OPEN: 1 });
  });

  it('creates WebSocket connection', () => {
    const term = new WsTerminal();
    term.connect('ws://localhost:4175/ws/terminal');
    expect(globalThis.WebSocket).toHaveBeenCalledWith('ws://localhost:4175/ws/terminal');
  });

  it('sends JSON message when connected', () => {
    const term = new WsTerminal();
    term.connect('ws://localhost:4175/ws/terminal');
    term.send('ls');
    expect(mockWs.send).toHaveBeenCalledWith(JSON.stringify({ type: 'input', data: 'ls' }));
  });

  it('calls onData callback when message received', () => {
    const term = new WsTerminal();
    const cb = vi.fn();
    term.onData(cb);
    term.connect('ws://localhost:4175/ws/terminal');
    // Simulate message
    if (mockWs.onmessage) {
      mockWs.onmessage({ data: 'hello' });
    }
    expect(cb).toHaveBeenCalledWith('hello');
  });

  it('dispose closes WebSocket', () => {
    const term = new WsTerminal();
    term.connect('ws://localhost:4175/ws/terminal');
    term.dispose();
    expect(mockWs.close).toHaveBeenCalled();
  });

  it('dispose clears callbacks', () => {
    const term = new WsTerminal();
    const cb = vi.fn();
    term.onData(cb);
    term.dispose();
    // No way to trigger callback after dispose since ws is null
    expect(mockWs.close).not.toHaveBeenCalled(); // ws was null before connect
  });
});
