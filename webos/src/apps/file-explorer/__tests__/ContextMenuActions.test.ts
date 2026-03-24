// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import {
  contextMenuOpen,
  contextMenuOpenWithEditor,
  contextMenuRename,
  contextMenuDelete,
  contextMenuCopyPath,
  contextMenuPin,
  contextMenuUnpin,
  type ContextMenuDeps,
} from '../ContextMenuActions';
import type { FSEntry, VirtualFileSystem } from '../../../vfs/types';
import type { EventBus } from '../../../ipc/types';

function makeMockVfs(): VirtualFileSystem {
  return {
    readText: vi.fn().mockResolvedValue({ ok: true, data: 'content' }),
    write: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
    mkdir: vi.fn().mockResolvedValue(undefined),
  } as unknown as VirtualFileSystem;
}

function makeMockBus(): EventBus {
  return { emit: vi.fn(), on: vi.fn(), off: vi.fn() } as unknown as EventBus;
}

function makeDeps(overrides?: Partial<ContextMenuDeps>): ContextMenuDeps {
  return {
    vfs: makeMockVfs(),
    bus: makeMockBus(),
    currentPath: '/home',
    loadDirectory: vi.fn(),
    openFile: vi.fn(),
    pinToQuickAccess: vi.fn(),
    unpinFromQuickAccess: vi.fn(),
    setError: vi.fn(),
    ...overrides,
  };
}

const dirEntry: FSEntry = { name: 'docs', path: '/home/docs', type: 'directory', size: 0, mtime: Date.now() };
const fileEntry: FSEntry = { name: 'readme.md', path: '/home/readme.md', type: 'file', size: 128, mtime: Date.now() };

describe('ContextMenuActions', () => {
  describe('contextMenuOpen', () => {
    it('should load directory for directory entries', () => {
      const deps = makeDeps();
      contextMenuOpen(dirEntry, deps);
      expect(deps.loadDirectory).toHaveBeenCalledWith('/home/docs', true);
    });

    it('should open file for file entries', () => {
      const deps = makeDeps();
      contextMenuOpen(fileEntry, deps);
      expect(deps.openFile).toHaveBeenCalledWith(fileEntry);
    });
  });

  describe('contextMenuOpenWithEditor', () => {
    it('should emit app:launch with text-editor', () => {
      const deps = makeDeps();
      contextMenuOpenWithEditor(fileEntry, deps);
      expect(deps.bus.emit).toHaveBeenCalledWith('app:launch', { appId: 'text-editor', filePath: '/home/readme.md' });
    });
  });

  describe('contextMenuRename', () => {
    it('should rename file via read+write+delete', async () => {
      const deps = makeDeps();
      contextMenuRename(fileEntry, 'notes.md', deps);
      await vi.waitFor(() => {
        expect(deps.vfs.readText).toHaveBeenCalledWith('/home/readme.md');
      });
      await vi.waitFor(() => {
        expect(deps.vfs.write).toHaveBeenCalledWith('/home/notes.md', 'content');
      });
    });

    it('should skip rename if newName is empty', () => {
      const deps = makeDeps();
      contextMenuRename(fileEntry, '', deps);
      expect(deps.vfs.readText).not.toHaveBeenCalled();
    });

    it('should skip rename if newName matches current', () => {
      const deps = makeDeps();
      contextMenuRename(fileEntry, 'readme.md', deps);
      expect(deps.vfs.readText).not.toHaveBeenCalled();
    });
  });

  describe('contextMenuDelete', () => {
    it('should call vfs.delete with recursive=true', async () => {
      const deps = makeDeps();
      contextMenuDelete(fileEntry, deps);
      await vi.waitFor(() => {
        expect(deps.vfs.delete).toHaveBeenCalledWith('/home/readme.md', true);
      });
    });

    it('should reload directory after deletion', async () => {
      const deps = makeDeps();
      contextMenuDelete(dirEntry, deps);
      await vi.waitFor(() => {
        expect(deps.loadDirectory).toHaveBeenCalledWith('/home', false);
      });
    });
  });

  describe('contextMenuCopyPath', () => {
    it('should emit notification with path', () => {
      const bus = makeMockBus();
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: vi.fn().mockResolvedValue(undefined) },
        writable: true,
        configurable: true,
      });
      const result = contextMenuCopyPath(fileEntry, bus);
      expect(result).toBe('/home/readme.md');
      expect(bus.emit).toHaveBeenCalledWith('notification:show', expect.objectContaining({ title: 'Path copied', message: '/home/readme.md', type: 'info' }));
    });
  });

  describe('contextMenuPin / contextMenuUnpin', () => {
    it('should call pinToQuickAccess', () => {
      const deps = makeDeps();
      contextMenuPin(dirEntry, deps);
      expect(deps.pinToQuickAccess).toHaveBeenCalledWith('/home/docs');
    });

    it('should call unpinFromQuickAccess', () => {
      const deps = makeDeps();
      contextMenuUnpin(dirEntry, deps);
      expect(deps.unpinFromQuickAccess).toHaveBeenCalledWith('/home/docs');
    });
  });
});
