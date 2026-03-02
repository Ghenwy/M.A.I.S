# 06 - Risk Register
## WebOS | MAIS+ Framework v10.2.2

---

## Overview

Identified risks categorized by domain: Technical (5), Performance (3), Brand Compliance (3).

Risk impact scale: CRITICAL > HIGH > MEDIUM > LOW
Risk probability: HIGH > MEDIUM > LOW

Mitigation strategies provided for all CRITICAL + HIGH risks.

---

## TECHNICAL RISKS

### RISK-T1: Z-Index Stacking Context Fragmentation

**Description**: CSS `backdrop-filter` property creates a new stacking context, disrupting z-index layering. Windows with glass effects may render behind other windows unexpectedly.

**Impact**: HIGH
**Probability**: HIGH
**Trigger**: Use of glass morphism surfaces (--os-glass-* utilities) on window surfaces.

**Root Cause**: CSS Stacking Contexts spec: certain properties (opacity, filter, backdrop-filter, transform, position) create new stacking contexts, bypassing parent z-index hierarchy.

**Symptom**: Window with z-index: 5000 appears behind z-index: 1000 if parent has backdrop-filter.

**Mitigation**:
1. Portal pattern: render glass surfaces outside normal DOM tree (separate portal mount)
2. ZIndexManager enforces strict layering:
   ```typescript
   const ZIndexLayers = {
     BASE: 100,
     WINDOW: 1000,
     OVERLAY: 5000,
     MODAL: 8000,
     TOAST: 9000,
     CURSOR: 9999
   };
   ```
3. No backdrop-filter on window elements; only on separate glass container layer
4. Test: render 3 windows + modals, verify stacking with DevTools computed z-index

**Owner**: Window Manager Team
**Target**: Phase 1
**Status**: PENDING

---

### RISK-T2: IPC EventBus Memory Leaks

**Description**: Application windows subscribe to EventBus events without unsubscribing on close. Listeners accumulate in memory, leaking ~2KB per window per listener.

**Impact**: HIGH
**Probability**: MEDIUM
**Trigger**: Open/close 50+ application windows.

**Symptom**: Memory usage increases 100KB+ without garbage collection. Eventually, browser becomes unresponsive.

**Mitigation**:
1. Unsubscribe token pattern (mandatory):
   ```typescript
   const unsubscribe = ipc.on('window:focus', handler);
   // On component unmount:
   unsubscribe();
   ```
2. WeakRef cleanup registry: track listeners, auto-cleanup on target GC
3. Svelte `onDestroy` hook mandatory in all components using EventBus
4. Linter rule: flag EventBus.on() without paired unsubscribe
5. Test: open/close 50 terminals, memory stable after GC

**Owner**: IPC Team
**Target**: Phase 2
**Status**: PENDING

---

### RISK-T3: IndexedDB Availability Silent Failure

**Description**: IndexedDB unavailable in private/incognito mode, iOS Safari (ITP), strict Firefox policies. VFS falls back to localStorage without user notification, reducing capacity from 100MB to 5MB. User unaware of limitation.

**Impact**: CRITICAL
**Probability**: MEDIUM
**Trigger**: User opens WebOS in private mode or on iOS Safari.

**Symptom**: File operations succeed (small files), fail silently on large files (>5MB). Data loss risk if user saves large file, closes, reopens.

**Mitigation**:
1. VFS probe at boot:
   ```typescript
   const probe = await vfs.probe(); // write test 1KB, timeout 500ms
   if (!probe) {
     // Fall back to localStorage, show warning banner
     banner.show("File system limited to 5MB — use standard mode for full capacity");
   }
   ```
2. Graceful degradation: all operations functional, just smaller limit
3. Warning banner on app load (dismissible, persistent via localStorage)
4. VFS `getBackendLevel()` returns 0 (IDB) | 1 (localStorage) | 2 (memory)
5. Terminal/file explorer show storage status in status bar
6. Test: private mode detection, warning display, fallback ops verified

**Owner**: VFS Team
**Target**: Phase 2
**Status**: PENDING

---

### RISK-T4: Svelte Shadow DOM Token Inheritance Gap

**Description**: CSS Custom Properties (tokens) defined on `:root` do not pierce Shadow DOM boundary. Svelte components in Shadow DOM cannot access --os-* tokens, breaking styling.

**Impact**: HIGH
**Probability**: HIGH
**Trigger**: Each app runs in Shadow DOM for style isolation.

**Symptom**: App UI colors wrong, text unreadable (wrong --os-text-primary resolved to browser defaults).

**Mitigation**:
1. Define all --os-* tokens on `:root` (light + dark modes)
2. Svelte components use `:host` CSS to inherit tokens:
   ```css
   :host {
     /* Inherit from :root via slots */
     --os-text-primary: var(--os-text-primary);
     --os-surface-raised: var(--os-surface-raised);
     /* All 50+ OS tokens */
   }
   ```
3. Alternative: inject token CSS into Shadow DOM document
4. Test: render component in Shadow DOM, verify token resolution via DevTools computed styles

**Owner**: Component Library Team
**Target**: Phase 0
**Status**: PENDING

---

### RISK-T5: Animation Frame Budget Exceeded (Low-End Hardware)

**Description**: Complex animations (drag, resize, multiple toasts, dock bounce) consume > 16.67ms per frame on low-end devices (2-core, 2GB RAM), causing jank and dropped frames.

**Impact**: MEDIUM
**Probability**: MEDIUM
**Trigger**: 5+ windows open + drag + slideshow running simultaneously.

**Symptom**: Frame drops visible, drag feels sluggish, dock bounce stutters.

**Mitigation**:
1. `will-change: transform` only during drag (add on pointerdown, remove on pointerup)
2. Transform operations use translate3d() only (GPU-accelerated), no layout reflows
3. RAF with delta throttle:
   ```typescript
   let lastTime = 0;
   const dragHandler = (e) => {
     const now = Date.now();
     if (now - lastTime < 16) return; // skip frame
     lastTime = now;
     updatePosition(e);
   };
   ```
4. Reduce animation count: no simultaneous animations (dock + window + toast)
5. DevTools Performance profiling mandatory for drag/resize (target: 60fps sustained)
6. Test: low-end device simulation (DevTools throttling 4x slowdown)

**Owner**: Animation Team
**Target**: Phase 1
**Status**: PENDING

---

## PERFORMANCE RISKS

### RISK-P1: 60fps Drag Budget on Mid-Range Hardware

**Description**: Window drag operation must complete within 16.67ms per frame (60fps). Mid-range hardware (Intel i5, 8GB RAM) may exceed budget if DOM updates or style recalculations occur.

**Impact**: HIGH
**Probability**: MEDIUM
**Trigger**: Drag window with complex children (Terminal with many lines, Text Editor with large file).

**Symptom**: Frame drops (58-59fps), visible jank, drag feels sticky.

**Measurement**: DevTools Performance tab, "Frame time" metric. Target: <= 16.67ms consistently.

**Mitigation**:
1. Use `transform: translate3d()` exclusively (no left/top changes)
2. Batch DOM updates (debounce window title updates)
3. RAF scheduling with delta throttle (16ms minimum frame time)
4. Performance.mark() before/after drag handler
5. DevTools trace: drag 1000px, verify frame time stays <= 16.67ms
6. Profiling gate: must pass before Phase 1 release

**Owner**: Window Manager Team
**Target**: Phase 1 (Acceptance Test)
**Status**: PENDING

---

### RISK-P2: VFS IndexedDB Latency (Large Files > 1MB)

**Description**: Reading/writing large files (>1MB) to IndexedDB may block main thread, causing UI freeze (>100ms visible).

**Impact**: MEDIUM
**Probability**: MEDIUM
**Trigger**: Open 5MB image in Image Viewer, save 2MB file in Text Editor.

**Symptom**: 200ms+ UI freeze, notifications delay, scroll lag.

**Measurement**: VFS.read() duration via PerformanceObserver. Target: < 50ms for 1MB.

**Mitigation**:
1. Chunked reads (64KB chunks, async iteration)
2. Web Worker for large I/O (offload from main thread)
3. Progressive load: display partial results while loading
4. Timeout safeguard: cancel read if > 5s (fallback to error state)
5. Benchmark: read 5MB file, measure frame drop (target: < 100ms)
6. Cache frequently-accessed files (LRU cache, 10MB limit)

**Owner**: VFS Team
**Target**: Phase 2
**Status**: PENDING

---

### RISK-P3: App-Switch Latency > 100ms

**Description**: User clicks app icon in dock, window appears with latency > 100ms. Perceived performance suffers, app feels slow.

**Impact**: MEDIUM
**Probability**: MEDIUM
**Trigger**: Click terminal icon, wait for window to render.

**Symptom**: 200ms+ delay, perceived unresponsiveness.

**Measurement**: PerformanceObserver mark "app-show" to "first-paint". Target: < 100ms.

**Mitigation**:
1. Eager app bundle splitting: lazy load only non-critical features
2. Service Worker caching: cache app bundles
3. Shadow DOM paint cost: profile with DevTools, optimize styles
4. Minimize initial render: defer non-critical DOM (virtualization)
5. Benchmark gate: 100ms target for app switch (dock click to visible window)

**Owner**: Build + Performance Team
**Target**: Phase 8
**Status**: PENDING

---

## BRAND COMPLIANCE RISKS

### RISK-B1: Marketing Token Contamination

**Description**: Developers use green hex #6DBE45 (marketing variant) instead of MAIS brand green #32CD32 (--os-success). Over time, color palette diverges from design system, brand inconsistency.

**Impact**: MEDIUM
**Probability**: MEDIUM
**Trigger**: Developer hardcodes hex color instead of token variable.

**Symptom**: Side-by-side screenshots show mismatched greens, brand looks unprofessional.

**Mitigation**:
1. ESLint rule: flag hex color literals in .ts / .svelte files
   ```
   no-restricted-syntax: {
     patterns: [
       { selector: "Literal[value=/^#/]", message: "Use MAIS tokens, not hex" }
     ]
   }
   ```
2. Pre-commit hook: reject color hex in source files
3. Code review: every PR checked for inline colors
4. Documentation: "Use --os-success, not #32CD32"
5. Test: ESLint run, zero violations in CI

**Owner**: Design System Team
**Target**: Phase 0 (CI integration)
**Status**: PENDING

---

### RISK-B2: Light Mode Regression

**Description**: Dark mode receives majority of development attention + testing. Light mode neglected, visual bugs (contrast, readability) introduced but not caught.

**Impact**: HIGH
**Probability**: MEDIUM
**Trigger**: New component added, light mode styling incomplete or untested.

**Symptom**: Light mode screenshot shows wrong colors, unreadable text on white-ish background.

**Mitigation**:
1. Phase 0 acceptance test: side-by-side screenshots of both modes, designer approval required
2. Chromatic visual regression snapshots: every PR generates both light/dark screenshots
3. WCAG AA contrast ratio audit: both modes checked (ratio >= 4.5:1)
4. Testing requirement: tests run in both modes (dual loop)
5. Code review: light mode explicitly verified before merge

**Owner**: QA + Design Team
**Target**: Phase 0 (mandatory approval)
**Status**: PENDING

---

### RISK-B3: Token Drift Under Svelte Scoped Styles

**Description**: Svelte component developer redefines --os-* inline (convenience), breaking inheritance. Over time, cascading redefinitions cause tokens to diverge from single source of truth (:root).

**Impact**: MEDIUM
**Probability**: MEDIUM
**Trigger**: Developer writes `--os-text-primary: red;` in component scope.

**Symptom**: Component renders with wrong color, inconsistent with rest of UI.

**Mitigation**:
1. Policy: --os-* variables always via CSS inheritance from :root, zero inline redefinitions
2. Linter: flag `--os-*` assignments in component scope
3. Documentation: "Tokens inherit from :root — do not redefine"
4. Code review: every inline token assignment rejected
5. Token audit: search codebase for redefinitions, cleanup

**Owner**: Design System Team
**Target**: Phase 0
**Status**: PENDING

---

## Risk Tracking

All risks tracked in this document. Status updates after each phase gate:

- PENDING: Not yet addressed
- IN_PROGRESS: Mitigation in progress
- MITIGATED: Mitigation complete, risk level reduced
- CLOSED: Risk eliminated or accepted

Regular review: after each phase completion, reassess risks and update mitigation strategies.

---

*06-risks.md | WebOS | MAIS+ Framework v10.2.2*
