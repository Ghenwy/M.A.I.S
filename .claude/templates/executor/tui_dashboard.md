# Executor TUI Dashboard (GC4)

## E13: TUI Operations

### Trigger
- `--tui` flag: Opens TUI in NEW terminal window (DEFAULT - multi-monitor friendly)
- `--tui-inline` flag: Inline TUI in current terminal (blocks terminal)
- Auto-detect: If interactive terminal available AND no --tui flag, show progress bars only

### Library
`rich` (Python) or `textual` (Python) with ASCII fallback

### CRITICAL: ASCII-Only Compatibility (MANDATORY)
```
POWERSELL/ WINDOWS TERMINAL: ASCII 7-bit ONLY
NO Unicode box drawing (| + - work, but not double-line)
NO block characters (use # . - = instead)
NO emojis (use text markers: [OK] [ERR] [RUN] [WAIT])
NO special symbols (use ASCII alternatives)

PROGRESS BAR CHARACTERS:
  Filled: # (hash)
  Empty:  . (dot) or - (dash)
  Border: + - | (ASCII box)

STATUS MARKERS:
  [OK]   = completed successfully
  [ERR]  = failed/error
  [RUN]  = currently executing
  [WAIT] = pending/blocked
  [SKIP] = skipped

This ensures compatibility across:
  - Windows PowerShell 5.1
  - Windows PowerShell 7+
  - CMD
  - Git Bash
  - WSL
  - Linux terminals
  - macOS Terminal
```

### Launch Modes

**DETACHED MODE** (`--tui` - DEFAULT):
- TUI opens in SEPARATE window automatically
- Can be moved to secondary monitor
- Main terminal stays FREE for other work
- Reads from shared progress_executor.json
- Auto-refreshes every 500ms
- Closes automatically when execution completes

**INLINE MODE** (`--tui-inline`):
- Runs TUI in current terminal
- Blocks terminal until execution completes
- Ctrl+C to interrupt
- Use only when single terminal available

### Launch Commands

**CROSS-PLATFORM (RECOMMENDED)**:
```bash
# Detached mode (new window) - Unix
.claude/core/scripts/executor/launch-tui.sh

# Detached mode (new window) - Windows PowerShell
.claude\core\scripts\executor\launch-tui.ps1

# Inline mode (current terminal)
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/tui-dashboard.js --inline
```

**PLATFORM-SPECIFIC (fallback)**:
```bash
# Windows PowerShell
start powershell -NoExit -Command "node .claude/core/scripts/executor/tui-dashboard.js --project={project_id}"

# Windows CMD
start cmd /k "node .claude/core/scripts/executor/tui-dashboard.js --project={project_id}"

# macOS
osascript -e 'tell app "Terminal" to do script "node .claude/core/scripts/executor/tui-dashboard.js --project={project_id}"'

# Linux
xterm -e "node .claude/core/scripts/executor/tui-dashboard.js --project={project_id}" &

# Tmux (any)
tmux new-session -d -s mais-tui "node .claude/core/scripts/executor/tui-dashboard.js --project={project_id}"
```

### Data Source (Shared State)
Both modes read from:
- `.claude/Framework/commands/mais_executor/progress_executor.json`
- `.claude/Framework/commands/mais_executor/executor_memory.json`

This allows TUI to run in separate process while executor runs in main terminal.

### Layout (ASCII-Only)
```
+--------------------------------------------------+
| MAIS+ Executor v2.0 | web-dashboard-0001         |
+--------------------------------------------------+
| Status: [RUN] RUNNING                             |
| Progress: [##########..........] 43% (15/35)     |
| ETA: 12m 34s | Elapsed: 8m 12s                   |
+--------------------------------------------------+
| Current: SP-CORE-03 - Implement user auth        |
| Agent: mais_back_one                             |
| Phase: Core Implementation                       |
+--------------------------------------------------+
| Recent Log:                                      |
|   [OK] SP-SKELETON-01 - Project structure        |
|   [OK] SP-SKELETON-02 - Dependencies             |
|   [OK] SP-CORE-01 - Database models              |
|   [OK] SP-CORE-02 - API routes                   |
|   [RUN] SP-CORE-03 - User auth...                |
+--------------------------------------------------+
| Self-Healing: 0 retries | 0 patches             |
+--------------------------------------------------+
| [q] Quit  [p] Pause  [r] Retry  [s] Skip  [h] Help|
+--------------------------------------------------+
```

### Progress Bar Format (ASCII)
```
0%:   [....................................]
25%:  [##########..........................]
50%:  [####################................]
75%:  [#############################.......]
100%: [####################################]

Characters:
  [ ] = borders
  #   = completed
  .   = remaining
```

### Status Icons (ASCII-Only)
```
[RUN]  = Currently executing (yellow/bright)
[OK]   = Completed successfully (green)
[ERR]  = Failed with error (red)
[WAIT] = Waiting/blocked (cyan)
[SKIP] = Skipped (dim)
[PAUSE]= Paused (yellow)
```

### Keybindings
| Key | Action |
|-----|--------|
| q | Quit (with confirmation) |
| p | Pause execution |
| r | Retry current subphase |
| s | Skip current (with confirmation) |
| h | Show help overlay |
| up/down | Scroll log |

### Update Frequency
500ms (configurable)

### Color Support (when available)
```
Colors via ANSI escape codes (works in most terminals):
  - Green:  \x1b[32m (success)
  - Red:    \x1b[31m (error)
  - Yellow: \x1b[33m (warning/running)
  - Cyan:   \x1b[36m (info)
  - Dim:    \x1b[2m (muted)
  - Reset:  \x1b[0m

If NO color support detected: fallback to plain ASCII with markers
```

### Graceful Degradation
```
IF terminal supports Unicode AND color: full experience
IF terminal supports color only: colored ASCII
IF terminal is plain (CMD/old PS): plain ASCII with markers

Detection:
  - Check $env:TERM (Windows)
  - Check $TERM (Unix)
  - Test color capability
  - Fallback gracefully
```
