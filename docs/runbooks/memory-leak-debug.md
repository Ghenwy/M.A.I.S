# Memory Leak Debug Runbook

## Symptoms
- Growing heap size in DevTools
- Sluggish UI after extended use
- Browser tab crash

## Diagnosis

### STEP-001: Heap Snapshot
1. Open Chrome DevTools > Memory
2. Take heap snapshot
3. Open/close target app 10x
4. Take another snapshot
5. Compare: look for growing detached DOM nodes

**Expected**: Heap size returns to baseline after app close.

**On Failure**: If heap grows continuously, proceed to STEP-002.

### STEP-002: Check Listeners
```js
// In console
getEventListeners(document.body)
```

**Expected**: Listeners removed after app destroy.

**On Failure**: If listeners persist, identify component missing cleanup.

### STEP-003: Check Intervals
```js
// Add to Boot.ts
window.__DEBUG_INTERVALS__ = globalTimers;
// Then inspect in console
window.__DEBUG_INTERVALS__
```

**Expected**: All intervals cleared after app close.

**On Failure**: Identify orphaned setInterval calls.

## Common Fixes
1. Missing destroy() call on app close
2. Forgotten clearInterval/clearTimeout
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
Heap should return to baseline after app close.

---
*MAIS+ Framework | Runbook: Memory Leak Debug | 2026-03-09*
