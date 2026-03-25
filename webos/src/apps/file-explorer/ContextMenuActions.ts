import type { VirtualFileSystem, FSEntry } from '../../vfs/types';
import type { EventBus } from '../../ipc/types';

export interface ContextMenuDeps {
  vfs: VirtualFileSystem;
  bus: EventBus;
  currentPath: string;
  loadDirectory: (path: string, pushHistory: boolean) => void;
  openFile: (entry: FSEntry) => void;
  pinToQuickAccess: (path: string) => void;
  unpinFromQuickAccess: (path: string) => void;
  setError: (msg: string) => void;
}

export function contextMenuOpen(entry: FSEntry, deps: ContextMenuDeps): void {
  if (entry.type === 'directory') {
    deps.loadDirectory(entry.path, true);
  } else {
    deps.openFile(entry);
  }
}

export function contextMenuOpenWithEditor(entry: FSEntry, deps: ContextMenuDeps): void {
  deps.bus.emit('app:launch', { appId: 'text-editor', filePath: entry.path });
}

export function contextMenuRename(entry: FSEntry, newName: string, deps: ContextMenuDeps): void {
  if (!newName || newName === entry.name) return;
  const parentPath = entry.path.slice(0, entry.path.lastIndexOf('/')) || '/';
  const newPath = `${parentPath}/${newName}`.replace(/\/+/g, '/');

  if (entry.type === 'file') {
    deps.vfs.readText(entry.path).then(result => {
      if (result.ok) {
        deps.vfs.write(newPath, result.data || '').then(() => {
          deps.vfs.delete(entry.path, false).then(() => deps.loadDirectory(deps.currentPath, false));
        }).catch(() => deps.setError('Failed to rename file'));
      }
    }).catch(() => deps.setError('Failed to read file for rename'));
  } else {
    deps.vfs.mkdir(newPath).then(() => {
      deps.vfs.delete(entry.path, false).then(() => deps.loadDirectory(deps.currentPath, false));
    }).catch(() => deps.setError('Failed to rename folder'));
  }
}

export function contextMenuDelete(entry: FSEntry, deps: ContextMenuDeps): void {
  deps.vfs.delete(entry.path, true)
    .then(() => deps.loadDirectory(deps.currentPath, false))
    .catch(() => deps.setError('Failed to delete item'));
}

export function contextMenuCopyPath(entry: FSEntry, bus: EventBus): string {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(entry.path).catch((error) => {
      console.warn('[ContextMenuActions] Failed to copy path to clipboard', error);
    });
  }
  bus.emit('notification:show', { id: `copy-${Date.now()}`, title: 'Path copied', message: entry.path, type: 'info' });
  return entry.path;
}

export function contextMenuPin(entry: FSEntry, deps: ContextMenuDeps): void {
  deps.pinToQuickAccess(entry.path);
}

export function contextMenuUnpin(entry: FSEntry, deps: ContextMenuDeps): void {
  deps.unpinFromQuickAccess(entry.path);
}
