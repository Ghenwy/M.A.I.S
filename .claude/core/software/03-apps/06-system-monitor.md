# 06 - System Monitor App
## WebOS | MAIS+ Framework v10.2.2

---

## Purpose

System resource monitor with KSysGuard (KDE) + Activity Monitor (macOS) aesthetic. Real-time CPU, memory, and process visualization.

---

## App Manifest

```typescript
{
  id: 'system-monitor',
  name: 'System Monitor',
  version: '1.0.0',
  description: 'Monitor CPU, memory, and running processes',
  icon: 'src/apps/system-monitor/icon.svg',
  category: 'system',
  entrypoint: 'src/apps/system-monitor/SystemMonitor.svelte',
  windowDefaults: {
    width: 900,
    height: 600,
    minWidth: 400,
    minHeight: 300,
    resizable: true,
    centered: true
  },
  permissions: {
    ipc: ['window:open', 'window:close', 'notification:show']
  }
}
```

---

## Layout

### Full Mode

```
[CPU Ring | Memory Bars] (top, responsive grid)
[Process List - Virtual Windows] (bottom, scrollable)
[Refresh: 2s, Mini Mode Toggle]
```

### Mini Mode (compact)

```
[CPU Ring | Memory Bars] (minimal size, only)
[Process List hidden]
[Toggle to expand]
```

---

## Components

### CPU Ring Gauge

**Visualization**:
- Ring/donut chart, animated stroke-dasharray
- Center displays: CPU % (large text) + "usage" label

**Metrics**:
- Single metric: total CPU usage (0-100%)
- Update interval: 2s with transition animation
- Color mapping:
  - Low (0-30%): --os-info (cyan)
  - Medium (30-60%): --os-accent (blue)
  - High (60-90%): --os-warning (yellow)
  - Critical (90-100%): --os-error (red)

**Animation**:
- Stroke animates over 2s on each refresh
- ease-smooth easing
- Smooth gauge fill effect

### Memory Bars (Stacked)

**Proportional bars showing**:
- Used: --os-accent
- Cached: --os-info
- Free: --os-border-subtle (outline only)

**Display**:
- 3 labeled bars or single stacked bar
- Labels: "8.2 GB used | 2.1 GB cached | 5.7 GB free"
- Total capacity at top: "16 GB"
- Percentage for each segment

**Animation**:
- Bars animate height over 2s on refresh
- ease-smooth easing

---

## Process List (Virtual)

### Virtual Process Model

In WebOS, "processes" = open windows from Window Manager state.

Each process row displays:
- Process ID: window.id.slice(0, 8)
- Name: window.appId
- Title: window.title (optional)
- Memory: Simulated, 0-50MB based on app type
- CPU: Simulated, 0-5% based on recent activity
- Kill button: closes window via IPC

### Columns

| Column | Width | Content | Sortable |
|--------|-------|---------|----------|
| PID | 80px | window ID (8 chars) | Yes |
| App | 120px | app ID (kebab-case) | Yes |
| Title | 300px | window title | Yes |
| Memory | 80px | MB (simulated) | Yes |
| CPU | 60px | % (simulated) | Yes |
| Action | 50px | Kill button | No |

### Virtual Process Metrics

Simulated based on app type:

| App | Base Memory | Base CPU | Activity Mult |
|-----|------------|----------|-----------------|
| file-explorer | 8 MB | 0.5% | ×1 |
| terminal | 12 MB | 1% | ×2 |
| text-editor | 6 MB | 0.2% | ×1.5 |
| image-viewer | 25 MB | 0.8% | ×3 |
| calculator | 2 MB | 0.1% | ×1 |
| system-monitor | 15 MB | 0.3% | ×0 |

Activity multiplier increases if window is focused or was recently used.

### Interactions

- Click header to sort (asc/desc toggle)
- Click "Kill" to close window (no confirmation)
- Select row: highlights in --os-accent-subtle
- Double-click: bring window to front (future)

---

## Refresh Cycle (2s)

```typescript
setInterval(() => {
  // 1. Fetch WM state for open windows
  const windows = getOpenWindows();

  // 2. Calculate CPU usage (simulated)
  cpuPercent = calculateSimulatedCPU(windows);

  // 3. Calculate memory (simulated)
  memoryUsage = calculateSimulatedMemory(windows);

  // 4. Update process list
  processes = windows.map(w => ({
    pid: w.id.slice(0, 8),
    app: w.appId,
    title: w.title,
    memory: getVirtualMemory(w),
    cpu: getVirtualCPU(w),
  }));

  // 5. Animate transitions (2s duration)
  animateGauges();

}, 2000);
```

---

## Mini Mode

**Toggle**: Button in toolbar (two-panel icon)

**Compact Display**:
- Smaller CPU ring (80px vs 120px)
- Memory bars condensed to single row
- Process list hidden
- Height: 150px fixed
- Can float as dock widget (future feature)

**Transition**:
- Smooth expand/collapse animation
- Process list slides in/out

---

## IPC Integration

### Window Queries

```typescript
// Listen for window open/close
ipc.on('window:open', (event) => {
  processes.push(mapWindowToProcess(event));
  rerender();
});

ipc.on('window:close', (event) => {
  processes = processes.filter(p => p.pid !== event.windowId.slice(0, 8));
  rerender();
});

ipc.on('window:focus', (event) => {
  // Increase CPU/memory metrics for focused window (simulation)
  updateProcessMetrics(event.windowId);
});
```

### Process Kill

```typescript
// Kill button action
killProcess(pid) {
  const windowId = pidToWindowId(pid);
  ipc.emit('window:close', { windowId });
}
```

---

## Error Handling

### L1 — No Windows Open
- State: `empty_processes`
- Display: "No processes running" message
- CPU: 0%, Memory: minimal
- List: Empty state with centered text

### L2 — Data Stale (refresh delayed)
- State: `stale_data`
- Indication: Dim process list, show "data stale" badge
- Action: Manual refresh button or wait for next cycle

### L3 — WM State Corrupted
- State: `process_list_corrupt`
- Display: Error notification "Unable to fetch process list"
- Fallback: Show CPU/memory rings, hide process list
- Action: Retry button

### L4 — IPC Unavailable
- State: `ipc_error`
- Banner: "System Monitor requires IPC — functionality limited"
- Behavior: Show mock data (static rings), disable kill

---

## Component States

| State | Trigger | Display | Interactions |
|-------|---------|---------|--------------|
| loading | App launch | Spinner center | Disabled |
| monitoring | Data ready | All widgets visible | All enabled |
| stale_data | No refresh >5s | Dim widgets | Retry button |
| empty_processes | No windows open | "No processes" msg | Refresh only |
| process_list_corrupt | WM state fails | CPU/mem ok, list hidden | Refresh only |
| ipc_error | IPC unavailable | "IPC unavailable" banner | Read-only |
| mini_mode | Toggle clicked | Compact view | Expand only |

---

## Visual Styling (MAIS Tokens)

```css
/* Monitor container */
.system-monitor {
  background: var(--os-surface-base);
  display: flex;
  flex-direction: column;
  gap: var(--os-space-4);
  padding: var(--os-space-4);
}

/* Top panel: Gauges */
.gauge-panel {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--os-space-6);
  padding: var(--os-space-4);
  background: var(--os-surface-soft);
  border-radius: var(--os-radius-lg);
  border: 1px solid var(--os-border-subtle);
}

/* CPU Ring */
.cpu-ring {
  position: relative;
  width: 120px;
  height: 120px;
  margin: 0 auto;
}

.cpu-ring svg {
  width: 100%;
  height: 100%;
}

.cpu-ring circle.background {
  stroke: var(--os-border-subtle);
  stroke-width: 8;
  fill: none;
}

.cpu-ring circle.foreground {
  stroke: var(--os-info); /* Color varies by usage */
  stroke-width: 8;
  fill: none;
  stroke-dasharray: 0 1000;
  transition: stroke-dasharray var(--os-dur-normal) var(--os-ease-smooth);
}

.cpu-ring text {
  font-size: 24px;
  font-weight: var(--os-weight-semibold);
  fill: var(--os-text-primary);
  text-anchor: middle;
  dominant-baseline: middle;
}

.cpu-ring text.label {
  font-size: 12px;
  fill: var(--os-text-muted);
}

/* Memory bars */
.memory-bars {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--os-space-2);
}

.memory-bar-row {
  display: flex;
  align-items: center;
  gap: var(--os-space-3);
}

.memory-bar-label {
  min-width: 60px;
  font-size: var(--os-text-sm);
  color: var(--os-text-muted);
  font-weight: var(--os-weight-medium);
}

.memory-bar {
  flex: 1;
  height: 20px;
  background: var(--os-surface-sunken);
  border-radius: var(--os-radius-sm);
  overflow: hidden;
  border: 1px solid var(--os-border-subtle);
}

.memory-bar-fill {
  height: 100%;
  background: linear-gradient(
    90deg,
    var(--os-accent) 0%,
    var(--os-accent-hover) 100%
  );
  transition: width var(--os-dur-normal) var(--os-ease-smooth);
}

.memory-bar-cached {
  background: var(--os-info);
  margin-left: 0;
}

/* Process list */
.process-list {
  flex: 1;
  background: var(--os-surface-soft);
  border-radius: var(--os-radius-lg);
  border: 1px solid var(--os-border-subtle);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.process-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--os-text-sm);
}

.process-table thead {
  background: var(--os-surface-raised);
  border-bottom: 1px solid var(--os-border-subtle);
  position: sticky;
  top: 0;
}

.process-table th {
  padding: var(--os-space-3);
  text-align: left;
  font-weight: var(--os-weight-semibold);
  color: var(--os-text-secondary);
  cursor: pointer;
  user-select: none;
}

.process-table th:hover {
  background: var(--os-wash-accent);
}

.process-table tbody {
  overflow-y: auto;
}

.process-table tr {
  border-bottom: 1px solid var(--os-border-subtle);
  transition: background var(--os-dur-fast) var(--os-ease-default);
}

.process-table tr:hover {
  background: var(--os-wash-neutral);
}

.process-table tr.selected {
  background: var(--os-accent-subtle);
  border-color: var(--os-accent);
}

.process-table td {
  padding: var(--os-space-3);
  color: var(--os-text-primary);
  font-family: var(--os-font-mono);
}

.process-table td.metric {
  text-align: right;
  color: var(--os-text-muted);
}

/* Kill button */
.kill-button {
  background: var(--os-error-subtle);
  color: var(--os-error);
  border: 1px solid var(--os-border-subtle);
  padding: var(--os-space-1) var(--os-space-2);
  border-radius: var(--os-radius-sm);
  cursor: pointer;
  font-size: var(--os-text-xs);
  transition: background var(--os-dur-fast) var(--os-ease-default);
}

.kill-button:hover {
  background: var(--os-error);
  color: var(--os-accent-on);
}

/* Empty state */
.empty-processes {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  color: var(--os-text-muted);
  font-size: var(--os-text-lg);
}

/* Mini mode */
.system-monitor.mini-mode {
  height: auto;
}

.system-monitor.mini-mode .process-list {
  display: none;
}

.system-monitor.mini-mode .gauge-panel {
  grid-template-columns: repeat(2, 1fr);
}

/* Stale data indicator */
.stale-data-badge {
  background: var(--os-warning-subtle);
  color: var(--os-warning);
  padding: var(--os-space-1) var(--os-space-2);
  border-radius: var(--os-radius-sm);
  font-size: var(--os-text-xs);
  font-weight: var(--os-weight-semibold);
}
```

---

*06-system-monitor.md | WebOS | MAIS+ Framework v10.2.2*
