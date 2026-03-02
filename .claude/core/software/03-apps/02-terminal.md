# 02 - Terminal App
## WebOS | MAIS+ Framework v10.2.2

---

## Purpose

Terminal emulator with Konsole (KDE) aesthetic. Virtual command interpreter with tab support, history, and VFS integration.

---

## App Manifest

```typescript
{
  id: 'terminal',
  name: 'Terminal',
  version: '1.0.0',
  description: 'Virtual terminal with command execution over VFS',
  icon: 'src/apps/terminal/icon.svg',
  category: 'utility',
  entrypoint: 'src/apps/terminal/Terminal.svelte',
  windowDefaults: {
    width: 900,
    height: 600,
    minWidth: 400,
    minHeight: 240,
    resizable: true,
    centered: true
  },
  permissions: {
    vfs: 'read-write',
    ipc: ['window:open', 'window:close', 'notification:show']
  }
}
```

---

## Layout

```
[Tab Bar: tab1 (x) | tab2 (x) | + ]
[Terminal Output Area]
[Input Line: $ _]
```

### Components

**Tab Bar**:
- List of open shells
- Close button (x) per tab
- "+" button to create new tab
- Active tab highlighted with --os-accent
- Keyboard: Ctrl+T new tab, Ctrl+W close tab

**Output Area**:
- Monospace font: JetBrains Mono, 13px, --os-text-primary
- Background: always dark (override theme to rgba(10,10,28,1.0))
- Scrollable, stores last 1000 lines
- ANSI colors mapped to MAIS tokens
- Blinking cursor (animated)

**Input Line**:
- Prompt: "$ " (color --os-text-muted)
- User input (--os-text-primary)
- Tab completion on Tab key
- History navigation: Up/Down arrows

---

## Command Set (Virtual)

### Navigation

| Command | Effect | VFS Call |
|---------|--------|----------|
| ls | List current dir | vfs.list() |
| cd <path> | Change directory | Validate path, update cwd |
| pwd | Print working dir | Echo current path |
| tree | Tree view (3 levels) | Recursive vfs.list |

### File Operations

| Command | Effect | VFS Call |
|---------|--------|----------|
| touch <file> | Create empty file | vfs.write(file, '') |
| mkdir <dir> | Create directory | vfs.mkdir(dir) |
| rm <file> | Delete file | vfs.delete(file) |
| rmdir <dir> | Delete empty dir | vfs.delete(dir) |
| cp <src> <dst> | Copy file | vfs.copy(src, dst) |
| mv <src> <dst> | Move file | vfs.move(src, dst) |
| cat <file> | Display file | vfs.readText(file) |
| echo <text> | Print text | Return text |
| head <file> | First 10 lines | vfs.readText + slice |
| tail <file> | Last 10 lines | vfs.readText + slice |

### Utility

| Command | Effect |
|---------|--------|
| clear | Clear output |
| help | Show command list |
| history | Show last 20 commands |
| env | Show environment (PWD, USER=webos) |
| export VAR=val | Set env var (session only) |
| grep <pattern> <file> | Simple line matching |
| wc <file> | Word/line/char count |
| ps | Virtual process list (open windows) |

### Special

| Command | Effect |
|---------|--------|
| exit | Close tab |
| reset | Clear and reset terminal |

---

## Keyboard Shortcuts

```
Tab              Tab completion (cmd/path)
Up/Down          History navigation
Ctrl+R           Reverse history search (interactive)
Ctrl+C           Cancel running command
Ctrl+D           EOF (exit if empty)
Ctrl+L           Clear screen (same as clear cmd)
Ctrl+T           New tab
Ctrl+W           Close current tab
Ctrl+Shift+Tab   Previous tab
Ctrl+Tab         Next tab
```

---

## Features

### Tab Completion

- Command completion (ls, cd, cat...)
- Path completion (file/dir names in current dir)
- Case-insensitive matching
- Shows matching options if > 1 match

Example:
```
$ ca[Tab]          → cat
$ cat /ho[Tab]     → cat /home
```

### History

- Last 20 commands per tab
- Up/Down arrow to navigate
- Ctrl+R opens search overlay
- Clear on tab close

### Multiple Tabs

- Each tab: separate cwd, history, output buffer
- Active tab highlighted (--os-accent border)
- Ctrl+T creates new tab (starts at /home cwd)
- Ctrl+W closes current tab (prompt if unsaved output)

---

## VFS Integration

### File Operations

All file operations delegate to VFS instance:

```typescript
case 'ls': {
  const result = await vfs.list(currentPath);
  if (result.ok) {
    output += result.data.map(e => e.name).join('\n');
  } else {
    output += `error: ${result.error.message}`;
    state = 'error';
  }
  break;
}

case 'cat': {
  const result = await vfs.readText(resolvePath(args[0], cwd));
  if (result.ok) {
    output += result.data;
  } else {
    output += `cat: ${result.error.message}`;
    state = 'error';
  }
  break;
}
```

### Process Listing

```typescript
// ps: virtual process list from IPC window state
// Shows all open windows as "processes"
case 'ps': {
  const windows = getOpenWindows(); // from WM state
  output += windows.map(w =>
    `${w.id.slice(0,8)} ${w.appId} ${w.title}`
  ).join('\n');
  break;
}
```

---

## ANSI Color Mapping

| ANSI Code | MAIS Token | RGB |
|-----------|-----------|-----|
| 30 (black) | --os-text-muted | rgba(255,255,255,0.40) |
| 31 (red) | --os-error | #F87171 |
| 32 (green) | --os-success | #4ADE80 |
| 33 (yellow) | --os-warning | #FBBF24 |
| 34 (blue) | --os-accent | #5AB0FF |
| 35 (magenta) | --os-accent-hover | #7EC8FF |
| 36 (cyan) | --os-info | #5AB0FF |
| 37 (white) | --os-text-primary | rgba(255,255,255,0.92) |

Bright variants (90-97): increase saturation +0.15 alpha

---

## Error Handling

### L1 — Command Not Found
- State: `error_line`
- Output: "error: command not found: {cmd}"
- Color: --os-error
- Prompt returns

### L2 — VFS Operation Fails
- State: `error_line`
- Output: "error: {error_code}: {message}"
- Example: "error: PERMISSION_DENIED: cannot read /etc"
- Prompt returns

### L3 — VFS Unavailable
- State: `vfs_error`
- Banner: "WARNING: File system unavailable - fallback to memory mode"
- All VFS ops fail with "STORAGE_UNAVAILABLE"
- Prompt returns

---

## Component States

| State | Trigger | Display | Input |
|-------|---------|---------|-------|
| idle | Command done | Prompt only | Enabled |
| command_running | Command executing | Spinner after output | Disabled (Ctrl+C only) |
| error_line | Command failed | Error msg, normal prompt | Enabled |
| vfs_error | VFS fails (L3) | Warning banner + prompt | Enabled, VFS blocked |
| tab_management | Ctrl+T or Ctrl+W | Tab bar animates | Tab changes |

---

## Visual Styling (MAIS Tokens)

```css
/* Terminal container */
.terminal {
  background: rgba(10, 10, 28, 1.0); /* Always dark */
  color: var(--os-text-primary);
  font-family: var(--os-font-mono);
  font-size: 13px;
  line-height: var(--os-leading-mono);
  padding: var(--os-space-4);
}

/* Tab bar */
.tab-bar {
  background: var(--os-surface-raised);
  border-bottom: 1px solid var(--os-border-subtle);
  display: flex;
  gap: var(--os-space-2);
  padding: var(--os-space-2);
}

.tab.active {
  background: var(--os-accent-subtle);
  border-bottom: 2px solid var(--os-accent);
}

/* Output area */
.output {
  overflow-y: auto;
  min-height: 400px;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Input prompt */
.prompt {
  color: var(--os-text-muted);
  display: inline;
}

.input-line {
  background: transparent;
  border: none;
  color: var(--os-text-primary);
  font-family: inherit;
  flex: 1;
}

/* Error line */
.error-line {
  color: var(--os-error);
  font-weight: var(--os-weight-semibold);
}
```

---

*02-terminal.md | WebOS | MAIS+ Framework v10.2.2*
