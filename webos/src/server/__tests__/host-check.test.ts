// @vitest-environment node
/**
 * Filtro de Host del servidor de WebOS (fase 2 del backend propio). Mismas
 * reglas que el filtro de Vite 8 (host-validation-middleware 0.1.4).
 */
import { describe, expect, it, vi } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { isHostAllowed, rejectForeignHost } from '../host-check.ts';

describe('isHostAllowed', () => {
  it.each([
    '127.0.0.1:5173',
    '127.0.0.1',
    '10.0.0.7:80',
    '[::1]:5173',
    'localhost:5173',
    'app.localhost',
    'file://x',
    'chrome-extension://abc',
  ])('should allow %s', (host) => {
    expect(isHostAllowed(host, [])).toBe(true);
  });

  it.each([
    'evil.example',
    'evil.example:5173',
    'localhost.evil.example',
    '[::1',
    '[not-an-ip]:80',
    '127.0.0.1.nip.io',
  ])('should refuse %s', (host) => {
    expect(isHostAllowed(host, [])).toBe(false);
  });

  it('should allow a missing Host header (HTTP/1.0)', () => {
    expect(isHostAllowed(undefined, [])).toBe(true);
  });

  it('should allow the extra hosts, exact or with a leading dot for subdomains', () => {
    expect(isHostAllowed('webos.lan:5173', ['webos.lan'])).toBe(true);
    expect(isHostAllowed('a.webos.lan', ['.webos.lan'])).toBe(true);
    expect(isHostAllowed('webos.lan', ['.webos.lan'])).toBe(true);
    expect(isHostAllowed('a.webos.lan', ['webos.lan'])).toBe(false);
    expect(isHostAllowed('evilwebos.lan', ['.webos.lan'])).toBe(false);
  });
});

describe('rejectForeignHost', () => {
  function makeRes() {
    return { writeHead: vi.fn(), end: vi.fn() } as unknown as ServerResponse & { writeHead: ReturnType<typeof vi.fn>; end: ReturnType<typeof vi.fn> };
  }

  it('should answer 403 text/plain and return true for a foreign host', () => {
    const res = makeRes();
    const req = { headers: { host: 'evil.example:5173' } } as IncomingMessage;
    expect(rejectForeignHost(req, res, [])).toBe(true);
    expect(res.writeHead).toHaveBeenCalledWith(403, { 'Content-Type': 'text/plain' });
    expect(res.end).toHaveBeenCalledWith('Blocked request. This host ("evil.example") is not allowed.');
  });

  it('should leave the response untouched and return false for an allowed host', () => {
    const res = makeRes();
    const req = { headers: { host: '127.0.0.1:5173' } } as IncomingMessage;
    expect(rejectForeignHost(req, res, [])).toBe(false);
    expect(res.writeHead).not.toHaveBeenCalled();
    expect(res.end).not.toHaveBeenCalled();
  });
});
