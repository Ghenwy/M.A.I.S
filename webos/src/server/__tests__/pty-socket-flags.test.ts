// @vitest-environment node
/**
 * Flags MAIS_DISABLE_PTY y MAIS_ALLOW_PTY_FALLBACK (C7).
 * Llama a attachPtyWebSocket con un servidor simulado y un node-pty que falla
 * al cargar. No abre ninguna shell real.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('node-pty', () => {
  throw new Error('node-pty simulated load failure');
});

function fakeServer() {
  return {
    httpServer: {
      on: vi.fn(),
    },
  };
}

async function hook(server: ReturnType<typeof fakeServer>) {
  const { attachPtyWebSocket } = await import('../pty-socket.ts');
  return attachPtyWebSocket(server.httpServer as never);
}

describe('attachPtyWebSocket flags (node-pty no carga)', () => {
  const previousDisable = process.env.MAIS_DISABLE_PTY;
  const previousFallback = process.env.MAIS_ALLOW_PTY_FALLBACK;

  beforeEach(() => {
    delete process.env.MAIS_DISABLE_PTY;
    delete process.env.MAIS_ALLOW_PTY_FALLBACK;
  });

  afterEach(() => {
    if (previousDisable === undefined) delete process.env.MAIS_DISABLE_PTY;
    else process.env.MAIS_DISABLE_PTY = previousDisable;
    if (previousFallback === undefined) delete process.env.MAIS_ALLOW_PTY_FALLBACK;
    else process.env.MAIS_ALLOW_PTY_FALLBACK = previousFallback;
    vi.restoreAllMocks();
  });

  it('MAIS_DISABLE_PTY=1 desactiva el terminal y no lanza', async () => {
    process.env.MAIS_DISABLE_PTY = '1';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const server = fakeServer();
    await expect(hook(server)).resolves.toBeNull();
    expect(server.httpServer.on).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith('[PTY] plugin desactivado (MAIS_DISABLE_PTY=1)');
  });

  it('MAIS_DISABLE_PTY=1 tiene prioridad sobre MAIS_ALLOW_PTY_FALLBACK=1', async () => {
    process.env.MAIS_DISABLE_PTY = '1';
    process.env.MAIS_ALLOW_PTY_FALLBACK = '1';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const server = fakeServer();
    await expect(hook(server)).resolves.toBeNull();
    expect(server.httpServer.on).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith('[PTY] plugin desactivado (MAIS_DISABLE_PTY=1)');
  });

  it('sin flags, attachPtyWebSocket lanza y no registra el upgrade', async () => {
    const server = fakeServer();
    await expect(hook(server)).rejects.toThrow(/comprobación de arranque fallida/);
    expect(server.httpServer.on).not.toHaveBeenCalled();
  });

  it('MAIS_ALLOW_PTY_FALLBACK=1 no lanza, avisa y deja el WebSocket listo', async () => {
    process.env.MAIS_ALLOW_PTY_FALLBACK = '1';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const server = fakeServer();
    await expect(hook(server)).resolves.not.toBeNull();
    expect(server.httpServer.on).toHaveBeenCalledWith('upgrade', expect.any(Function));
    expect(warn.mock.calls.some((args) => String(args[0]).includes('MAIS_ALLOW_PTY_FALLBACK=1'))).toBe(true);
    expect(warn.mock.calls.some((args) => String(args[0]).includes('fallback'))).toBe(true);
  });
});
