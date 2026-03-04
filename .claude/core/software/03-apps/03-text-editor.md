# 03 - Text Editor App
## WebOS | MAIS+ Framework v10.3.2

---

## Purpose

Lightweight text editor with Kate (KDE) simplicity. Multi-tab editing, syntax highlighting (8 languages), and VFS persistence.

---

## App Manifest

```typescript
{
  id: 'text-editor',
  name: 'Text Editor',
  version: '1.0.0',
  description: 'Multi-tab text editor with syntax highlighting',
  icon: 'src/apps/text-editor/icon.svg',
  category: 'productivity',
  entrypoint: 'src/apps/text-editor/TextEditor.svelte',
  windowDefaults: {
    width: 1000,
    height: 700,
    minWidth: 320,
    minHeight: 240,
    resizable: true,
    centered: true
  },
  permissions: {
    vfs: 'read-write',
    ipc: ['window:open', 'window:close', 'notification:show']
  },
  fileAssociations: [
    'text/plain',
    'text/javascript',
    'text/typescript',
    'text/html',
    'text/css',
    'text/x-python',
    'text/x-shellscript',
    'application/json',
    'text/markdown'
  ]
}
```

---

## Layout

```
[Tab Bar: file1.txt (modified •) | file2.js | + ]
[Toolbar: Save, Undo, Redo, Find]
[Line#] [Editor Area] [Status Bar]
```

### Components

**Tab Bar**:
- File tabs with unsaved indicator (•)
- Close button per tab
- "+" button creates new untitled file
- Active tab highlighted with --os-accent
- Keyboard: Ctrl+T new, Ctrl+W close, Ctrl+Tab next, Ctrl+Shift+Tab prev

**Toolbar**:
- Save (Ctrl+S)
- Undo (Ctrl+Z)
- Redo (Ctrl+Shift+Z)
- Find/Replace (Ctrl+F / Ctrl+H)

**Line Numbers**:
- Left gutter, right-aligned
- Color: --os-text-muted
- Width: 40px fixed
- Clickable to select line (future feature)

**Editor Area**:
- Monospace font: JetBrains Mono, 13px
- Syntax highlighting per file type
- Soft tabs (2 spaces by default)
- Word wrap enabled
- Scrollable (both axes)

**Status Bar** (bottom):
- "Line X, Col Y" (cursor position)
- File size (bytes)
- Language mode (js, ts, html...)
- Encoding (UTF-8)

---

## Supported Languages (Syntax Highlighting)

| Language | Ext | Mime | Tokens |
|----------|-----|------|--------|
| JavaScript | .js | text/javascript | keyword (blue), string (green), number (yellow) |
| TypeScript | .ts | text/typescript | keyword (blue), type (cyan), string (green) |
| HTML | .html | text/html | tag (accent), attr (muted), string (green) |
| CSS | .css | text/css | selector (blue), property (accent), value (green) |
| Python | .py | text/x-python | keyword (blue), string (green), number (yellow) |
| Bash | .sh | text/x-shellscript | keyword (blue), variable (cyan), string (green) |
| JSON | .json | application/json | key (blue), string (green), number (yellow) |
| Markdown | .md | text/markdown | heading (accent), bold (semibold), code (mono) |

Highlighting map to MAIS tokens:
- Keywords: --os-accent
- Strings: --os-success
- Numbers: --os-warning
- Comments: --os-text-muted
- Tags/Attributes: --os-text-secondary

---

## Features

### File Operations

| Operation | Shortcut | Effect | VFS Call |
|-----------|----------|--------|----------|
| New | Ctrl+N | New untitled tab | No VFS |
| Open | Ctrl+O | File picker → load | vfs.readText |
| Save | Ctrl+S | Persist to disk | vfs.write |
| Save As | Ctrl+Shift+S | New path → save | vfs.write |
| Close | Ctrl+W | Close tab, prompt if unsaved | No VFS |
| Reload | Ctrl+R | Revert from disk | vfs.readText |

### Editing Shortcuts

```
Ctrl+Z              Undo
Ctrl+Shift+Z        Redo
Ctrl+S              Save
Ctrl+H              Find/Replace
Ctrl+F              Find
Ctrl+D              Delete line
Ctrl+/              Toggle line comment
Ctrl+Shift+Up/Down  Move line up/down
Ctrl+] / Ctrl+[     Indent/Dedent
Tab / Shift+Tab     Indent/Dedent
Enter               New line (auto-indent)
```

### Multi-Tab Management

- Each tab: independent buffer, unsaved state, scroll position
- Active tab shows in highlight --os-accent
- Unsaved indicator: • (bullet) after filename
- Keyboard: Ctrl+T new, Ctrl+W close, Ctrl+Tab next
- Close prompt if unsaved: "Discard changes to {filename}?"

### Find/Replace

- Ctrl+F opens find overlay (top-right)
- Shows match count "5/12"
- Ctrl+H for replace mode
- Enter / Shift+Enter for next/prev
- Replace All button available

---

## VFS Integration

### Load File

```typescript
const result = await vfs.readText(filePath);
if (result.ok) {
  state.buffer = result.data;
  state.unsaved = false;
  detectLanguage(filePath);
  applyHighlighting();
} else {
  showError(`Cannot open: ${result.error.message}`);
}
```

### Save File

```typescript
const result = await vfs.write(filePath, state.buffer);
if (result.ok) {
  state.unsaved = false;
  showNotification('File saved');
} else {
  showError(`Cannot save: ${result.error.message}`);
}
```

### Auto-Save (configurable)

- Disabled by default
- Optional: save every 30 seconds if unsaved
- Toggle in settings (future feature)

---

## Error Handling

### L1 — File Not Found (on open)
- State: `error`
- Message: "File not found: {path}"
- Action: Close tab, stay in previous tab

### L2 — Permission Denied (on save)
- State: `error`
- Message: "Cannot save: Permission denied"
- Action: Show retry / save-as buttons in modal

### L3 — Large File (>5MB)
- State: `safe_mode`
- Message: "File too large (X MB) — safe mode enabled: no auto-save"
- Action: Allow manual save, no syntax highlighting
- Fallback: Disable undo/redo for memory safety

### L4 — VFS Unavailable
- State: `vfs_error`
- Message: "File system unavailable — changes will not persist"
- Action: Allow editing in memory, warn on save attempt

---

## Component States

| State | Trigger | Display | Interactions |
|-------|---------|---------|--------------|
| empty_file | New tab | Empty editor + prompt to save | Full edit |
| loaded | File loaded ok | Content + highlight | Full edit, save enabled |
| unsaved | Edit after load | • in tab, save enabled | Full edit |
| saving | Ctrl+S pressed | Spinner in status bar | Disable save |
| error | Load/save fails | Error modal or toast | Offer retry/close |
| safe_mode | File >5MB | "Safe mode" in status | Edit only, no undo |
| vfs_error | VFS unavailable | Warning banner | Edit in memory, save blocked |

---

## Visual Styling (MAIS Tokens)

```css
/* Tab bar */
.tab-bar {
  background: var(--os-surface-soft);
  border-bottom: 1px solid var(--os-border-subtle);
  display: flex;
  gap: var(--os-space-2);
  padding: var(--os-space-2);
}

.tab.active {
  background: var(--os-accent-subtle);
  border-bottom: 2px solid var(--os-accent);
}

.tab.unsaved::after {
  content: ' •';
  color: var(--os-warning);
}

/* Toolbar */
.toolbar {
  background: var(--os-surface-soft);
  border-bottom: 1px solid var(--os-border-subtle);
  padding: var(--os-space-2);
  display: flex;
  gap: var(--os-space-3);
}

.toolbar button {
  background: var(--os-surface-raised);
  border: 1px solid var(--os-border-subtle);
  padding: var(--os-space-2) var(--os-space-3);
  border-radius: var(--os-radius-sm);
  cursor: pointer;
}

.toolbar button:hover {
  background: var(--os-wash-accent);
}

/* Editor container */
.editor-container {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* Line numbers */
.line-numbers {
  background: var(--os-surface-soft);
  border-right: 1px solid var(--os-border-subtle);
  color: var(--os-text-muted);
  font-family: var(--os-font-mono);
  font-size: 13px;
  text-align: right;
  padding: var(--os-space-2) var(--os-space-3);
  user-select: none;
}

/* Editor area */
.editor {
  background: var(--os-surface-base);
  color: var(--os-text-primary);
  font-family: var(--os-font-mono);
  font-size: 13px;
  line-height: var(--os-leading-mono);
  padding: var(--os-space-4);
  flex: 1;
  overflow: auto;
}

/* Syntax highlighting */
.token.keyword { color: var(--os-accent); }
.token.string { color: var(--os-success); }
.token.number { color: var(--os-warning); }
.token.comment { color: var(--os-text-muted); }
.token.tag { color: var(--os-text-secondary); }

/* Status bar */
.status-bar {
  background: var(--os-surface-soft);
  border-top: 1px solid var(--os-border-subtle);
  color: var(--os-text-muted);
  font-family: var(--os-font-mono);
  font-size: 11px;
  padding: var(--os-space-2) var(--os-space-4);
  display: flex;
  justify-content: space-between;
}
```

---

*03-text-editor.md | WebOS | MAIS+ Framework v10.3.2*
