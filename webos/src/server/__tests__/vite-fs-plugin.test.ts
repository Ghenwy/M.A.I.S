import { describe, it, expect } from 'vitest';

describe('CORS configuration', () => {
  it('should match localhost origins', () => {
    const allowedOrigins = ['http://localhost', 'http://127.0.0.1', 'http://[::1]'];

    const testCases = [
      { origin: 'http://localhost:5173', expected: 'http://localhost' },
      { origin: 'http://127.0.0.1:3000', expected: 'http://127.0.0.1' },
      { origin: 'http://[::1]:5173', expected: 'http://[::1]' },
      { origin: 'http://evil.com', expected: undefined },
      { origin: '', expected: undefined },
    ];

    for (const { origin, expected } of testCases) {
      const matched = allowedOrigins.find(o => origin.startsWith(o));
      expect(matched).toBe(expected);
    }
  });

  it('should default to localhost:5173 when no origin match', () => {
    const allowedOrigins = ['http://localhost', 'http://127.0.0.1', 'http://[::1]'];
    const origin = 'http://evil.com';
    const matchedOrigin = allowedOrigins.find(o => origin.startsWith(o));
    const result = matchedOrigin || 'http://localhost:5173';
    expect(result).toBe('http://localhost:5173');
  });
});

describe('Filesystem plugin', () => {
  it('should export viteFilesystemPlugin', async () => {
    const mod = await import('../vite-fs-plugin');
    expect(typeof mod.viteFilesystemPlugin).toBe('function');
    const plugin = mod.viteFilesystemPlugin();
    expect(plugin.name).toBe('mais-webos-fs-api');
  });
});
