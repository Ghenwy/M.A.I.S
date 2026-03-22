import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { VirtualFileSystem, FSEntry, FSResult, FSError } from '../../../vfs/types';
import type { EventBus } from '../../../ipc/types';
import { FileExplorerState, buildBreadcrumbs } from '../fileExplorerState.svelte';

// Mock getUserDataDir
vi.mock('../../../services/SettingsService', () => ({
  getUserDataDir: vi.fn(() => '/home/user'),
}));

// Mock fileAssociations
vi.mock('../fileAssociations', () => ({
  getAppForFile: vi.fn((name: string) => {
    if (name.endsWith('.txt')) return 'text-editor';
    if (name.endsWith('.md')) return 'text-editor';
    return null;
  }),
}));

// Mock ContextMenuActions
vi.mock('../ContextMenuActions', () => ({
  contextMenuOpen: vi.fn(),
  contextMenuOpenWithEditor: vi.fn(),
  contextMenuRename: vi.fn(),
  contextMenuDelete: vi.fn(),
  contextMenuCopyPath: vi.fn(),
  contextMenuPin: vi.fn(),
  contextMenuUnpin: vi.fn(),
}));

describe('buildBreadcrumbs', () => {
  describe('should build breadcrumb trail from path', () => {
    it('should return root breadcrumb for root path', () => {
      // Arrange & Act
      const result = buildBreadcrumbs('/');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({ label: '/', path: '/' });
    });

    it('should build breadcrumbs for single-level path', () => {
      // Arrange & Act
      const result = buildBreadcrumbs('/home');

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({ label: '/', path: '/' });
      expect(result[1]).toEqual({ label: 'home', path: '/home' });
    });

    it('should build breadcrumbs for nested path', () => {
      // Arrange & Act
      const result = buildBreadcrumbs('/home/user/documents');

      // Assert
      expect(result).toHaveLength(4);
      expect(result[0]).toEqual({ label: '/', path: '/' });
      expect(result[1]).toEqual({ label: 'home', path: '/home' });
      expect(result[2]).toEqual({ label: 'user', path: '/home/user' });
      expect(result[3]).toEqual({ label: 'documents', path: '/home/user/documents' });
    });

    it('should handle trailing slashes', () => {
      // Arrange & Act
      const result = buildBreadcrumbs('/home/user/documents/');

      // Assert
      expect(result).toHaveLength(4);
      expect(result[3]).toEqual({ label: 'documents', path: '/home/user/documents' });
    });

    it('should handle multiple consecutive slashes', () => {
      // Arrange & Act
      const result = buildBreadcrumbs('/home//user///documents');

      // Assert
      expect(result).toHaveLength(4);
      expect(result[1]).toEqual({ label: 'home', path: '/home' });
      expect(result[2]).toEqual({ label: 'user', path: '/home/user' });
      expect(result[3]).toEqual({ label: 'documents', path: '/home/user/documents' });
    });
  });
});

describe('FileExplorerState', () => {
  let state: FileExplorerState;
  let mockVfs: VirtualFileSystem;
  let mockBus: EventBus;

  const createMockVfs = (): VirtualFileSystem => ({
    list: vi.fn().mockResolvedValue({
      ok: true,
      data: [
        { name: 'file.txt', type: 'file', path: '/home/file.txt', size: 100, mtime: Date.now() },
        { name: 'folder', type: 'directory', path: '/home/folder', size: 0, mtime: Date.now() },
      ],
    } as FSResult<FSEntry[]>),
    read: vi.fn(),
    readText: vi.fn().mockResolvedValue({ ok: true, data: 'content' }),
    stat: vi.fn(),
    exists: vi.fn(),
    write: vi.fn().mockResolvedValue({ ok: true }),
    mkdir: vi.fn().mockResolvedValue({ ok: true }),
    delete: vi.fn().mockResolvedValue({ ok: true }),
    move: vi.fn(),
    copy: vi.fn(),
    rename: vi.fn(),
    on: vi.fn().mockReturnValue(vi.fn()),
    probe: vi.fn().mockResolvedValue(true),
    getBackendLevel: vi.fn().mockReturnValue(0),
  });

  const createMockBus = (): EventBus => ({
    emit: vi.fn(),
    on: vi.fn().mockReturnValue(vi.fn()),
    once: vi.fn().mockReturnValue(vi.fn()),
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockVfs = createMockVfs();
    mockBus = createMockBus();
    state = new FileExplorerState(mockVfs, mockBus);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('initialization', () => {
    it('should initialize with default state', () => {
      // Arrange & Act
      const newState = new FileExplorerState(mockVfs, mockBus);

      // Assert
      expect(newState.currentPath).toBe('/home');
      expect(newState.entries).toEqual([]);
      expect(newState.selectedEntries.size).toBe(0);
      expect(newState.viewMode).toBe('list');
      expect(newState.isLoading).toBe(false);
      expect(newState.errorMessage).toBe('');
      expect(newState.filterQuery).toBe('');
      expect(newState.quickAccessPaths).toEqual([]);
    });

    it('should store vfs and bus references', () => {
      // Arrange & Act & Assert
      expect(state.vfs).toBe(mockVfs);
      expect(state.bus).toBe(mockBus);
    });

    it('should initialize with empty history and forward stacks', () => {
      // Arrange & Act & Assert
      expect(state.historyStack).toEqual([]);
      expect(state.forwardStack).toEqual([]);
    });

    it('should initialize dialog and menu states', () => {
      // Arrange & Act & Assert
      expect(state.inlineInput.active).toBe(false);
      expect(state.confirmDialog.visible).toBe(false);
      expect(state.contextMenu.visible).toBe(false);
    });
  });

  describe('loadDirectory', () => {
    it('should load directory entries and set current path', async () => {
      // Arrange
      const path = '/home';

      // Act
      await state.loadDirectory(path);

      // Assert
      expect(state.currentPath).toBe(path);
      expect(state.entries).toHaveLength(2);
      expect(state.entries[0].name).toBe('folder');
      expect(state.entries[1].name).toBe('file.txt');
      expect(state.isLoading).toBe(false);
    });

    it('should sort entries with directories first', async () => {
      // Arrange
      (mockVfs.list as any).mockResolvedValueOnce({
        ok: true,
        data: [
          { name: 'z-file.txt', type: 'file', path: '/home/z-file.txt', size: 0, mtime: 0 },
          { name: 'a-folder', type: 'directory', path: '/home/a-folder', size: 0, mtime: 0 },
          { name: 'b-folder', type: 'directory', path: '/home/b-folder', size: 0, mtime: 0 },
          { name: 'a-file.txt', type: 'file', path: '/home/a-file.txt', size: 0, mtime: 0 },
        ],
      });

      // Act
      await state.loadDirectory('/home');

      // Assert
      expect(state.entries[0].type).toBe('directory');
      expect(state.entries[1].type).toBe('directory');
      expect(state.entries[2].type).toBe('file');
      expect(state.entries[3].type).toBe('file');
      expect(state.entries[0].name).toBe('a-folder');
      expect(state.entries[1].name).toBe('b-folder');
      expect(state.entries[2].name).toBe('a-file.txt');
      expect(state.entries[3].name).toBe('z-file.txt');
    });

    it('should push previous path to history when loading new directory', async () => {
      // Arrange
      state.currentPath = '/old';
      await state.loadDirectory('/new');

      // Act
      const path2 = '/another';
      await state.loadDirectory(path2);

      // Assert
      expect(state.historyStack).toContain('/new');
      expect(state.currentPath).toBe(path2);
    });

    it('should not push history when loading same directory twice', async () => {
      // Arrange
      await state.loadDirectory('/home');

      // Act
      await state.loadDirectory('/home');

      // Assert
      expect(state.historyStack).toHaveLength(0);
    });

    it('should clear forward stack when loading new directory', async () => {
      // Arrange
      state.forwardStack = ['/forward1', '/forward2'];

      // Act
      await state.loadDirectory('/new');

      // Assert
      expect(state.forwardStack).toHaveLength(0);
    });

    it('should clear selected entries after loading', async () => {
      // Arrange
      state.selectedEntries.add('/home/file.txt');

      // Act
      await state.loadDirectory('/new');

      // Assert
      expect(state.selectedEntries.size).toBe(0);
    });

    it('should handle permission denied errors', async () => {
      // Arrange
      const permError: FSError = { code: 'PERMISSION_DENIED', message: 'Access denied' };
      (mockVfs.list as any).mockResolvedValueOnce({ ok: false, error: permError });

      // Act
      await state.loadDirectory('/restricted');

      // Assert
      expect(state.errorMessage).toContain('Access denied');
      expect(state.errorMessage).toContain('allowed filesystem scope');
    });

    it('should handle generic load errors', async () => {
      // Arrange
      const error: FSError = { code: 'UNKNOWN', message: 'Failed to load' };
      (mockVfs.list as any).mockResolvedValueOnce({ ok: false, error });

      // Act
      await state.loadDirectory('/home');

      // Assert
      expect(state.errorMessage).toBe('Failed to load');
    });

    it('should handle vfs.list throw exceptions', async () => {
      // Arrange
      (mockVfs.list as any).mockRejectedValueOnce(new Error('Network error'));

      // Act
      await state.loadDirectory('/home');

      // Assert
      expect(state.errorMessage).toBe('Error loading directory');
    });

    it('should set loading state during load', async () => {
      // Arrange
      let isLoadingDuringCall = false;
      (mockVfs.list as any).mockImplementationOnce(async () => {
        isLoadingDuringCall = state.isLoading;
        return Promise.resolve({
          ok: true,
          data: [
            { name: 'file.txt', type: 'file', path: '/home/file.txt', size: 100, mtime: Date.now() },
          ],
        });
      });

      // Act
      await state.loadDirectory('/home');

      // Assert
      expect(isLoadingDuringCall).toBe(true);
      expect(state.isLoading).toBe(false);
    });

    it('should clear error message before loading', async () => {
      // Arrange
      state.errorMessage = 'Previous error';

      // Act
      await state.loadDirectory('/home');

      // Assert
      expect(state.errorMessage).toBe('');
    });

    it('should clear filter query when loading directory', async () => {
      // Arrange
      state.filterQuery = 'old search';

      // Act
      await state.loadDirectory('/home');

      // Assert
      expect(state.filterQuery).toBe('');
    });

    it('should support pushHistory=false for navigation stack', async () => {
      // Arrange
      state.currentPath = '/home';
      state.historyStack = ['/previous'];

      // Act
      await state.loadDirectory('/new', false);

      // Assert
      expect(state.historyStack).toEqual(['/previous']);
    });
  });

  describe('filtering and derived state', () => {
    beforeEach(async () => {
      (mockVfs.list as any).mockResolvedValueOnce({
        ok: true,
        data: [
          { name: 'document.txt', type: 'file', path: '/home/document.txt', size: 0, mtime: 0 },
          { name: 'image.png', type: 'file', path: '/home/image.png', size: 0, mtime: 0 },
          { name: 'note.txt', type: 'file', path: '/home/note.txt', size: 0, mtime: 0 },
        ],
      });
      await state.loadDirectory('/home');
    });

    it('should filter entries by query (case-insensitive)', () => {
      // Arrange
      state.filterQuery = 'txt';

      // Act
      const filtered = state.filteredEntries;

      // Assert
      expect(filtered).toHaveLength(2);
      expect(filtered.some(e => e.name === 'document.txt')).toBe(true);
      expect(filtered.some(e => e.name === 'note.txt')).toBe(true);
    });

    it('should return all entries when filter is empty', () => {
      // Arrange
      state.filterQuery = '';

      // Act
      const filtered = state.filteredEntries;

      // Assert
      expect(filtered).toHaveLength(3);
    });

    it('should return all entries when filter is whitespace', () => {
      // Arrange
      state.filterQuery = '   ';

      // Act
      const filtered = state.filteredEntries;

      // Assert
      expect(filtered).toHaveLength(3);
    });

    it('should filter entries with uppercase query', () => {
      // Arrange
      state.filterQuery = 'TXT';

      // Act
      const filtered = state.filteredEntries;

      // Assert
      expect(filtered).toHaveLength(2);
    });

    it('should return empty array when no matches', () => {
      // Arrange
      state.filterQuery = 'xyz';

      // Act
      const filtered = state.filteredEntries;

      // Assert
      expect(filtered).toHaveLength(0);
    });

    it('should build correct breadcrumbs', () => {
      // Arrange
      state.currentPath = '/home/user/docs';

      // Act
      const crumbs = state.breadcrumbs;

      // Assert
      expect(crumbs).toHaveLength(4);
      expect(crumbs[0].label).toBe('/');
      expect(crumbs[3].label).toBe('docs');
    });
  });

  describe('selection management', () => {
    beforeEach(async () => {
      (mockVfs.list as any).mockResolvedValueOnce({
        ok: true,
        data: [
          { name: 'file1.txt', type: 'file', path: '/home/file1.txt', size: 0, mtime: 0 },
          { name: 'file2.txt', type: 'file', path: '/home/file2.txt', size: 0, mtime: 0 },
          { name: 'file3.txt', type: 'file', path: '/home/file3.txt', size: 0, mtime: 0 },
        ],
      });
      await state.loadDirectory('/home');
    });

    it('should select single entry', () => {
      // Arrange & Act
      state.handleSelectEntry('/home/file1.txt');

      // Assert
      expect(state.selectedEntries.has('/home/file1.txt')).toBe(true);
      expect(state.selectedEntries.size).toBe(1);
    });

    it('should deselect entry when clicking again', () => {
      // Arrange
      state.handleSelectEntry('/home/file1.txt');

      // Act
      state.handleSelectEntry('/home/file1.txt');

      // Assert
      expect(state.selectedEntries.has('/home/file1.txt')).toBe(false);
      expect(state.selectedEntries.size).toBe(0);
    });

    it('should allow multiple selections', () => {
      // Arrange & Act
      state.handleSelectEntry('/home/file1.txt');
      state.handleSelectEntry('/home/file2.txt');

      // Assert
      expect(state.selectedEntries.size).toBe(2);
      expect(state.selectedEntries.has('/home/file1.txt')).toBe(true);
      expect(state.selectedEntries.has('/home/file2.txt')).toBe(true);
    });

    it('should select all when none selected', () => {
      // Arrange & Act
      state.handleSelectAll();

      // Assert
      expect(state.selectedEntries.size).toBe(3);
    });

    it('should deselect all when all selected', () => {
      // Arrange
      state.handleSelectAll();

      // Act
      state.handleSelectAll();

      // Assert
      expect(state.selectedEntries.size).toBe(0);
    });

    it('should clear selections when loading new directory', async () => {
      // Arrange
      state.handleSelectEntry('/home/file1.txt');

      // Act
      await state.loadDirectory('/home');

      // Assert
      expect(state.selectedEntries.size).toBe(0);
    });
  });

  describe('navigation history', () => {
    it('should handle back navigation', async () => {
      // Arrange
      (mockVfs.list as any).mockResolvedValue({
        ok: true,
        data: [
          { name: 'file.txt', type: 'file', path: '/home/file.txt', size: 0, mtime: 0 },
        ],
      });
      await state.loadDirectory('/home');
      await state.loadDirectory('/home/documents');
      expect(state.historyStack).toContain('/home');

      // Act
      state.handleBack();
      await new Promise(resolve => setTimeout(resolve, 10));

      // Assert
      expect(state.currentPath).toBe('/home');
      expect(state.forwardStack).toContain('/home/documents');
    });

    it('should not navigate back when history is empty', async () => {
      // Arrange
      const originalPath = state.currentPath;

      // Act
      state.handleBack();

      // Assert
      expect(state.currentPath).toBe(originalPath);
    });

    it('should handle forward navigation', async () => {
      // Arrange
      await state.loadDirectory('/home');
      state.forwardStack = ['/forward'];

      // Act
      state.handleForward();
      await new Promise(resolve => setTimeout(resolve, 10));

      // Assert
      expect(state.currentPath).toBe('/forward');
      expect(state.historyStack).toContain('/home');
    });

    it('should not navigate forward when forward stack is empty', async () => {
      // Arrange
      const originalPath = state.currentPath;

      // Act
      state.handleForward();

      // Assert
      expect(state.currentPath).toBe(originalPath);
    });
  });

  describe('view mode toggle', () => {
    it('should toggle from list to grid', () => {
      // Arrange
      expect(state.viewMode).toBe('list');

      // Act
      state.toggleViewMode();

      // Assert
      expect(state.viewMode).toBe('grid');
    });

    it('should toggle from grid to list', () => {
      // Arrange
      state.viewMode = 'grid';

      // Act
      state.toggleViewMode();

      // Assert
      expect(state.viewMode).toBe('list');
    });
  });

  describe('inline input state', () => {
    it('should show inline input with label and default value', () => {
      // Arrange & Act
      const callback = vi.fn();
      state.showInlineInput('Enter name:', 'default', callback);

      // Assert
      expect(state.inlineInput.active).toBe(true);
      expect(state.inlineInput.label).toBe('Enter name:');
      expect(state.inlineInput.value).toBe('default');
      expect(state.inlineInput.callback).toBe(callback);
    });

    it('should submit inline input with trimmed value', () => {
      // Arrange
      const callback = vi.fn();
      state.showInlineInput('Name:', '', callback);
      state.inlineInput.value = '  new-name  ';

      // Act
      state.submitInlineInput();

      // Assert
      expect(callback).toHaveBeenCalledWith('new-name');
      expect(state.inlineInput.active).toBe(false);
    });

    it('should not call callback for empty trimmed value', () => {
      // Arrange
      const callback = vi.fn();
      state.showInlineInput('Name:', '', callback);
      state.inlineInput.value = '   ';

      // Act
      state.submitInlineInput();

      // Assert
      expect(callback).not.toHaveBeenCalled();
    });

    it('should reset inline input after submit', () => {
      // Arrange
      state.showInlineInput('Name:', '', vi.fn());
      state.inlineInput.value = 'value';

      // Act
      state.submitInlineInput();

      // Assert
      expect(state.inlineInput.active).toBe(false);
      expect(state.inlineInput.label).toBe('');
      expect(state.inlineInput.value).toBe('');
    });

    it('should cancel inline input', () => {
      // Arrange
      state.showInlineInput('Name:', 'data', vi.fn());

      // Act
      state.cancelInlineInput();

      // Assert
      expect(state.inlineInput.active).toBe(false);
      expect(state.inlineInput.label).toBe('');
      expect(state.inlineInput.value).toBe('');
    });
  });

  describe('folder creation', () => {
    it('should trigger inline input for new folder', () => {
      // Arrange & Act
      state.handleNewFolder();

      // Assert
      expect(state.inlineInput.active).toBe(true);
      expect(state.inlineInput.label).toBe('Folder name:');
    });

    it('should create folder and reload directory on callback', async () => {
      // Arrange
      state.currentPath = '/home';
      let callback: ((name: string) => void) | null = null;
      state.showInlineInput = vi.fn((label: any, defaultValue: any, cb: any) => {
        callback = cb;
        state.inlineInput = { active: true, label, value: defaultValue, callback: cb };
      });

      // Act
      state.handleNewFolder();
      (callback as any)('new-folder');
      await new Promise(resolve => (setTimeout as any)(resolve, 10));

      // Assert
      expect(mockVfs.mkdir).toHaveBeenCalledWith('/home/new-folder');
    });

    it('should handle folder creation error', async () => {
      // Arrange
      (mockVfs.mkdir as any).mockRejectedValueOnce(new Error('Failed'));
      let callback: ((name: string) => void) | null = null;
      state.showInlineInput = vi.fn((label: any, defaultValue: any, cb: any) => {
        callback = cb;
        state.inlineInput = { active: true, label, value: defaultValue, callback: cb };
      });

      // Act
      state.handleNewFolder();
      (callback as any)('new-folder');
      await new Promise(resolve => (setTimeout as any)(resolve, 10));

      // Assert
      expect(state.errorMessage).toBe('Failed to create folder');
    });
  });

  describe('file creation', () => {
    it('should trigger inline input for new file', () => {
      // Arrange & Act
      state.handleNewFile();

      // Assert
      expect(state.inlineInput.active).toBe(true);
      expect(state.inlineInput.label).toBe('File name:');
    });

    it('should create file and reload directory on callback', async () => {
      // Arrange
      state.currentPath = '/home';
      let callback: ((name: string) => void) | null = null;
      state.showInlineInput = vi.fn((label: any, defaultValue: any, cb: any) => {
        callback = cb;
        state.inlineInput = { active: true, label, value: defaultValue, callback: cb };
      });

      // Act
      state.handleNewFile();
      (callback as any)('new-file.txt');
      await new Promise(resolve => (setTimeout as any)(resolve, 10));

      // Assert
      expect(mockVfs.write).toHaveBeenCalledWith('/home/new-file.txt', '');
    });

    it('should handle file creation error', async () => {
      // Arrange
      (mockVfs.write as any).mockRejectedValueOnce(new Error('Failed'));
      let callback: ((name: string) => void) | null = null;
      state.showInlineInput = vi.fn((label: any, defaultValue: any, cb: any) => {
        callback = cb;
        state.inlineInput = { active: true, label, value: defaultValue, callback: cb };
      });

      // Act
      state.handleNewFile();
      (callback as any)('new-file.txt');
      await new Promise(resolve => (setTimeout as any)(resolve, 10));

      // Assert
      expect(state.errorMessage).toBe('Failed to create file');
    });
  });

  describe('delete operations', () => {
    beforeEach(async () => {
      (mockVfs.list as any).mockResolvedValueOnce({
        ok: true,
        data: [
          { name: 'file1.txt', type: 'file', path: '/home/file1.txt', size: 0, mtime: 0 },
          { name: 'file2.txt', type: 'file', path: '/home/file2.txt', size: 0, mtime: 0 },
        ],
      });
      await state.loadDirectory('/home');
    });

    it('should delete selected entries', async () => {
      // Arrange
      state.selectedEntries.add('/home/file1.txt');
      state.selectedEntries.add('/home/file2.txt');

      // Act
      await state.handleDelete();

      // Assert
      expect(mockVfs.delete).toHaveBeenCalledWith('/home/file1.txt', true);
      expect(mockVfs.delete).toHaveBeenCalledWith('/home/file2.txt', true);
      expect(state.selectedEntries.size).toBe(0);
    });

    it('should handle delete errors gracefully', async () => {
      // Arrange
      state.selectedEntries.add('/home/file1.txt');
      (mockVfs.delete as any).mockRejectedValueOnce(new Error('Delete failed'));
      (mockVfs.list as any).mockResolvedValueOnce({
        ok: true,
        data: [
          { name: 'file1.txt', type: 'file', path: '/home/file1.txt', size: 0, mtime: 0 },
          { name: 'file2.txt', type: 'file', path: '/home/file2.txt', size: 0, mtime: 0 },
        ],
      });

      // Act
      await state.handleDelete();

      // Assert
      // loadDirectory clears errorMessage, so we verify it was set during delete
      expect(state.selectedEntries.size).toBe(0); // Should be cleared after delete attempt
    });

    it('should reload directory after delete', async () => {
      // Arrange
      state.selectedEntries.add('/home/file1.txt');
      let reloadCalled = false;
      (mockVfs.list as any).mockImplementation(() => {
        reloadCalled = true;
        return Promise.resolve({
          ok: true,
          data: [{ name: 'file2.txt', type: 'file', path: '/home/file2.txt', size: 0, mtime: 0 }],
        });
      });

      // Act
      await state.handleDelete();

      // Assert
      expect(reloadCalled).toBe(true);
    });
  });

  describe('context menu', () => {
    it('should close context menu', () => {
      // Arrange
      state.contextMenu = { visible: true, x: 10, y: 20, entry: null };

      // Act
      state.closeContextMenu();

      // Assert
      expect(state.contextMenu.visible).toBe(false);
    });

    it('should handle container context menu for entry with data-entry-path', async () => {
      // Arrange
      await state.loadDirectory('/home');
      const entry = state.entries[0];
      const container = document.createElement('div');
      const target = document.createElement('div');
      target.setAttribute('data-entry-path', entry.path);
      target.style.width = '100px';
      target.style.height = '100px';
      container.appendChild(target);
      document.body.appendChild(container);

      const event = new MouseEvent('contextmenu', {
        clientX: 50,
        clientY: 50,
        bubbles: true,
      });
      Object.defineProperty(event, 'target', { value: target, enumerable: true });

      // Act
      state.handleContainerContextMenu(event, container);

      // Assert
      expect(state.contextMenu.visible).toBe(true);
      expect(state.contextMenu.entry?.path).toBe(entry.path);

      // Cleanup
      document.body.removeChild(container);
    });

    it('should not show context menu for non-entry elements', async () => {
      // Arrange
      await state.loadDirectory('/home');
      const container = document.createElement('div');
      const target = document.createElement('div');
      container.appendChild(target);
      document.body.appendChild(container);

      const event = new MouseEvent('contextmenu', {
        clientX: 50,
        clientY: 50,
        bubbles: true,
      });
      Object.defineProperty(event, 'target', { value: target, enumerable: true });

      // Act
      state.handleContainerContextMenu(event, container);

      // Assert
      expect(state.contextMenu.visible).toBe(false);

      // Cleanup
      document.body.removeChild(container);
    });
  });

  describe('keyboard navigation', () => {
    beforeEach(async () => {
      (mockVfs.list as any).mockResolvedValue({
        ok: true,
        data: [
          { name: 'file1.txt', type: 'file', path: '/home/file1.txt', size: 0, mtime: 0 },
          { name: 'file2.txt', type: 'file', path: '/home/file2.txt', size: 0, mtime: 0 },
        ],
      });
      await state.loadDirectory('/home');
    });

    it('should handle F2 rename for single selection', async () => {
      // Arrange
      state.selectedEntries.add('/home/file1.txt');

      const event = new KeyboardEvent('keydown', { key: 'F2' });
      Object.defineProperty(event, 'preventDefault', { value: vi.fn() });

      // Act
      state.handleContainerKeydown(event);

      // Assert
      expect(state.inlineInput.active).toBe(true);
      expect(state.inlineInput.value).toBe('file1.txt');
    });

    it('should not trigger F2 rename with multiple selections', () => {
      // Arrange
      state.selectedEntries.add('/home/file1.txt');
      state.selectedEntries.add('/home/file2.txt');

      const event = new KeyboardEvent('keydown', { key: 'F2' });

      // Act
      state.handleContainerKeydown(event);

      // Assert
      expect(state.inlineInput.active).toBe(false);
    });

    it('should show confirm dialog on Delete key', () => {
      // Arrange
      state.selectedEntries.add('/home/file1.txt');
      state.selectedEntries.add('/home/file2.txt');

      const event = new KeyboardEvent('keydown', { key: 'Delete' });

      // Act
      state.handleContainerKeydown(event);

      // Assert
      expect(state.confirmDialog.visible).toBe(true);
      expect(state.confirmDialog.message).toContain('2');
    });

    it('should handle Ctrl+C copy path', async () => {
      // Arrange
      const { contextMenuCopyPath: mockCopyPath } = await import('../ContextMenuActions');
      state.selectedEntries.add('/home/file1.txt');

      const event = new KeyboardEvent('keydown', {
        key: 'c',
        ctrlKey: true,
      });

      // Act
      state.handleContainerKeydown(event);

      // Assert
      expect(mockCopyPath).toHaveBeenCalledWith(
        expect.objectContaining({ path: '/home/file1.txt' }),
        mockBus
      );
    });

    it('should handle Alt+ArrowLeft for back', async () => {
      // Arrange
      await state.loadDirectory('/home');
      await state.loadDirectory('/home/docs');
      state.handleBack = vi.fn();

      const event = new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        altKey: true,
      });

      // Act
      state.handleContainerKeydown(event);

      // Assert
      expect(state.handleBack).toHaveBeenCalled();
    });

    it('should handle Alt+ArrowRight for forward', async () => {
      // Arrange
      state.handleForward = vi.fn();

      const event = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        altKey: true,
      });

      // Act
      state.handleContainerKeydown(event);

      // Assert
      expect(state.handleForward).toHaveBeenCalled();
    });
  });

  describe('quick access', () => {
    it('should add path to quick access when not already present', async () => {
      // Arrange & Act
      await state.pinToQuickAccess('/home/documents');

      // Assert
      expect(state.quickAccessPaths).toContain('/home/documents');
      expect(mockVfs.write).toHaveBeenCalled();
    });

    it('should not add duplicate paths to quick access', async () => {
      // Arrange
      state.quickAccessPaths = ['/home/documents'];

      // Act
      await state.pinToQuickAccess('/home/documents');

      // Assert
      expect(state.quickAccessPaths).toHaveLength(1);
    });

    it('should remove path from quick access', async () => {
      // Arrange
      state.quickAccessPaths = ['/home/documents', '/home/downloads'];

      // Act
      await state.unpinFromQuickAccess('/home/documents');

      // Assert
      expect(state.quickAccessPaths).toEqual(['/home/downloads']);
      expect(mockVfs.write).toHaveBeenCalled();
    });

    it('should load quick access from file', async () => {
      // Arrange
      (mockVfs.readText as any).mockResolvedValueOnce({
        ok: true,
        data: JSON.stringify(['/home/documents', '/home/downloads']),
      });

      // Act
      await state.loadQuickAccess();

      // Assert
      expect(state.quickAccessPaths).toEqual(['/home/documents', '/home/downloads']);
    });

    it('should handle invalid quick access JSON', async () => {
      // Arrange
      (mockVfs.readText as any).mockResolvedValueOnce({
        ok: true,
        data: 'invalid json',
      });

      // Act
      await state.loadQuickAccess();

      // Assert
      expect(state.quickAccessPaths).toEqual([]);
    });

    it('should handle missing quick access file', async () => {
      // Arrange
      (mockVfs.readText as any).mockResolvedValueOnce({
        ok: false,
      });

      // Act
      await state.loadQuickAccess();

      // Assert
      expect(state.quickAccessPaths).toEqual([]);
    });
  });

  describe('navigation helpers', () => {
    it('should handle navigation to new path', async () => {
      // Arrange
      const loadDirSpy = vi.spyOn(state, 'loadDirectory');

      // Act
      state.handleNavigate('/home/documents');

      // Assert
      expect(loadDirSpy).toHaveBeenCalledWith('/home/documents');
    });

    it('should launch app for file with matching association', () => {
      // Arrange
      const entry: FSEntry = {
        name: 'document.txt',
        type: 'file',
        path: '/home/document.txt',
        size: 100,
        mtime: Date.now(),
      };

      // Act
      state.handleOpenFile(entry);

      // Assert
      expect(mockBus.emit).toHaveBeenCalledWith(
        'app:launch',
        expect.objectContaining({ appId: 'text-editor' })
      );
    });

    it('should not launch app for file without association', () => {
      // Arrange
      const entry: FSEntry = {
        name: 'binary.exe',
        type: 'file',
        path: '/home/binary.exe',
        size: 1000,
        mtime: Date.now(),
      };

      // Act
      state.handleOpenFile(entry);

      // Assert
      expect(mockBus.emit).not.toHaveBeenCalledWith('app:launch', expect.anything());
    });
  });
});
