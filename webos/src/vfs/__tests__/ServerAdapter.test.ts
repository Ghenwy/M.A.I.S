import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ServerAdapter } from '../ServerAdapter';
import * as CsrfService from '../../services/CsrfService';

function mockFetch(response: unknown, ok = true) {
  return vi.fn().mockResolvedValue({
    ok,
    json: vi.fn().mockResolvedValue(response),
  }) as unknown as typeof fetch;
}

function expectData<T>(value: T | undefined): T {
  expect(value).toBeDefined();
  return value as T;
}


describe('ServerAdapter', () => {
  let adapter: ServerAdapter;

  beforeEach(() => {
    adapter = new ServerAdapter();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('list', () => {
    it('should return parsed json from /api/fs/list', async () => {
      const payload = { ok: true, data: [] };
      vi.stubGlobal('fetch', mockFetch(payload));
      const result = await adapter.list('/some/path');
      expect(result).toEqual(payload);
      expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/fs/list'));
    });

    it('should return error result when fetch throws', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network fail')));
      const result = await adapter.list('/some/path');
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('UNKNOWN');
    });
  });

  describe('read', () => {
    it('should return Uint8Array on success', async () => {
      const payload = { ok: true, data: 'hello' };
      vi.stubGlobal('fetch', mockFetch(payload));
      const result = await adapter.read('/file.txt');
      expect(result.ok).toBe(true);
      // Use constructor check instead of toBeInstanceOf for Vitest compatibility
      expect(result.data).toBeTruthy();
      expect(result.data?.constructor.name).toBe('Uint8Array');
      expect(Array.from(expectData(result.data))).toEqual(Array.from(new TextEncoder().encode('hello')));
    });

    it('should return error result when json.ok is false', async () => {
      const payload = { ok: false, error: { code: 'NOT_FOUND', message: 'not found', path: '/file.txt' } };
      vi.stubGlobal('fetch', mockFetch(payload));
      const result = await adapter.read('/file.txt');
      expect(result.ok).toBe(false);
    });

    it('should return error result when fetch throws', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network fail')));
      const result = await adapter.read('/file.txt');
      expect(result.ok).toBe(false);
    });
  });

  describe('write', () => {
    it('should POST to /api/fs/write with json body', async () => {
      const payload = { ok: true };
      const fetchWithCsrfMock = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue(payload),
      });
      vi.spyOn(CsrfService, 'fetchWithCsrf').mockImplementation(fetchWithCsrfMock);
      const data = new TextEncoder().encode('content');
      const result = await adapter.write('/file.txt', data);
      expect(result.ok).toBe(true);
      const [url, opts] = fetchWithCsrfMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/fs/write');
      expect(opts.method).toBe('POST');
      expect(opts.headers).toMatchObject({ 'Content-Type': 'application/json' });
    });

    it('should return error result when fetch throws', async () => {
      vi.spyOn(CsrfService, 'fetchWithCsrf').mockRejectedValue(new Error('network fail'));
      const result = await adapter.write('/file.txt', new Uint8Array());
      expect(result.ok).toBe(false);
    });
  });

  describe('delete', () => {
    it('should POST to /api/fs/delete', async () => {
      const payload = { ok: true };
      const fetchWithCsrfMock = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue(payload),
      });
      vi.spyOn(CsrfService, 'fetchWithCsrf').mockImplementation(fetchWithCsrfMock);
      const result = await adapter.delete('/file.txt');
      expect(result.ok).toBe(true);
      const [url] = fetchWithCsrfMock.mock.calls[0] as [string];
      expect(url).toBe('/api/fs/delete');
    });

    it('should return error result when fetch throws', async () => {
      vi.spyOn(CsrfService, 'fetchWithCsrf').mockRejectedValue(new Error('network fail'));
      const result = await adapter.delete('/file.txt');
      expect(result.ok).toBe(false);
    });
  });

  describe('exists', () => {
    it('should return true when api responds ok true', async () => {
      vi.stubGlobal('fetch', mockFetch({ ok: true, data: true }));
      const exists = await adapter.exists('/file.txt');
      expect(exists).toBe(true);
    });

    it('should return false when api responds ok false', async () => {
      vi.stubGlobal('fetch', mockFetch({ ok: false }));
      const exists = await adapter.exists('/missing.txt');
      expect(exists).toBe(false);
    });

    it('should return false when fetch throws', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network fail')));
      const exists = await adapter.exists('/any');
      expect(exists).toBe(false);
    });
  });

  describe('stat', () => {
    it('should return parsed json from /api/fs/stat', async () => {
      const payload = { ok: true, data: { name: 'file.txt', path: '/file.txt', type: 'file', size: 10, mtime: 0 } };
      vi.stubGlobal('fetch', mockFetch(payload));
      const result = await adapter.stat('/file.txt');
      expect(result.ok).toBe(true);
      expect(result.data?.name).toBe('file.txt');
    });

    it('should return error result when fetch throws', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('fail')));
      const result = await adapter.stat('/file.txt');
      expect(result.ok).toBe(false);
    });
  });

  describe('mkdir', () => {
    it('should POST to /api/fs/mkdir', async () => {
      const fetchWithCsrfMock = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true }),
      });
      vi.spyOn(CsrfService, 'fetchWithCsrf').mockImplementation(fetchWithCsrfMock);
      const result = await adapter.mkdir('/new/dir');
      expect(result.ok).toBe(true);
      const [url] = fetchWithCsrfMock.mock.calls[0] as [string];
      expect(url).toBe('/api/fs/mkdir');
    });
  });

  describe('probe', () => {
    it('should return true when isAvailable returns true', async () => {
      vi.stubGlobal('fetch', mockFetch({ ok: true }));
      const available = await adapter.probe();
      expect(available).toBe(true);
    });

    it('should return false when fetch throws', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('fail')));
      const available = await adapter.probe();
      expect(available).toBe(false);
    });
  });

  describe('ServerAdapter.isAvailable (static)', () => {
    it('should return true when /api/system/info responds ok', async () => {
      vi.stubGlobal('fetch', mockFetch({ ok: true }));
      const result = await ServerAdapter.isAvailable();
      expect(result).toBe(true);
    });

    it('should return false when fetch throws', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('fail')));
      const result = await ServerAdapter.isAvailable();
      expect(result).toBe(false);
    });
  });
});
