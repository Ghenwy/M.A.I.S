# 05 - Implementation Roadmap
## WebOS | MAIS+ Framework v10.2.2

---

## Overview

8-phase implementation roadmap with gating criteria. Phase N cannot start until Phase N-1 passes all acceptance tests.

---

## Phase 0: Foundation (Tokens + Fonts + Verification)

**Objective**: Establish design system, verify dual-mode (light/dark) rendering, glass effects.

**Deliverables**:
- 02-tokens.css fully loaded in index.html
- Inter + JetBrains Mono fonts loaded (Google Fonts or self-hosted)
- Light mode default, dark mode toggle via :root.dark class
- Glass morphism effects tested in both modes

**Acceptance Tests**:
1. All --os-* tokens render correctly in light mode (verify via DevTools color picker)
2. All --os-* tokens render correctly in dark mode (toggle .dark on :root)
3. Glass surface (.os-glass) shows backdrop-filter blur + border in both modes
4. Light mode contrast ratios: foreground/background >= 4.5:1 (WCAG AA)
5. Dark mode contrast ratios: foreground/background >= 4.5:1 (WCAG AA)
6. TrafficLights colors (#FF5F57, #FEBC2E, #28C840) render correctly
7. No CSS syntax errors, no variable references undefined

**Gating Criteria**:
- All 7 tests PASS
- Chromatic visual regression snapshot approved both modes
- Lighthouse Accessibility >= 95

**Estimated Duration**: 3-5 days (design system validation)

---

## Phase 1: Window Manager Core (60fps Drag + Resize + Z-Index + Animations)

**Objective**: Implement functional window manager with responsive controls.

**Deliverables**:
- WindowManager.ts (create, destroy, focus, stack windows)
- DragController.ts (pointer-based drag, pointer capture, RAF throttle)
- ResizeController.ts (8-handle resize with min/max constraints)
- ZIndexManager.ts (layered z-index: BASE 100, WINDOW 1000, OVERLAY 5000, MODAL 8000, TOAST 9000)
- StateStore.ts (reactive WM state without framework)
- Window.svelte + TitleBar.svelte components
- Animations: os-window-open, os-window-close, os-window-minimize keyframes

**Acceptance Tests**:
1. Drag window at 60fps (DevTools Performance: frame time <= 16.67ms, no jank)
2. Resize corner without layout thrashing (transform: none, will-change: transform only during drag)
3. Window stacking: focus window raises to top, z-index correctly managed
4. Animations play smoothly: window-open 250ms, window-close 200ms (no skipped frames)
5. Pointer capture prevents drag outside viewport
6. Multi-window: 5+ windows, all interactive without lag

**Gating Criteria**:
- DevTools frame budget test PASS (60fps sustained)
- Z-index stacking test PASS (correct layering, no overlap issues)
- Multi-window stress test PASS (5 windows, 30s drag test)

**Estimated Duration**: 2-3 weeks

---

## Phase 2: Virtual File System (IndexedDB + Fallback + EventBus)

**Objective**: Implement robust file system with multi-level persistence.

**Deliverables**:
- VirtualFileSystem.ts (read, write, mkdir, delete, move, copy)
- IDBAdapter.ts (IndexedDB via IDBPromised, transactions)
- LocalStorageAdapter.ts (fallback to localStorage ~5MB limit)
- MemoryAdapter.ts (in-memory fallback)
- VFSProbe.ts (boot-time availability test: 500ms timeout, write test)
- EventBus.ts (typed events: vfs:change, vfs:error)
- VFS tests: CRUD operations, error paths, fallback chain

**Acceptance Tests**:
1. Write 1MB file to IDB, verify persistence across reload
2. Read back file, byte-for-byte match
3. Directory listing: vfs.list() returns FSEntry[] sorted
4. Permission denied (L2) caught as FSError with code: 'PERMISSION_DENIED'
5. IDB unavailable (private mode): fallback to localStorage succeeds
6. localStorage + IDB unavailable: fallback to memory, data ephemeral
7. VFS probe completes in < 500ms
8. vfs:change event fires on write, listeners notified

**Gating Criteria**:
- CRUD test suite PASS (100% of operations)
- Fallback chain test PASS (all 3 levels tested)
- Persistence test PASS (IDB reload verification)

**Estimated Duration**: 2-3 weeks

---

## Phase 3: OS Shell (Panel + Dock + Wallpaper + Boot Sequence)

**Objective**: Create desktop shell environment.

**Deliverables**:
- TopPanel.ts + component (clock, system tray, app menu)
- Dock.ts + DockIcon.svelte (app launcher, auto-hide, animations)
- Wallpaper.ts (background image manager, VFS integration)
- Boot.ts (boot sequence orchestrator: VFS probe → tokens load → shell render)
- Animations: os-panel-slide-down, os-dock-bounce, os-launcher-open
- Shell index.html with root mount + initial CSS

**Acceptance Tests**:
1. Boot sequence completes in < 2s (from reload to interactive shell)
2. Top panel clock updates every 1s, accurate to system time
3. Dock displays all installed apps (6 default apps visible)
4. Dock auto-hide: triggers on mouse leave, slide-down animation smooth
5. Dock icons bounce on hover (os-dock-bounce), no visual lag
6. Wallpaper loads from VFS, renders full-screen behind windows
7. System tray icon updates (notifications, settings toggle)

**Gating Criteria**:
- Boot test PASS (< 2s target)
- Shell interactivity test PASS (all controls responsive)
- Dock animation test PASS (smooth, no jank)

**Estimated Duration**: 2 weeks

---

## Phase 4: Terminal + File Explorer + VFS Integration

**Objective**: Implement two flagship applications with full VFS integration.

**Deliverables**:
- Terminal.svelte (virtual shell, command interpreter, tab support)
- FileExplorer.svelte (grid/list view, navigation, CRUD via VFS)
- Terminal command set: ls, cd, pwd, mkdir, rm, cp, mv, cat, clear, help, history, ps, etc.
- File Explorer: sidebar, breadcrumb, grid/list toggle, search
- Both apps: error handling L1-L3, VFS event listeners for auto-refresh
- Terminal: ANSI color mapping to MAIS tokens
- File Explorer: drag-drop (future), multi-select

**Acceptance Tests**:
1. Terminal: execute 'ls /home' returns file listing
2. Terminal: 'mkdir test' creates directory via VFS, persists
3. Terminal: 'cat file.txt' reads file content, displays correctly
4. Terminal: history works (up/down arrows, Ctrl+R search)
5. Terminal: tab completion functional
6. File Explorer: navigate directory, breadcrumb reflects path
7. File Explorer: create folder, delete file, rename via VFS
8. File Explorer: listen to vfs:change, refresh auto on external file change
9. Terminal: search (Ctrl+F) filters files in current directory
10. Both apps: handle VFS errors gracefully (L1-L3 states)

**Gating Criteria**:
- Command test suite PASS (all listed commands functional)
- VFS persistence test PASS (operations survive reload)
- Error handling test PASS (L1-L3 all caught, displayed)

**Estimated Duration**: 3-4 weeks

---

## Phase 5: Text Editor + Image Viewer

**Objective**: Add productivity and media applications.

**Deliverables**:
- TextEditor.svelte (multi-tab, save/load, syntax highlighting 8 languages)
- ImageViewer.svelte (zoom 10%-800%, slideshow, transform via GPU)
- Syntax highlighter: JS, TS, HTML, CSS, Python, Bash, JSON, Markdown
- Text Editor: Ctrl+S/Ctrl+Z/Ctrl+H (find/replace) shortcuts
- Image Viewer: Ctrl+scroll zoom, arrow keys prev/next, space slideshow
- Both apps: VFS read/write integration
- Image transforms: scale3d + translate3d (GPU-only)

**Acceptance Tests**:
1. Text Editor: open file, edit, save (Ctrl+S), reload verification
2. Text Editor: undo/redo stack works (Ctrl+Z, Ctrl+Shift+Z)
3. Text Editor: syntax highlight for all 8 languages renders correctly
4. Text Editor: find/replace (Ctrl+H) locates and replaces text
5. Image Viewer: load image from VFS
6. Image Viewer: zoom in (Ctrl+scroll) 10%-800% range smooth
7. Image Viewer: zoom out (Ctrl+scroll) responsive
8. Image Viewer: arrow keys navigate directory images
9. Image Viewer: slideshow 2s intervals, auto-advance
10. Image transforms: CPU busy test shows < 10% CPU (GPU acceleration working)

**Gating Criteria**:
- Text Editor test suite PASS (all operations)
- Image Viewer zoom test PASS (smooth, no jank)
- Syntax highlighting test PASS (all 8 languages verified)

**Estimated Duration**: 2-3 weeks

---

## Phase 6: Calculator + System Monitor

**Objective**: Utility applications with advanced features.

**Deliverables**:
- Calculator.svelte (standard + scientific modes, keyboard input, history)
- SystemMonitor.svelte (CPU ring gauge, memory bars, process list, 2s refresh)
- Calculator: all operations (+ - * ÷ %), scientific (sin, cos, tan, log, sqrt, factorial)
- Calculator: history last 20 calculations, Ctrl+H toggle
- System Monitor: CPU % animated ring, memory bars stacked (used/cached/free)
- System Monitor: process list (open windows from WM), refresh every 2s
- System Monitor: mini mode toggle, kill button per process

**Acceptance Tests**:
1. Calculator: arithmetic operations correct (5+3=8, 12/4=3, etc.)
2. Calculator: division by zero error handled (shake, clear on next input)
3. Calculator: scientific mode toggle works, all functions available
4. Calculator: keyboard input (0-9, +, -, *, /, ., Enter) all functional
5. System Monitor: CPU ring animates every 2s, no jank
6. System Monitor: memory bars show proportional fills (used/cached/free)
7. System Monitor: process list shows all open windows
8. System Monitor: kill button closes window via IPC
9. System Monitor: mini mode collapses process list
10. System Monitor: refresh continues at 2s even with many windows

**Gating Criteria**:
- Calculator test suite PASS (all math operations)
- System Monitor refresh test PASS (2s cycle sustained, no lag)
- Process list test PASS (window tracking accurate)

**Estimated Duration**: 2 weeks

---

## Phase 7: OS Services (Notifications + Settings + Launcher + Keyboard Shortcuts)

**Objective**: System-level services for full OS experience.

**Deliverables**:
- NotificationService.ts (toast queue, stack positioning, auto-dismiss)
- SettingsService.ts (settings UI, VFS persistence)
- KeyboardShortcuts.ts (global shortcut registry: Cmd+Space launcher, Cmd+Tab switcher)
- LauncherService.ts (app search overlay, Cmd+Space trigger)
- Settings: theme toggle (light/dark), dock position, auto-hide, font size
- Notifications: stack vertically (bottom-right), auto-dismiss after 3s
- Global shortcuts: all apps respond to common shortcuts (save, undo, quit)

**Acceptance Tests**:
1. Notification stacks 3+ toasts without overlap
2. Notification auto-dismiss 3s (or custom duration)
3. Notification actions (button clicks) trigger callbacks
4. Settings save theme choice, persist via VFS
5. Settings reload: theme matches saved preference
6. Keyboard shortcut Cmd+Space opens launcher
7. Launcher fuzzy search filters apps
8. Launcher Enter launches selected app
9. Keyboard shortcut Cmd+Q closes focused window
10. Global Ctrl+Z works in all apps (if supported)

**Gating Criteria**:
- Notification test PASS (stack, auto-dismiss, actions)
- Settings persistence test PASS (reload verification)
- Keyboard shortcut test PASS (global registry functional)

**Estimated Duration**: 2 weeks

---

## Phase 8: Polish (Animations + Edge Cases + Performance + Dual-Mode Audit + Token Compliance)

**Objective**: Production-ready OS with optimized perf and design compliance.

**Deliverables**:
- Performance audit: Lighthouse >= 90 (performance, accessibility, best practices)
- Animation polish: all keyframes smooth, no jank
- Edge cases: low memory, slow network, VFS unavailable, private browsing
- Dual-mode audit: light/dark side-by-side screenshots, Chromatic approval
- Token compliance audit: no inline colors, no token violations
- Accessibility audit: WCAG AA, keyboard navigation all apps
- Load time optimization: code splitting per app, lazy load bundles

**Acceptance Tests**:
1. Lighthouse Performance >= 90
2. Lighthouse Accessibility >= 95
3. Lighthouse Best Practices >= 90
4. Frame budget test 60fps (5 windows active, drag sustained)
5. Memory leak test 1000 notifications: no increase after GC
6. VFS unavailable fallback: OS still functional (memory mode)
7. Low memory (simulated): app termination graceful, no crash
8. Dark mode screenshot approved by design team
9. Light mode screenshot approved by design team
10. Token audit: zero violations (ESLint color rules)

**Gating Criteria**:
- All Lighthouse tests >= 90
- Performance test PASS (60fps sustained)
- Dual-mode approval (both modes Chromatic signed-off)
- Token compliance PASS (zero violations)

**Estimated Duration**: 2-3 weeks (testing + iteration)

---

## Cross-Cutting QA

All phases:
- VFS sync across windows (multi-tab edit, real-time update)
- Multi-window stability: 5+ windows, no memory leaks
- Theme switch mid-session: all widgets update tokens
- Error recovery: app crash recovers, WM continues
- Boot/shutdown clean: no orphaned timers or listeners

---

## Gate Summary

| Phase | Gate | Criteria |
|-------|------|----------|
| 0→1 | Tokens APPROVED | Chromatic + WCAG AA + token coverage |
| 1→2 | WM 60fps PASS | DevTools frame budget <= 16.67ms sustained |
| 2→3 | VFS CRUD PASS | All operations verified, fallback chain tested |
| 3→4 | Shell functional | Boot < 2s, dock smooth, panel responsive |
| 4→5 | Apps interactive | Commands work, VFS ops persist |
| 5→6 | Productivity PASS | Editor/viewer feature complete |
| 6→7 | Utilities PASS | Calc math + monitor metrics verified |
| 7→8 | Services ready | Shortcuts, settings, notifications functional |
| 8→Release | Lighthouse + Dual-Mode | >= 90 all audits, both modes approved |

---

*05-roadmap.md | WebOS | MAIS+ Framework v10.2.2*
