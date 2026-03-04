# 01 - File Explorer App
## WebOS | MAIS+ Framework v10.3.2

---

## Purpose

Hybrid file manager combining Nautilus (GNOME) and Dolphin (KDE) paradigms. Primary navigation tool for WebOS filesystem.

---

## App Manifest

```typescript
{
  id: 'file-explorer',
  name: 'File Explorer',
  version: '1.0.0',
  description: 'Navigate and manage files via VFS',
  icon: 'src/apps/file-explorer/icon.svg',
  category: 'utility',
  entrypoint: 'src/apps/file-explorer/FileExplorer.svelte',
  windowDefaults: {
    width: 800,
    height: 600,
    minWidth: 320,
    minHeight: 240,
    resizable: true,
    centered: true
  },
  permissions: {
    vfs: 'read-write',
    ipc: ['window:open', 'window:close', 'notification:show']
  },
  fileAssociations: ['*/*']
}
```

---

## Layout

### Structure

```
[Sidebar] [Toolbar] [Grid/List View]
   |        |            |
 Breadcrumb  |      [Empty/Populated]
   |        |
Location    Ctrl+L focus
 Input
```

### Components

**Sidebar** (--os-surface-soft):
- Quick access: Home, Desktop, Documents, Downloads
- Favorites (user-defined)
- Devices section
- Width: 200px fixed

**Breadcrumb Path**:
- Shows current directory path
- Click segments to navigate
- Editable: Ctrl+L to enter path edit mode

**Toolbar**:
- Back/Forward navigation (breadcrumb click history)
- View toggle: Grid / List
- Create folder button
- Search toggle (Ctrl+F)
- Sort options: Name / Date / Size

**Main Panel**:
- Grid view (default): 4 columns, 120px icons, hover-card overlay
- List view: Compact rows, columns Name | Size | Date
- Empty state: "This folder is empty" message
- Loading state: Spinner animation
- Error state: "Cannot access directory" message

---

## Features

### File Operations

| Operation | Shortcut | VFS Call | Behavior |
|-----------|----------|----------|----------|
| Open | Enter | vfs.read | Load file or navigate dir |
| Rename | F2 | vfs.rename | In-place edit name |
| Delete | Del | vfs.delete | Move to trash (simulated) |
| Copy | Ctrl+C | vfs.copy | Stage to clipboard |
| Cut | Ctrl+X | vfs.copy + mark | Stage for move |
| Paste | Ctrl+V | vfs.move / vfs.copy | Execute staged op |
| New Folder | Ctrl+Shift+N | vfs.mkdir | Create dir with prompt |
| Refresh | F5 | vfs.list | Reload current dir |

### Keyboard Shortcuts

```
Enter         Open selected file/dir
F2            Rename file
Del           Delete (move to trash)
Ctrl+C        Copy selected
Ctrl+X        Cut selected
Ctrl+V        Paste
Ctrl+L        Focus location bar
Ctrl+F        Open search
Ctrl+Shift+N  Create new folder
F5            Refresh
Alt+Up        Go to parent dir
Alt+Left      Back
Alt+Right     Forward
```

### Search

- Ctrl+F opens overlay search in current directory
- Real-time filter on file names (case-insensitive)
- Shows matching count

---

## VFS Integration

### Initialization

```typescript
// On app launch
const vfs = await getVFS();
const result = await vfs.list('/home');
if (result.ok) {
  state.entries = result.data;
} else {
  state.error = result.error;
}
```

### Operations

**List Directory**:
```typescript
const result = await vfs.list(state.currentPath);
// FSEntry[] with name, path, type, size, mtime, mime
```

**Create Directory**:
```typescript
const result = await vfs.mkdir(path, recursive: true);
// Refresh parent on success
```

**Delete File/Directory**:
```typescript
const result = await vfs.delete(path, recursive: true);
// Refresh parent on success
```

**Move**:
```typescript
const result = await vfs.move(src, dst);
```

**Copy**:
```typescript
const result = await vfs.copy(src, dst);
```

### Events

```typescript
// Listen for VFS changes
const unsubscribe = ipc.on('vfs:change', (event) => {
  if (event.path.startsWith(state.currentPath)) {
    // Refresh directory listing
    refreshCurrentDir();
  }
});
```

---

## Error Handling

### L1 — Empty Directory
- State: `empty_dir`
- Display: Centered "This folder is empty" message
- Action: Allow creating new files

### L2 — Permission Denied
- State: `error`
- Error code: `PERMISSION_DENIED`
- Display: Toast notification "Cannot access directory: Permission denied"
- Action: Offer navigate back button

### L3 — VFS Unavailable
- State: `vfs_error`
- Fallback: Disable VFS operations, show warning banner
- Action: Offer retry or navigate to fallback location

---

## Component States

| State | Trigger | Display | Interactions |
|-------|---------|---------|--------------|
| empty_dir | vfs.list returns [] | "Empty folder" msg | Create folder only |
| loading | vfs.list pending | Spinner center | Disable interactions |
| error | vfs.list fails (L2/L3) | Error msg + icon | Retry button |
| populated_grid | vfs.list ok, grid mode | 4-col grid, icons | All ops enabled |
| populated_list | vfs.list ok, list mode | Rows, compact | All ops enabled |
| rename_mode | F2 pressed | Editable text field | Enter confirm, Esc cancel |
| search_active | Ctrl+F or search btn | Filter overlay | Real-time results |

---

## Visual Styling (MAIS Tokens)

```css
/* Sidebar */
.sidebar {
  background: var(--os-surface-soft);
  border-right: 1px solid var(--os-border-subtle);
}

/* Main panel */
.main-panel {
  background: var(--os-surface-base);
}

/* Grid item on hover */
.grid-item:hover {
  background: var(--os-wash-neutral);
  border-radius: var(--os-radius-md);
}

/* Selected item */
.grid-item.selected {
  background: var(--os-accent-subtle);
  border: 2px solid var(--os-border-focus);
}

/* Error message */
.error-message {
  color: var(--os-text-error);
  background: var(--os-error-subtle);
  border-left: 4px solid var(--os-error);
}

/* Empty state */
.empty-state {
  color: var(--os-text-muted);
  font-size: var(--os-text-lg);
  text-align: center;
}
```

---

*01-file-explorer.md | WebOS | MAIS+ Framework v10.3.2*
