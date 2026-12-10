import type { StorageAdapter, FSResult, FSEntry } from './types';
import { fetchWithCsrf } from '../services/CsrfService';
import { optionalFileReadUrl } from '../services/FsReadUrl';

/**
 * VFS adapter that talks to the real server filesystem via /api/fs/* endpoints.
 * Used in dev mode when the Vite FS plugin is available.
 */
export class ServerAdapter implements StorageAdapter {

  async list(path: string): Promise<FSResult<FSEntry[]>> {
    try {
      const res = await fetch(`/api/fs/list?path=${encodeURIComponent(path)}`);
      return await res.json();
    } catch (err) {
      return { ok: false, error: { code: 'UNKNOWN', message: String(err), path } };
    }
  }

  async read(path: string): Promise<FSResult<Uint8Array>> {
    try {
      const res = await fetch(optionalFileReadUrl(path));
      const json = await res.json();
      if (!json.ok) return json;
      const bytes = new TextEncoder().encode(json.data);
      return { ok: true, data: bytes };
    } catch (err) {
      return { ok: false, error: { code: 'UNKNOWN', message: String(err), path } };
    }
  }

  async write(path: string, data: Uint8Array): Promise<FSResult<void>> {
    try {
      const content = new TextDecoder().decode(data);
      const res = await fetchWithCsrf('/api/fs/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, content }),
      });
      return await res.json();
    } catch (err) {
      return { ok: false, error: { code: 'UNKNOWN', message: String(err), path } };
    }
  }

  async delete(path: string): Promise<FSResult<void>> {
    try {
      const res = await fetchWithCsrf('/api/fs/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
      return await res.json();
    } catch (err) {
      return { ok: false, error: { code: 'UNKNOWN', message: String(err), path } };
    }
  }

  async exists(path: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/fs/exists?path=${encodeURIComponent(path)}`);
      const json = await res.json();
      return json.ok && json.data === true;
    } catch {
      return false;
    }
  }

  async stat(path: string): Promise<FSResult<FSEntry>> {
    try {
      const res = await fetch(`/api/fs/stat?path=${encodeURIComponent(path)}`);
      return await res.json();
    } catch (err) {
      return { ok: false, error: { code: 'UNKNOWN', message: String(err), path } };
    }
  }

  async mkdir(path: string): Promise<FSResult<void>> {
    try {
      const res = await fetchWithCsrf('/api/fs/mkdir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
      return await res.json();
    } catch (err) {
      return { ok: false, error: { code: 'UNKNOWN', message: String(err), path } };
    }
  }

  async probe(): Promise<boolean> {
    return ServerAdapter.isAvailable();
  }

  /**
   * Probe if the server API is available.
   */
  static async isAvailable(): Promise<boolean> {
    try {
      const res = await fetch('/api/system/info', { signal: AbortSignal.timeout(2000) });
      const json = await res.json();
      return json.ok === true;
    } catch {
      return false;
    }
  }
}
