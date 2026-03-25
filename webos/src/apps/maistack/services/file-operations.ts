/**
 * File operations API layer for MaiStack FileTree.
 * Wraps all mutating FS endpoints with CSRF protection.
 */
import { fetchWithCsrf } from '../../../services/CsrfService';

function pathJoin(dir: string, name: string): string {
  return dir.endsWith('/') ? dir + name : dir + '/' + name;
}

function pathDirname(p: string): string {
  const idx = p.lastIndexOf('/');
  return idx <= 0 ? '/' : p.slice(0, idx);
}

function pathBasename(p: string): string {
  const idx = p.lastIndexOf('/');
  return idx === -1 ? p : p.slice(idx + 1);
}

export interface OpResult {
  ok: boolean;
  error?: string;
}

interface ClipboardEntry {
  path: string;
  name: string;
  operation: 'copy' | 'cut';
}

let clipboard: ClipboardEntry | null = null;

async function postJson(url: string, body: Record<string, unknown>): Promise<OpResult> {
  try {
    const res = await fetchWithCsrf(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      return { ok: false, error: json?.error?.message ?? `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function createFile(dirPath: string, name: string): Promise<OpResult> {
  const fullPath = pathJoin(dirPath, name);
  return postJson('/api/fs/write', { path: fullPath, content: '' });
}

export async function createFolder(dirPath: string, name: string): Promise<OpResult> {
  const fullPath = pathJoin(dirPath, name);
  return postJson('/api/fs/mkdir', { path: fullPath });
}

export async function deleteItem(path: string): Promise<OpResult> {
  return postJson('/api/fs/delete', { path });
}

export async function renameItem(oldPath: string, newName: string): Promise<OpResult> {
  const dir = pathDirname(oldPath);
  const newPath = pathJoin(dir, newName);
  return postJson('/api/fs/rename', { oldPath, newPath });
}

export async function copyItem(srcPath: string, destDir: string): Promise<OpResult> {
  const name = pathBasename(srcPath);
  const destPath = pathJoin(destDir, name);
  return postJson('/api/fs/copy', { srcPath, destPath });
}

export async function pasteItem(destDir: string): Promise<OpResult> {
  const entry = clipboard;
  if (!entry) return { ok: false, error: 'Clipboard is empty' };

  const destPath = pathJoin(destDir, entry.name);
  if (entry.operation === 'copy') {
    return postJson('/api/fs/copy', { srcPath: entry.path, destPath });
  }
  // cut = rename (move)
  const result = await postJson('/api/fs/rename', { oldPath: entry.path, newPath: destPath });
  if (result.ok) clipboard = null;
  return result;
}

export function copyPathToClipboard(path: string): void {
  navigator.clipboard.writeText(path).catch((error) => {
    console.warn('[file-operations] Failed to copy path to clipboard', error);
  });
}

export function setClipboard(path: string, name: string, operation: 'copy' | 'cut'): void {
  clipboard = { path, name, operation };
}

export function getClipboard(): ClipboardEntry | null {
  return clipboard;
}

export function clearClipboard(): void {
  clipboard = null;
}
