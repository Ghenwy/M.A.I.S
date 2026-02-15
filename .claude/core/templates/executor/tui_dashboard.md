# Executor TUI Dashboard (GC4)

## E13: TUI Operations

### Trigger
`--tui` flag OR interactive terminal available

### Library
`rich` (Python) or `textual` (Python)

### Launch
Split terminal or new pane

### Layout
```
+-------------------------------------------------+
| MAIS+ Executor v2.0 | {project_id}             |
+-------------------------------------------------+
| Status: {status_icon} {status}                  |
| Progress: [████████░░░░░░░░░░] 43% (15/35)     |
| ETA: 12m 34s | Elapsed: 8m 12s                 |
+-------------------------------------------------+
| Current: {subphase_id} - {subphase_name}       |
| Agent: {agent_name}                             |
| Phase: {phase_name}                             |
+-------------------------------------------------+
| Recent Log:                                     |
| [OK] SP-CORE-01 completed                      |
| [OK] SP-CORE-02 completed                      |
| [RUN] SP-CORE-03 executing...                  |
+-------------------------------------------------+
```

### Keybindings
| Key | Action |
|-----|--------|
| q | Quit (with confirmation) |
| p | Pause |
| r | Retry current |
| s | Skip current (with confirmation) |
| h | Show help |

### Update Frequency
500ms
