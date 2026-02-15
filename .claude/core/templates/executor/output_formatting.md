# Executor Output Formatting

## ANSI Color Codes (Gem 3)

```
GREEN  = \033[32m  # SUCCESS, COMPLETED
YELLOW = \033[33m  # RUNNING, IN_PROGRESS
RED    = \033[31m  # FAILED, BLOCKED, ERROR
CYAN   = \033[36m  # INFO, CHECKPOINT
MAGENTA= \033[35m  # AGENT DISPATCH
RESET  = \033[0m   # Reset color
BOLD   = \033[1m   # Emphasis
```

### Usage Patterns
```
LOG_SUCCESS: "{GREEN}[OK]{RESET} Subphase {id} completed"
LOG_ERROR:   "{RED}[FAIL]{RESET} {error_code}: {message}"
LOG_INFO:    "{CYAN}[INFO]{RESET} {message}"
LOG_AGENT:   "{MAGENTA}[AGENT]{RESET} Dispatching {agent_name}"
LOG_HEAL:    "{CYAN}[HEAL]{RESET} {message}"
LOG_WARN:    "{YELLOW}[WARN]{RESET} {message}"
```

---

## Progress Display (Gem 2)

### Format
```
[{status_icon}] {current}/{total} | {phase} | ETA: {eta} | {bar}
```

### Status Icons
| Status | Icon |
|--------|------|
| RUNNING | ○ |
| SUCCESS | ● |
| FAILED | ✗ |
| BLOCKED | ◌ |

### Progress Bar
```
completed = 15, total = 35
bar = [████████░░░░░░░░░░░░] 43%
```

### ETA Calculation
```
avg_time_per_subphase = total_elapsed / completed
remaining = total - completed
eta_seconds = avg_time_per_subphase * remaining
eta_formatted = format_duration(eta_seconds)  # "12m 34s"
```

### Display Interval
After each subphase completion
