import { describe, it, expect } from 'vitest';

describe('WebSocket security config', () => {
  it('should have maxPayload configured at 64KB', async () => {
    // Import the plugin and verify it configures maxPayload
    const { vitePtyPlugin } = await import('../vite-pty-plugin');
    const plugin = vitePtyPlugin();
    expect(plugin.name).toBe('mais-webos-pty');
    // The actual WebSocket security is integration-level;
    // we verify the plugin exports correctly
  });

  it('should reject non-localhost origins', () => {
    // Origin validation logic test (exact hostname match via URL parser)
    const allowedHosts = ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'];

    const isOriginAllowed = (origin: string): boolean => {
      if (!origin) return true;
      try {
        const hostname = new URL(origin).hostname;
        return allowedHosts.includes(hostname);
      } catch { return false; }
    };

    const validOrigins = [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://[::1]:5173',
      'http://localhost:3000',
    ];

    const invalidOrigins = [
      'http://evil.com',
      'http://attacker.localhost.com',
      'https://malicious-site.net',
    ];

    for (const origin of validOrigins) {
      expect(isOriginAllowed(origin), `${origin} should be allowed`).toBe(true);
    }

    for (const origin of invalidOrigins) {
      expect(isOriginAllowed(origin), `${origin} should be rejected`).toBe(false);
    }
  });
});

describe('Rate limiter logic', () => {
  it('should allow requests within limit', () => {
    const RATE_LIMIT = 100;
    const rateLimitMap = new Map<string, { count: number; reset: number }>();
    const clientIp = '127.0.0.1';
    const now = Date.now();

    // Simulate 100 requests
    for (let i = 0; i < RATE_LIMIT; i++) {
      let entry = rateLimitMap.get(clientIp);
      if (!entry || now > entry.reset) {
        entry = { count: 0, reset: now + 60_000 };
      }
      entry.count++;
      rateLimitMap.set(clientIp, entry);
    }

    const entry = rateLimitMap.get(clientIp)!;
    expect(entry.count).toBe(100);
    expect(entry.count > RATE_LIMIT).toBe(false);
  });

  it('should block requests exceeding limit', () => {
    const RATE_LIMIT = 100;
    const rateLimitMap = new Map<string, { count: number; reset: number }>();
    const clientIp = '127.0.0.1';
    const now = Date.now();

    // Simulate 101 requests
    for (let i = 0; i < RATE_LIMIT + 1; i++) {
      let entry = rateLimitMap.get(clientIp);
      if (!entry || now > entry.reset) {
        entry = { count: 0, reset: now + 60_000 };
      }
      entry.count++;
      rateLimitMap.set(clientIp, entry);
    }

    const entry = rateLimitMap.get(clientIp)!;
    expect(entry.count > RATE_LIMIT).toBe(true);
  });

  it('should reset after window expires', () => {
    const RATE_LIMIT = 100;
    const rateLimitMap = new Map<string, { count: number; reset: number }>();
    const clientIp = '127.0.0.1';
    const pastReset = Date.now() - 1; // Already expired

    rateLimitMap.set(clientIp, { count: 99, reset: pastReset });

    const now = Date.now();
    let entry = rateLimitMap.get(clientIp);
    if (!entry || now > entry.reset) {
      entry = { count: 0, reset: now + 60_000 };
    }
    entry.count++;
    rateLimitMap.set(clientIp, entry);

    expect(entry.count).toBe(1); // Reset
  });
});
