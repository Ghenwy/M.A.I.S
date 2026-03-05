---
name: mais-dashboard
description: MAIS+ Dashboard launcher with dynamic mode selection. Prompts user to choose between Web or TUI dashboard for real-time executor monitoring.
user-invokable: true
---

# Skill: mais_dashboard

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Mode (1=Web/2=TUI), optional port (default: 3333) |
| **Outputs** | URL http://localhost:3333 (web) or terminal session (TUI) |
| **Quality Gates** | Server starts without port conflict, executor data accessible |
| **Error Codes** | DASH-001 (port in use), DASH-002 (executor data not found), DASH-003 (browser launch failed) |

## Description

MAIS+ Dashboard launcher with dynamic mode selection. Prompts user to choose between Web or TUI dashboard for real-time executor monitoring.

## Invocation

```
/mais_dashboard
```

## Workflow

### Step 1: Mode Selection

Ask user to select dashboard mode:

```
Which dashboard mode do you want to launch?

1. Web Dashboard (Browser-based, SSE real-time)
2. TUI Dashboard (Terminal-based, ASCII-only)

[1/2]:
```

### Step 2: Launch Selected Mode

#### Option 1: Web Dashboard

**Actions**:
1. Start the dashboard web server:
   ```bash
   node .claude/core/scripts/executor/dashboard/dashboard-server.js --port=3333
   ```

2. Open browser to `http://localhost:3333`

3. Inform user:
   - URL: http://localhost:3333
   - SSE endpoint: http://localhost:3333/events
   - API endpoints: /api/metrics, /api/state, /health
   - Press Ctrl+C to stop server

**Fallback**: If browser fails to open, provide URL for manual navigation.

#### Option 2: TUI Dashboard

**Actions**:
1. Check if running in inline mode (VSCode extension):
   ```bash
   # Inline mode (same terminal)
   node .claude/core/scripts/executor/tui-dashboard.js --inline

   # OR new window mode (separate terminal)
   node .claude/core/scripts/executor/launch-tui.js
   ```

2. Inform user:
   - Keybindings: q=Quit, p=Pause, r=Retry, s=Skip, h=Help
   - Refresh: 500ms
   - Press Ctrl+C to exit

**Requirements**: Requires `progress_executor.json` to exist.

### Step 3: Error Handling

| Error | Solution |
|-------|----------|
| Port 3333 in use | Ask to use different port or kill existing process |
| progress_executor.json not found | Inform user to run `/mais_executor` first |
| Browser not available | Provide URL for manual navigation |

## Technical Details

### Web Dashboard Stack

| Component | Technology |
|-----------|------------|
| Server | Node.js HTTP + SSE |
| Frontend | Vanilla HTML/CSS/JS |
| Real-time | Server-Sent Events |
| Styling | MAIS+ Design System (mais-navy, mais-blue) |

### TUI Dashboard Stack

| Component | Technology |
|-----------|------------|
| Framework | Node.js (native) |
| Output | ASCII-only (100% compatible) |
| Refresh | 500ms polling |
| Colors | ANSI (auto-detected) |

### File Locations

```
.claude/core/scripts/executor/
+-- tui-dashboard.js           # TUI implementation
+-- launch-tui.js              # TUI launcher (new window)
+-- dashboard/
    +-- dashboard-server.js    # Web server + SSE
    +-- dashboard-web.html     # Web UI
    +-- dashboard-events.js    # Event bus
    +-- dashboard-state.js     # State manager
    +-- dashboard-metrics.js   # Metrics collector
```

## Integration Points

- **Event Bus**: Shared between TUI and Web
- **State Manager**: Zustand-like store
- **Metrics Collector**: Memory, agents, commands, performance

## Examples

### Example 1: Web Dashboard

```
User: /mais_dashboard

Claude: Which dashboard mode?

1. Web Dashboard
2. TUI Dashboard

User: 1

Claude: Starting Web Dashboard...
Server running at http://localhost:3333
Opening browser...

[Dashboard Web Server]
URL: http://localhost:3333
SSE: http://localhost:3333/events
Press Ctrl+C to stop
```

### Example 2: TUI Dashboard

```
User: /mais_dashboard

Claude: Which dashboard mode?

1. Web Dashboard
2. TUI Dashboard

User: 2

Claude: Starting TUI Dashboard...

[Launches TUI in terminal]
Keybindings: q=Quit, p=Pause, r=Retry, s=Skip, h=Help
```

## Quality Gates

- [ ] Web server starts successfully
- [ ] Browser opens automatically (or URL provided)
- [ ] TUI displays correctly in terminal
- [ ] SSE connection established
- [ ] Metrics displayed in real-time
- [ ] Graceful shutdown on Ctrl+C

## Dependencies

- Node.js 18+
- No external npm packages required (native HTTP, fs, events)

## See Also

- RESEARCH-02: Dashboard Architecture
- `/tui` - Direct TUI launch command
- `.claude/core/scripts/executor/dashboard/` - Dashboard modules
