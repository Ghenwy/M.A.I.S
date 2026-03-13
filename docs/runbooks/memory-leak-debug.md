# Memory Leak Debug Runbook

**Service**: WebOS browser application (agent-lab, mais-dashboard, webos)
**Severity**: P3 Medium
**MTTR Target**: < 2 hours
**Owner**: mais_front_one (frontend domain)
**Status**: VERIFIED (2026-03-12)
**Last Verified**: 2026-03-12

---

## Symptoms

- Growing heap size in DevTools
- Sluggish UI after extended use
- Browser tab crash

---

## Diagnosis

### STEP-001: Heap Snapshot

**Action**: Capture heap snapshots before and after app cycle to detect growing detached DOM nodes.

**Command**:

```text
1. Open Chrome DevTools > Memory tab
2. Click "Take Snapshot"
3. Open/close target app 10x in rapid succession
4. Click "Take Snapshot" again
5. In the second snapshot: set filter to "Detached" to see detached DOM nodes
6. Compare retained heap size between snapshots
```

**Expected**: Heap size returns to baseline after app close. No growing detached DOM nodes.

**On Failure**: If heap grows continuously (> 10% increase per cycle), proceed to STEP-002. If DevTools unavailable, use `performance.memory.usedJSHeapSize` in browser console.

---

### STEP-002: Check Event Listeners

**Action**: Verify event listeners are cleaned up after app destroy.

**Command**:

```js
// In browser console (Chrome DevTools)
getEventListeners(document.body)
```

**Expected**: Empty object `{}` or only framework-level listeners after app is destroyed.

**On Failure**: If listeners persist after app destroy, identify the component missing cleanup. Search source for `addEventListener` without corresponding `removeEventListener` in `destroy()` or `onDestroy()` lifecycle.

---

### STEP-003: Check Orphaned Intervals

**Action**: Detect orphaned setInterval/setTimeout calls not cleared on app close.

**Command**:

```js
// Add to Boot.ts TEMPORARILY for debugging (remove before commit)
window.__DEBUG_INTERVALS__ = globalTimers;
// Then inspect in console after app close:
window.__DEBUG_INTERVALS__
```

**Expected**: All intervals cleared after app close. `window.__DEBUG_INTERVALS__` should be empty or undefined.

**On Failure**: If intervals persist, identify the component with orphaned `setInterval` calls. Apply fix pattern below. Remove debug code before committing.

---

## Common Fixes

1. Missing `destroy()` call on app close
2. Forgotten `clearInterval`/`clearTimeout`
3. Closures holding references to large objects
4. Event listeners not removed

## Fix Pattern

```typescript
// Add to component
private timers = new Set<ReturnType<typeof setInterval>>();

// On interval creation
const timer = setInterval(() => {}, 1000);
this.timers.add(timer);

// In destroy()
this.timers.forEach(t => clearInterval(t));
this.timers.clear();
```

## Verification

Heap should return to baseline after app close. Run STEP-001 again after applying fix to confirm.

---

MAIS+ Framework | Runbook: Memory Leak Debug | Status: VERIFIED | 2026-03-12
