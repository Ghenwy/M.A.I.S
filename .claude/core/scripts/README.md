# Scripts - MAIS+ Framework v9.9.1

Operational JavaScript tools for framework operations. Zero external dependencies.

---

## Purpose

Core scripts provide the executable infrastructure for MAIS+:
- Memory management
- Executor monitoring
- Changelog generation
- Preflight checks
- Setup and initialization

---

## Structure

```
.claude/core/scripts/
|-- README.md              # This file
|-- a11y/                  # Accessibility tools
|-- build/                 # Build utilities
|-- changelog/             # Changelog generation
|-- toon/                  # TOON optimization
|-- executor/              # TUI dashboard, launcher
|-- legion/                # Legion agent sync
|-- operativa/             # Memory management
|-- planning/              # PRD engine, complexity analyzer
|-- preflight/             # Preflight checks
|-- research/              # Research aggregation
|-- setup/                 # Framework init, MCP setup
|-- toon/                  # TOON optimization
```

---

## Script Categories

### Setup (setup/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `mais-start.js` | Framework initialization | `node mais-start.js` |
| `mcp-setup.js` | MCP configuration | `node mcp-setup.js --install` |

**When to use**: After clone or when MCP tools unavailable.

---

### Operativa (operativa/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `memory-bank-writer.js` | Write to memory system | See Memory module README |
| `session-analyzer.js` | Parse JSONL with heuristics | `node session-analyzer.js <jsonl>` |
| `status-line.js` | Status line updates | Internal use |
| `auto-memory-save.js` | Auto memory persistence | Hook integration |
| `contract-evolution-tracker.js` | Track contract changes | Internal use |

**When to use**: Agent completion, session analysis.

---

### Executor (executor/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `tui-dashboard.js` | Real-time execution monitoring | `MAIS_TUI_INLINE=1 node tui-dashboard.js` |
| `launch-tui.js` | Cross-platform TUI launcher | `node launch-tui.js` |

**Modes**:
- `--tui`: New terminal window (default)
- `--tui-inline`: Current terminal

**When to use**: During `/mais_executor` execution.

---

### Changelog (changelog/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `generate.js` | Generate changelog from git | `node generate.js` |
| `common.js` | Shared functions | Module import |
| `install-hook.js` | Install git commit hook | `node install-hook.js` |
| `commit-quality-gate.js` | Validate commit messages | Git hook |
| `release-notes.js` | Generate release notes | `node release-notes.js --last-tag` |

**Features**:
- Zero dependencies (Node.js pure)
- Windows compatible (PowerShell/CMD)
- FIFO 1000 lines
- Conventional commits detection

**When to use**: After commits, before releases.

---

### Preflight (preflight/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `ucp.js` | Universal Context Provider | Internal use |
| `mws.js` | Memory Warmup System | `node mws.js --status` |
| `memory-check.js` | Memory health check | `node memory-check.js` |
| `preflight-cert.js` | Certificate generation | Internal use |
| `preflight-escalate.js` | Escalation handling | Internal use |
| `temp-enforcer.js` | Temp file enforcement | Hook integration |

**When to use**: Session start, memory issues.

---

### Planning (planning/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `learning-prd-engine.js` | PRD learning from history | `node learning-prd-engine.js --query` |
| `complexity-analyzer.js` | Code complexity analysis | Internal use |

**When to use**: During PRD generation.

---

### Research (research/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `parallel-aggregator.js` | Aggregate research results | Internal use |

**When to use**: During deep research.

---

### Build (build/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `agent-indexer.js` | Index agent specs | Internal use |

**When to use**: Build processes.

---

### Legion (legion/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `sync-legion-agents.js` | Sync legion agent specs | `node sync-legion-agents.js` |

**When to use**: When updating legion agents.

---

### A11y (a11y/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `a11y-quick-checks.js` | Quick accessibility checks | Internal use |

**When to use**: UI development.

---

### Toon (toon/)

| Script | Purpose | Usage |
|--------|---------|-------|
| `toon-manager.js` | TOON file management | Internal use |
| `toon-sync.js` | Sync TOON with JSON | Internal use |

**When to use**: Memory optimization.

---

### Toon (toon/)

| Script | Purpose |
|--------|---------|
| `toon-manager.js` | TOON file management |
| `toon-sync.js` | Sync TOON with JSON |

**When to use**: Memory optimization.

---

## Common Patterns

### Memory Write (All Agents)

```bash
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "status:ok" "<refs>" "<notes>"
```

### Changelog Generation

```bash
node .claude/core/scripts/changelog/generate.js --compact
```

### TUI Dashboard

```bash
# New terminal window
node .claude/core/scripts/executor/launch-tui.js

# Inline mode
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/launch-tui.js
```

### MCP Setup

```bash
node .claude/core/scripts/setup/mcp-setup.js --install
```

---

## Quality Gates

All scripts follow MAIS+ quality standards:
- Zero external dependencies (Node.js pure)
- Windows/Linux/macOS compatible
- ASCII 7-bit output
- Evidence-based operation
- No simulation

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `Memory/` | Scripts write to memory files |
| `commands/` | Commands invoke scripts |
| `agents/` | Agents use scripts via hooks |
| `Framework/` | Scripts output to Framework |

---

*MAIS+ Framework v9.9.1 | Core Scripts*
