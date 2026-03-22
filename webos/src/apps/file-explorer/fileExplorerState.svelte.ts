import type { VirtualFileSystem, FSEntry } from '../../vfs/types';
import type { EventBus } from '../../ipc/types';
import { getUserDataDir } from '../../services/SettingsService';
import { getAppForFile } from './fileAssociations';
import {
  contextMenuOpen as cmOpen,
  contextMenuOpenWithEditor as cmOpenEditor,
  contextMenuRename as cmRename,
  contextMenuDelete as cmDelete,
  contextMenuCopyPath as cmCopyPath,
  contextMenuPin as cmPin,
  contextMenuUnpin as cmUnpin,
  type ContextMenuDeps,
} from './ContextMenuActions';

export interface InlineInputState {
  active: boolean;
  label: string;
  value: string;
  callback: (val: string) => void;
}

export interface ConfirmDialogState {
  visible: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
}

export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  entry: FSEntry | null;
}

export function buildBreadcrumbs(path: string): Array<{ label: string; path: string }> {
  const parts = path.split('/').filter(p => p.length > 0);
  const result: Array<{ label: string; path: string }> = [{ label: '/', path: '/' }];
  let accumulated = '';
  for (const part of parts) {
    accumulated += '/' + part;
    result.push({ label: part, path: accumulated });
  }
  return result;
}

export class FileExplorerState {
  readonly vfs: VirtualFileSystem;
  readonly bus: EventBus;

  currentPath = $state('/home');
  entries: FSEntry[] = $state([]);
  selectedEntries: Set<string> = $state(new Set());
  viewMode: 'list' | 'grid' = $state('list');
  isLoading = $state(false);
  errorMessage = $state('');
  filterQuery = $state('');

  inlineInput: InlineInputState = $state({
    active: false, label: '', value: '', callback: () => {},
  });

  confirmDialog: ConfirmDialogState = $state({
    visible: false, title: '', message: '', onConfirm: () => {},
  });

  historyStack: string[] = $state([]);
  forwardStack: string[] = $state([]);

  contextMenu: ContextMenuState = $state({ visible: false, x: 0, y: 0, entry: null });

  quickAccessPaths: string[] = $state([]);

  filteredEntries = $derived(
    this.filterQuery.trim()
      ? this.entries.filter(e => e.name.toLowerCase().includes(this.filterQuery.toLowerCase()))
      : this.entries
  );

  breadcrumbs = $derived(buildBreadcrumbs(this.currentPath));

  constructor(vfs: VirtualFileSystem, bus: EventBus) {
    this.vfs = vfs;
    this.bus = bus;
  }

  private qaFilePath(): string {
    return `${getUserDataDir()}/quick-access.json`;
  }

  async loadQuickAccess(): Promise<void> {
    const result = await this.vfs.readText(this.qaFilePath());
    if (result.ok && result.data) {
      try { this.quickAccessPaths = JSON.parse(result.data) as string[]; }
      catch { this.quickAccessPaths = []; }
    }
  }

  private async saveQuickAccess(): Promise<void> {
    await this.vfs.write(this.qaFilePath(), JSON.stringify(this.quickAccessPaths, null, 2));
  }

  async pinToQuickAccess(path: string): Promise<void> {
    if (!this.quickAccessPaths.includes(path)) {
      this.quickAccessPaths = [...this.quickAccessPaths, path];
      await this.saveQuickAccess();
    }
  }

  async unpinFromQuickAccess(path: string): Promise<void> {
    this.quickAccessPaths = this.quickAccessPaths.filter(p => p !== path);
    await this.saveQuickAccess();
  }

  private cmDeps(): ContextMenuDeps {
    return {
      vfs: this.vfs,
      bus: this.bus,
      currentPath: this.currentPath,
      loadDirectory: (p: string, h: boolean) => this.loadDirectory(p, h),
      openFile: (entry: FSEntry) => this.handleOpenFile(entry),
      pinToQuickAccess: (p: string) => this.pinToQuickAccess(p),
      unpinFromQuickAccess: (p: string) => this.unpinFromQuickAccess(p),
      setError: (msg: string) => { this.errorMessage = msg; },
    };
  }

  async loadDirectory(path: string, pushHistory = true): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';
    this.filterQuery = '';

    try {
      const result = await this.vfs.list(path);
      if (result.ok) {
        this.entries = (result.data || []).sort((a, b) => {
          if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });

        if (pushHistory && path !== this.currentPath) {
          this.historyStack = [...this.historyStack, this.currentPath];
          this.forwardStack = [];
        }

        this.currentPath = path;
        this.selectedEntries.clear();
      } else {
        const code = result.error?.code || '';
        const msg = result.error?.message || 'Failed to load directory';
        if (code === 'PERMISSION_DENIED' || msg.includes('PERMISSION_DENIED')) {
          this.errorMessage = `Access denied: "${path}" is outside the allowed filesystem scope. Allowed roots: /home, /etc, /var, /tmp, /usr, /opt.`;
        } else {
          this.errorMessage = msg;
        }
      }
    } catch {
      this.errorMessage = 'Error loading directory';
    }

    this.isLoading = false;
  }

  handleNavigate(path: string): void {
    this.loadDirectory(path);
  }

  handleOpenFile(entry: FSEntry): void {
    const appId = getAppForFile(entry.name);
    if (!appId) return;
    this.bus.emit('app:launch', { appId, filePath: entry.path });
  }

  handleBack(): void {
    if (this.historyStack.length === 0) return;
    const prev = this.historyStack[this.historyStack.length - 1];
    this.historyStack = this.historyStack.slice(0, -1);
    this.forwardStack = [this.currentPath, ...this.forwardStack];
    this.loadDirectory(prev, false);
  }

  handleForward(): void {
    if (this.forwardStack.length === 0) return;
    const next = this.forwardStack[0];
    this.forwardStack = this.forwardStack.slice(1);
    this.historyStack = [...this.historyStack, this.currentPath];
    this.loadDirectory(next, false);
  }

  handleSelectEntry(path: string): void {
    if (this.selectedEntries.has(path)) {
      this.selectedEntries.delete(path);
    } else {
      this.selectedEntries.add(path);
    }
  }

  handleSelectAll(): void {
    if (this.selectedEntries.size === this.entries.length) {
      this.selectedEntries.clear();
    } else {
      this.selectedEntries = new Set(this.entries.map(e => e.path));
    }
  }

  async handleDelete(): Promise<void> {
    for (const path of this.selectedEntries) {
      await this.vfs.delete(path, true).catch(() => { this.errorMessage = 'Failed to delete item'; });
    }
    this.selectedEntries.clear();
    this.loadDirectory(this.currentPath, false);
  }

  showInlineInput(label: string, defaultValue: string, callback: (val: string) => void): void {
    this.inlineInput = { active: true, label, value: defaultValue, callback };
  }

  submitInlineInput(): void {
    const val = this.inlineInput.value.trim();
    if (val) this.inlineInput.callback(val);
    this.inlineInput = { active: false, label: '', value: '', callback: () => {} };
  }

  cancelInlineInput(): void {
    this.inlineInput = { active: false, label: '', value: '', callback: () => {} };
  }

  handleNewFolder(): void {
    this.showInlineInput('Folder name:', '', (name) => {
      const newPath = `${this.currentPath}/${name}`.replace(/\/+/g, '/');
      this.vfs.mkdir(newPath)
        .then(() => this.loadDirectory(this.currentPath, false))
        .catch(() => { this.errorMessage = 'Failed to create folder'; });
    });
  }

  handleNewFile(): void {
    this.showInlineInput('File name:', '', (name) => {
      const newPath = `${this.currentPath}/${name}`.replace(/\/+/g, '/');
      this.vfs.write(newPath, '')
        .then(() => this.loadDirectory(this.currentPath, false))
        .catch(() => { this.errorMessage = 'Failed to create file'; });
    });
  }

  toggleViewMode(): void {
    this.viewMode = this.viewMode === 'list' ? 'grid' : 'list';
  }

  closeContextMenu(): void {
    this.contextMenu = { ...this.contextMenu, visible: false };
  }

  handleContainerContextMenu(e: MouseEvent, container: HTMLElement): void {
    const target = e.target as HTMLElement;
    const itemEl = target.closest('[data-entry-path]') as HTMLElement | null;
    if (!itemEl) return;
    e.preventDefault();
    const path = itemEl.dataset.entryPath;
    const entry = this.entries.find(en => en.path === path);
    if (!entry) return;
    const rect = container.getBoundingClientRect();
    this.contextMenu = { visible: true, x: e.clientX - rect.left, y: e.clientY - rect.top, entry };
  }

  handleContextMenuOpen(): void {
    if (!this.contextMenu.entry) return;
    const entry = this.contextMenu.entry;
    this.closeContextMenu();
    cmOpen(entry, this.cmDeps());
  }

  handleContextMenuOpenWithEditor(): void {
    if (!this.contextMenu.entry) return;
    const entry = this.contextMenu.entry;
    this.closeContextMenu();
    cmOpenEditor(entry, this.cmDeps());
  }

  handleContextMenuRename(): void {
    if (!this.contextMenu.entry) return;
    const entry = this.contextMenu.entry;
    this.closeContextMenu();
    this.showInlineInput('New name:', entry.name, (newName) => {
      cmRename(entry, newName, this.cmDeps());
    });
  }

  handleContextMenuDelete(): void {
    if (!this.contextMenu.entry) return;
    const entry = this.contextMenu.entry;
    this.closeContextMenu();
    this.confirmDialog = {
      visible: true,
      title: 'Delete Item',
      message: `Delete "${entry.name}"?`,
      onConfirm: () => {
        this.confirmDialog = { ...this.confirmDialog, visible: false };
        cmDelete(entry, this.cmDeps());
      },
    };
  }

  handleContextMenuCopyPath(): void {
    if (!this.contextMenu.entry) return;
    cmCopyPath(this.contextMenu.entry, this.bus);
    this.closeContextMenu();
  }

  handleContextMenuPin(): void {
    if (!this.contextMenu.entry) return;
    cmPin(this.contextMenu.entry, this.cmDeps());
    this.closeContextMenu();
  }

  handleContextMenuUnpin(): void {
    if (!this.contextMenu.entry) return;
    cmUnpin(this.contextMenu.entry, this.cmDeps());
    this.closeContextMenu();
  }

  handleContainerKeydown(e: KeyboardEvent): void {
    if (e.key === 'F2' && this.selectedEntries.size === 1) {
      e.preventDefault();
      const path = Array.from(this.selectedEntries)[0];
      const entry = this.entries.find(en => en.path === path);
      if (entry) {
        this.showInlineInput('New name:', entry.name, (newName) => {
          cmRename(entry, newName, this.cmDeps());
        });
      }
    }
    if (e.key === 'Delete' && this.selectedEntries.size > 0) {
      e.preventDefault();
      const count = this.selectedEntries.size;
      this.confirmDialog = {
        visible: true,
        title: 'Delete Items',
        message: `Delete ${count} item(s)?`,
        onConfirm: () => {
          this.confirmDialog = { ...this.confirmDialog, visible: false };
          this.handleDelete();
        },
      };
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'c' && this.selectedEntries.size === 1) {
      e.preventDefault();
      const entry = this.entries.find(en => en.path === Array.from(this.selectedEntries)[0]);
      if (entry) cmCopyPath(entry, this.bus);
    }
    if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); this.handleBack(); }
    if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); this.handleForward(); }
  }
}
