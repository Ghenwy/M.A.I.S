// @vitest-environment node
/**
 * Flags MAIS_DISABLE_PTY y MAIS_ALLOW_PTY_FALLBACK (C7).
 * Llama a configureServer con un servidor simulado y un node-pty que falla
 * al cargar. No arranca Vite ni abre ninguna shell real.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Plugin } from 'vite';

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

async function hook(plugin: Plugin, server: ReturnType<typeof fakeServer>) {
  const fn = plugin.configureServer;
  if (typeof fn !== 'function') {
    throw new Error('configureServer no es una función');
  }
  return fn.call(plugin, server as never);
}

describe('vitePtyPlugin flags (node-pty no carga)', () => {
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

  it('MAIS_DISABLE_PTY=1 desactiva el plugin y no lanza', async () => {
    process.env.MAIS_DISABLE_PTY = '1';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { vitePtyPlugin } = await import('../vite-pty-plugin.ts');
    const plugin = vitePtyPlugin();
    const server = fakeServer();
    await expect(hook(plugin, server)).resolves.toBeUndefined();
    expect(server.httpServer.on).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith('[PTY] plugin desactivado (MAIS_DISABLE_PTY=1)');
  });

  it('MAIS_DISABLE_PTY=1 tiene prioridad sobre MAIS_ALLOW_PTY_FALLBACK=1', async () => {
    process.env.MAIS_DISABLE_PTY = '1';
    process.env.MAIS_ALLOW_PTY_FALLBACK = '1';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { vitePtyPlugin } = await import('../vite-pty-plugin.ts');
    const plugin = vitePtyPlugin();
    const server = fakeServer();
    await expect(hook(plugin, server)).resolves.toBeUndefined();
    expect(server.httpServer.on).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith('[PTY] plugin desactivado (MAIS_DISABLE_PTY=1)');
  });

  it('sin flags, configureServer lanza y no registra el upgrade', async () => {
    const { vitePtyPlugin } = await import('../vite-pty-plugin.ts');
    const plugin = vitePtyPlugin();
    const server = fakeServer();
    await expect(hook(plugin, server)).rejects.toThrow(/comprobación de arranque fallida/);
    expect(server.httpServer.on).not.toHaveBeenCalled();
  });

  it('MAIS_ALLOW_PTY_FALLBACK=1 no lanza, avisa y deja el WebSocket listo', async () => {
    process.env.MAIS_ALLOW_PTY_FALLBACK = '1';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { vitePtyPlugin } = await import('../vite-pty-plugin.ts');
    const plugin = vitePtyPlugin();
    const server = fakeServer();
    await expect(hook(plugin, server)).resolves.toBeUndefined();
    expect(server.httpServer.on).toHaveBeenCalledWith('upgrade', expect.any(Function));
    expect(warn.mock.calls.some((args) => String(args[0]).includes('MAIS_ALLOW_PTY_FALLBACK=1'))).toBe(true);
    expect(warn.mock.calls.some((args) => String(args[0]).includes('fallback'))).toBe(true);
  });
});
