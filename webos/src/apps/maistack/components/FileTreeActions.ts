/**
 * FileTree action handlers — extracted to keep FileTree.svelte under 300 LOC.
 */
import type { EventBus } from '../../../ipc/types';
import {
  createFile,
  createFolder,
  deleteItem,
  renameItem,
  copyItem,
  pasteItem,
  copyPathToClipboard,
  setClipboard,
  getClipboard,
} from '../services/file-operations';

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function notify(bus: EventBus | undefined, title: string, message: string, type: 'info' | 'success' | 'error' = 'info'): void {
  bus?.emit('notification:show', { id: randomId(), title, message, type, duration: 3000 });
}

export async function handleCreateFile(
  dirPath: string,
  name: string,
  bus: EventBus | undefined,
  onRefresh: () => void
): Promise<boolean> {
  const result = await createFile(dirPath, name);
  if (result.ok) {
    notify(bus, 'File created', name, 'success');
    onRefresh();
    return true;
  }
  notify(bus, 'Create failed', result.error ?? 'Unknown error', 'error');
  return false;
}

export async function handleCreateFolder(
  dirPath: string,
  name: string,
  bus: EventBus | undefined,
  onRefresh: () => void
): Promise<boolean> {
  const result = await createFolder(dirPath, name);
  if (result.ok) {
    notify(bus, 'Folder created', name, 'success');
    onRefresh();
    return true;
  }
  notify(bus, 'Create failed', result.error ?? 'Unknown error', 'error');
  return false;
}

export async function handleDelete(
  path: string,
  bus: EventBus | undefined,
  onRefresh: () => void
): Promise<boolean> {
  const result = await deleteItem(path);
  if (result.ok) {
    notify(bus, 'Deleted', path.split('/').pop() ?? path, 'success');
    onRefresh();
    return true;
  }
  notify(bus, 'Delete failed', result.error ?? 'Unknown error', 'error');
  return false;
}

export async function handleRename(
  oldPath: string,
  newName: string,
  bus: EventBus | undefined,
  onRefresh: () => void
): Promise<boolean> {
  const result = await renameItem(oldPath, newName);
  if (result.ok) {
    notify(bus, 'Renamed', newName, 'success');
    onRefresh();
    return true;
  }
  notify(bus, 'Rename failed', result.error ?? 'Unknown error', 'error');
  return false;
}

export async function handleCopy(
  srcPath: string,
  destDir: string,
  bus: EventBus | undefined,
  onRefresh: () => void
): Promise<boolean> {
  const result = await copyItem(srcPath, destDir);
  if (result.ok) {
    notify(bus, 'Copied', srcPath.split('/').pop() ?? srcPath, 'success');
    onRefresh();
    return true;
  }
  notify(bus, 'Copy failed', result.error ?? 'Unknown error', 'error');
  return false;
}

export async function handlePaste(
  destDir: string,
  bus: EventBus | undefined,
  onRefresh: () => void
): Promise<boolean> {
  const result = await pasteItem(destDir);
  if (result.ok) {
    notify(bus, 'Pasted', '', 'success');
    onRefresh();
    return true;
  }
  notify(bus, 'Paste failed', result.error ?? 'Unknown error', 'error');
  return false;
}

export function handleCopyPath(path: string, bus: EventBus | undefined): void {
  copyPathToClipboard(path);
  notify(bus, 'Copied path', path, 'info');
}

export function handleCopyRelativePath(path: string, rootPath: string, bus: EventBus | undefined): void {
  const relative = path.startsWith(rootPath) ? path.slice(rootPath.length).replace(/^\//, '') : path;
  copyPathToClipboard(relative);
  notify(bus, 'Copied relative path', relative, 'info');
}

export function handleSetClipboard(path: string, operation: 'copy' | 'cut'): void {
  const name = path.split('/').pop() ?? path;
  setClipboard(path, name, operation);
}

export { getClipboard };
