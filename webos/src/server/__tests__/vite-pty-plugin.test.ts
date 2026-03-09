// @vitest-environment node
/**
 * Tests for vite-pty-plugin
 * Covers: Zod schema validation, plugin name, origin validation, invalid messages.
 */
import { describe, it, expect } from 'vitest';
import { z } from 'zod';

// ─── Zod schemas (mirrors plugin internals) ──────────────────────────────────

const inputMessageSchema = z.object({
  type: z.literal('input'),
  data: z.string().max(8192, 'input data too large'),
});

const resizeMessageSchema = z.object({
  type: z.literal('resize'),
  cols: z.number().int().min(1).max(1024),
  rows: z.number().int().min(1).max(512),
});

const wsMessageSchema = z.discriminatedUnion('type', [inputMessageSchema, resizeMessageSchema]);

// ─── inputMessageSchema ───────────────────────────────────────────────────────

describe('inputMessageSchema', () => {
  it('should accept valid input message', () => {
    const result = inputMessageSchema.safeParse({ type: 'input', data: 'ls -la\n' });
    expect(result.success).toBe(true);
  });

  it('should reject input with data exceeding 8192 bytes', () => {
    const result = inputMessageSchema.safeParse({ type: 'input', data: 'a'.repeat(8193) });
    expect(result.success).toBe(false);
    const messages = result.error?.issues?.map(i => i.message) ?? [];
    expect(messages.some(m => m.includes('input data too large'))).toBe(true);
  });

  it('should reject input without data field', () => {
    const result = inputMessageSchema.safeParse({ type: 'input' });
    expect(result.success).toBe(false);
  });

  it('should reject input with wrong type literal', () => {
    const result = inputMessageSchema.safeParse({ type: 'resize', data: 'hello' });
    expect(result.success).toBe(false);
  });
});

// ─── resizeMessageSchema ──────────────────────────────────────────────────────

describe('resizeMessageSchema', () => {
  it('should accept valid resize message', () => {
    const result = resizeMessageSchema.safeParse({ type: 'resize', cols: 80, rows: 24 });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.cols).toBe(80);
      expect(result.data.rows).toBe(24);
    }
  });

  it('should reject cols below minimum (0)', () => {
    const result = resizeMessageSchema.safeParse({ type: 'resize', cols: 0, rows: 24 });
    expect(result.success).toBe(false);
  });

  it('should reject cols above maximum (1025)', () => {
    const result = resizeMessageSchema.safeParse({ type: 'resize', cols: 1025, rows: 24 });
    expect(result.success).toBe(false);
  });

  it('should reject rows below minimum (0)', () => {
    const result = resizeMessageSchema.safeParse({ type: 'resize', cols: 80, rows: 0 });
    expect(result.success).toBe(false);
  });

  it('should reject rows above maximum (513)', () => {
    const result = resizeMessageSchema.safeParse({ type: 'resize', cols: 80, rows: 513 });
    expect(result.success).toBe(false);
  });

  it('should reject non-integer cols', () => {
    const result = resizeMessageSchema.safeParse({ type: 'resize', cols: 80.5, rows: 24 });
    expect(result.success).toBe(false);
  });
});

// ─── wsMessageSchema discriminated union ─────────────────────────────────────

describe('wsMessageSchema discriminated union', () => {
  it('should parse input variant', () => {
    const result = wsMessageSchema.safeParse({ type: 'input', data: 'hello' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.type).toBe('input');
  });

  it('should parse resize variant', () => {
    const result = wsMessageSchema.safeParse({ type: 'resize', cols: 120, rows: 40 });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.type).toBe('resize');
  });

  it('should reject unknown type', () => {
    const result = wsMessageSchema.safeParse({ type: 'unknown', data: 'x' });
    expect(result.success).toBe(false);
  });

  it('should reject completely invalid message shape', () => {
    const result = wsMessageSchema.safeParse({ notAType: true });
    expect(result.success).toBe(false);
  });

  it('should reject empty object', () => {
    const result = wsMessageSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});

// ─── Plugin export ────────────────────────────────────────────────────────────

describe('vitePtyPlugin', () => {
  it('should export vitePtyPlugin function', async () => {
    const mod = await import('../vite-pty-plugin');
    expect(typeof mod.vitePtyPlugin).toBe('function');
  });

  it('should return plugin with correct name property', async () => {
    const { vitePtyPlugin } = await import('../vite-pty-plugin');
    const plugin = vitePtyPlugin();
    expect(plugin.name).toBe('mais-webos-pty');
  });

  it('should have configureServer hook', async () => {
    const { vitePtyPlugin } = await import('../vite-pty-plugin');
    const plugin = vitePtyPlugin();
    expect(typeof plugin.configureServer).toBe('function');
  });
});

// ─── Origin validation ────────────────────────────────────────────────────────

describe('Origin validation', () => {
  const allowedHosts = ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'];

  function isOriginAllowed(origin: string): boolean {
    if (!origin) return true;
    try {
      const hostname = new URL(origin).hostname;
      return allowedHosts.includes(hostname);
    } catch { return false; }
  }

  it('should allow empty origin (same-origin requests)', () => {
    expect(isOriginAllowed('')).toBe(true);
  });

  it('should allow localhost origin', () => {
    expect(isOriginAllowed('http://localhost:5173')).toBe(true);
  });

  it('should allow 127.0.0.1 origin', () => {
    expect(isOriginAllowed('http://127.0.0.1:5173')).toBe(true);
  });

  it('should reject external origin', () => {
    expect(isOriginAllowed('http://evil.com')).toBe(false);
  });

  it('should reject origin with attacker subdomain', () => {
    expect(isOriginAllowed('http://attacker.localhost.com')).toBe(false);
  });
});
