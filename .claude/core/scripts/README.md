# Scripts - MAIS+ Framework v10.2.1

Operational JavaScript tools for framework operations. Zero external dependencies.

---

## Quick Reference

| Category | Scripts | Primary Use |
|----------|---------|-------------|
| Setup | 2 | Framework init, MCP config |
| Hardening | 5 | Health, drift, hooks, usage audit, release gate |
| Operativa | 6 | Memory, session analysis, auto-learn |
| Changelog | 10 | Git hooks, release notes |
| Preflight | 6 | Validation, certificates |
| Executor | 2 | TUI monitoring |
| Dashboard | 5 | Web/TUI dashboard, metrics, SSE |
| Planning | 2 | PRD learning, complexity |
| Scope | 1 | Time/QA calculations |
| Validation | 1 | Gate runner |
| Learning | 3 | Evidence collection, pattern extraction, memory sync |
| Metrics | 2 | Self-correction metrics, scheduled reports |
| Toon | 2 | Token optimization |
| Build | 1 | Agent indexing |
| A11y | 1 | Accessibility checks |
| Research | 1 | Result aggregation |
| Legion | 1 | Agent sync |
| **Prompt Enhancer** | 7 | MAIS-PROMPTS enhancement |

---

## Setup (setup/)

### mais-start.js
**Purpose**: Zero-friction framework initialization. Creates directories, memory files, validates state.

**Usage**:
```bash
node mais-start.js           # Full initialization
node mais-start.js --check   # Check status only
node mais-start.js --fix     # Fix missing items
```

**Output**: Console output with initialization status. Creates Memory/ directories, validates CLAUDE.md files.

---

### mcp-setup.js
**Purpose**: Cross-platform installation for Playwright + Desktop Commander MCP.

**Usage**:
```bash
node mcp-setup.js              # Check status
node mcp-setup.js --install    # Install all MCPs
node mcp-setup.js --check      # Check only
```

**Output**: Colored console output with installation status.

---

## Hardening (hardening/)

### framework-health.js
**Purpose**: Consolidated health report with priority mapping (`P0..P3`) and PASS/BLOCK gate logic.

**Usage**:
```bash
node framework-health.js --check all --output json
node framework-health.js --check hooks,scripts,drift,security,tests --output json --strict
```

---

### drift-detector.js
**Purpose**: Detect drift between command specs, runtime scripts, templates, and tests.

**Usage**:
```bash
node drift-detector.js --source .claude/commands --runtime .claude/core/scripts --output json --strict
```

---

### script-usage-audit.js
**Purpose**: Classify runtime scripts as `ACTIVE | LEGACY | ORPHAN | INTERNAL` using executable references.

**Usage**:
```bash
node script-usage-audit.js --output json
node script-usage-audit.js --output json --strict
```

---

### hook-health.js
**Purpose**: Validate hook integrity against registry and configured settings.

**Usage**:
```bash
node hook-health.js --settings .claude/settings.template.json --output json
```

---

### release-gate.js
**Purpose**: Aggregate health + compatibility contracts and decide production `PASS|BLOCK`.

**Usage**:
```bash
node release-gate.js --profile production --output json --strict
```

---

## Operativa (operativa/)

### memory-bank-writer.js
**Purpose**: Writes entries to three-tier memory system (agentMemory, frameworkMemory, maisMemory).

**Usage**:
```bash
# Agent memory (default)
node memory-bank-writer.js "<agent>" "<scope>" "<metrics>" "<refs>" "<notes>"

# Framework memory (knowledge)
node memory-bank-writer.js --framework "" "<trigger>" "<details>" "<refs>" "<decision_rule>"

# Mais memory (patterns)
node memory-bank-writer.js --mais --type positive "" "<trigger>" "<pattern>" "" "<avoid>"
node memory-bank-writer.js --mais --type negative "" "<trigger>" "<pattern>" "" "<avoid>"
```

**Output**: Entry ID (MB-XXXXXX, K-XXXXXX, P-XXXXXX, N-XXXXXX) and confirmation.

**Example**:
```bash
node memory-bank-writer.js "mais_back_api_platform" "api/migration" "status:ok,severity:info" "migration.sql" "User table migrated successfully"
```

---

### session-analyzer.js
**Purpose**: Parses session JSONL files with heuristics to extract knowledge and behavior patterns.

**Usage**:
```bash
node session-analyzer.js                           # Auto-detect current session
node session-analyzer.js <session.jsonl>           # Specific session
node session-analyzer.js <session.jsonl> <output>  # Custom output path
```

**Output**: JSON with categorized findings (knowledge, positive, negative) with confidence scores.

**Categories**: architecture, solution, pattern, configuration, approval, error, correction

---

### auto-memory-save.js
**Purpose**: Automatic memory bank writer for SubagentStop hook integration.

**Usage**:
```bash
node auto-memory-save.js   # Reads current session, writes to agentMemory
```

**Output**: Writes to `.claude/Memory/agentMemory.json`. Used by hooks.

---

### mais-learn-auto.js
**Purpose**: Automatic session learning extractor for PreCompact hook. Analyzes current session, filters high-confidence findings (>= 0.8), writes to memory.

**Usage**:
```bash
node mais-learn-auto.js   # Auto-detects session, extracts learnings, writes to memory
```

**Output**: Writes to `frameworkMemory.json` (K-XXXXXX) and `maisMemory.json` (P/N-XXXXXX). Hook: PreCompact.

---

### contract-evolution-tracker.js
**Purpose**: Tracks API schema changes for backend platform contracts.

**Usage**:
```bash
# Record a change
node contract-evolution-tracker.js --record --endpoint "/api/users" --change "added field: role"

# Mark as breaking
node contract-evolution-tracker.js --record --endpoint "/api/users" --change "removed field: id" --breaking

# View history
node contract-evolution-tracker.js --history --endpoint "/api/users"

# List breaking changes
node contract-evolution-tracker.js --breaking
```

**Output**: JSON with operation result. Stores in `.claude/Framework/DocContratos/`.

---

### status-line.js
**Purpose**: ZhipuAI quota monitor for Claude Code with cross-platform support.

**Usage**:
```bash
node status-line.js
```

**Output**: ASCII status bar with quota info and visual indicators.

---

## Changelog (changelog/)

### generate.js
**Purpose**: Main changelog generator with multiple filters and formats.

**Usage**:
```bash
node generate.js                          # Generate standard changelog
node generate.js --compact                # Compact format
node generate.js --output=CHANGELOG.md    # Custom output file
node generate.js --scope=feat             # Filter by commit type
node generate.js --author="John"          # Filter by author
node generate.js --component=api          # Filter by component
node generate.js --since=2024-01-01       # Date range
node generate.js --limit=50               # Limit commits
node generate.js --windows-hook           # Windows compatibility mode
```

**Output**: Markdown changelog to `.claude/CHANGELOG.md` or specified file.

**Features**: Zero dependencies, Windows compatible, FIFO 1000 lines, Conventional commits detection.

---

### release-notes.js
**Purpose**: Generates release notes from git commits between refs.

**Usage**:
```bash
node release-notes.js --from=v1.0.0 --to=HEAD --version=1.1.0
node release-notes.js --last-tag --version=2.0.0
node release-notes.js --from=v1.0.0 --format=json --output=notes.json
```

**Flags**:
- `--from=<ref>`: Starting ref (required)
- `--to=<ref>`: Ending ref (default: HEAD)
- `--version=<version>`: Version number (default: unreleased)
- `--last-tag`: Use last tag as --from
- `--format=<markdown|json>`: Output format
- `--output=<file>`: Output file

---

### install-hook.js
**Purpose**: Installs/uninstalls commit-msg git hook for quality gate.

**Usage**:
```bash
node install-hook.js      # Install
node install-hook.js -u   # Uninstall
```

**Output**: Creates/removes `.git/hooks/commit-msg`.

---

### commit-quality-gate.js
**Purpose**: Validates commit messages according to Conventional Commits standard.

**Usage**:
```bash
node commit-quality-gate.js .git/COMMIT_EDITMSG
```

**Exit Codes**:
| Code | Meaning |
|------|---------|
| 0 | SUCCESS |
| 1 | INVALID_FORMAT |
| 2 | SUBJECT_TOO_SHORT |
| 3 | SUBJECT_TOO_LONG |
| 4 | BODY_LINE_TOO_LONG |
| 5 | FORBIDDEN_PATTERN |
| 6 | EMPTY_COMMIT |

---

### install-pre-push-hook.js
**Purpose**: Installs cross-platform pre-push hook for auto-generating changelog.

**Usage**:
```bash
node install-pre-push-hook.js      # Install
node install-pre-push-hook.js -u   # Uninstall
```

---

### diagnose-hook.js
**Purpose**: Troubleshoots why pre-push hook isn't running.

**Usage**:
```bash
node diagnose-hook.js
```

**Output**: Diagnostic report with platform info, hook status, git config.

---

### test-hook.js
**Purpose**: Test suite for changelog auto-commit hook functionality.

**Usage**:
```bash
node test-hook.js
```

**Output**: Test results with colored output.

---

### test-hook-interactive.js
**Purpose**: Simulates real hook execution without actual git push.

**Usage**:
```bash
node test-hook-interactive.js
```

**Output**: Test results with [PASS]/[FAIL]/[INFO]/[WARN] indicators.

---

### pre-push-wrapper.js
**Purpose**: Manual pre-push check wrapper for Windows/Git GUI clients.

**Usage**:
```bash
node pre-push-wrapper.js
```

**Output**: Interactive prompts with changelog changes.

---

### common.js
**Purpose**: Shared utilities module for changelog scripts. Not executable.

**Exports**: `getGitCommits`, `categorizeCommit`, `isBreakingChange`, `validateCommitMessage`, `CATEGORIES`

---

## Preflight (preflight/)

### ucp.js (Universal Context Provider)
**Purpose**: Auto-discovers project type and extracts project context.

**Usage**:
```bash
node ucp.js              # Output JSON context
node ucp.js --print      # Print PROJECT_CONTEXT block
node ucp.js --env        # Export as env vars
```

**Output**: JSON with project_name, stack, framework_root, memory_status.

---

### mws.js (Memory Warmup Service)
**Purpose**: Validates and warms up Memory system before agent execution.

**Usage**:
```bash
node mws.js              # Validate all memory files
node mws.js --status     # Show memory status
node mws.js --deps       # Show dependency order
```

**Output**: Validation status for agentMemory, frameworkMemory, maisMemory.

---

### memory-check.js
**Purpose**: Validates all 3 Memory files: schema, size, corruption, duplicates.

**Usage**:
```bash
node memory-check.js           # Full health check
node memory-check.js --fix     # Suggest fixes
node memory-check.js --ci      # CI mode (exit 1 on fail)
```

**Output**: JSON report with status, issues, and suggestions.

---

### preflight-cert.js
**Purpose**: Generates and stores preflight completion certificate for audit trail.

**Usage**:
```bash
node preflight-cert.js <agent_name> --scope "code-review"
node preflight-cert.js --verify <cert_id>
node preflight-cert.js --list
```

**Output**: Certificate at `.claude/Framework/preflight/certificates/CERT-<id>.json`.

---

### preflight-escalate.js
**Purpose**: Emits escalation events when agents skip/fail preflight.

**Usage**:
```bash
node preflight-escalate.js <agent_name> <reason> [details...]
node preflight-escalate.js mais_technical_excellence "preflight-skipped" "no-certificate"
node preflight-escalate.js --list
node preflight-escalate.js --stats
```

**Output**: Escalation at `.claude/Framework/preflight/escalations/<id>.json`.

---

### temp-enforcer.js
**Purpose**: Enforces `.claude/Framework/temp/agents/` location for temp files.

**Usage**:
```bash
node temp-enforcer.js --check    # Check for root temp files
node temp-enforcer.js --clean    # Clean root temp files
node temp-enforcer.js --path     # Get canonical temp path
node temp-enforcer.js --quota    # Check temp usage quota
```

**Output**: JSON report with violations and usage stats.

---

## Executor (executor/)

### launch-tui.js
**Purpose**: Cross-platform TUI launcher for new window or inline mode.

**Usage**:
```bash
node launch-tui.js                        # New window
MAIS_TUI_INLINE=1 node launch-tui.js      # Inline mode
/tui                                       # Via command
```

**Output**: Launches TUI in new terminal window or inline.

---

### tui-dashboard.js
**Purpose**: Real-time terminal dashboard for executor progress monitoring.

**Usage**:
```bash
node tui-dashboard.js --project=web-dashboard-0001
node tui-dashboard.js --inline
```

**Keybindings**:
- `q`: Quit
- `p`: Pause
- `r`: Retry
- `s`: Skip
- `h`: Help

**Output**: ASCII-only TUI with progress bars.

---

## Dashboard (executor/dashboard/)

### dashboard-server.js
**Purpose**: HTTP server with SSE for web-based real-time dashboard.

**Usage**:
```bash
node dashboard-server.js                    # Default port 3333
node dashboard-server.js --port=8080        # Custom port
MAIS_DASHBOARD_PORT=4444 node dashboard-server.js
```

**Endpoints**:
- `/` - Web dashboard UI
- `/events` - SSE real-time stream
- `/api/metrics` - JSON metrics API
- `/api/state` - State API
- `/health` - Health check

**Output**: Web server at http://localhost:3333

---

### dashboard-events.js
**Purpose**: Shared event bus with history tracking for real-time updates.

**Exports**:
- `DashboardEventBus` - Event emitter class with history
- `eventBus` - Singleton instance
- `EVENTS` - Event type constants

**Events**: `agent:status`, `agent:progress`, `command:start`, `command:end`, `memory:update`, `quality:gate`

---

### dashboard-state.js
**Purpose**: Zustand-like state manager for dashboard data.

**Exports**:
- `createStore(name, initialState)` - Create new store
- `createDashboardStore()` - Pre-configured dashboard store
- `store` - Default store singleton

**API**: `getState()`, `setState()`, `subscribe()`, `reset()`

---

### dashboard-metrics.js
**Purpose**: Metrics collector for memory, agents, commands, performance.

**Exports**:
- `MetricsCollector` - Collector class
- `collector` - Singleton instance

**Metrics**:
- Memory: agentMemory, frameworkMemory, maisMemory (entries, sizeKB)
- Agents: totalExecutions, byAgent, statusCounts
- Commands: currentExecution, recentCommands
- Performance: heapUsed, heapTotal, RSS, uptime

---

### dashboard-web.html
**Purpose**: Web UI for dashboard with MAIS+ design system.

**Features**:
- SSE real-time connection
- System Status grid (Agents, Executions, Memory, Uptime)
- Memory System (3-tier storage)
- Agent Status (OK, Error, Pending)
- Performance metrics (Heap, RSS)
- Recent Activity log
- Tooltips for all metrics

---

## Planning (planning/)

### learning-prd-engine.js
**Purpose**: Integrates with Memory system to learn from past PRD specs.

**Usage**:
```bash
node learning-prd-engine.js --query --stack "react,nodejs" --scope "MVP"
node learning-prd-engine.js --record --spec "./path/to/spec.json"
node learning-prd-engine.js --stats
```

**Output**: JSON with query results or stats.

---

### complexity-analyzer.js
**Purpose**: Deep analysis of PRD specs for plan generation.

**Usage**:
```bash
node complexity-analyzer.js <spec_path>
```

**Output**: JSON with complexity score (0-100) and details.

---

## Scope (scope/)

### scope-calculator.js
**Purpose**: Calculates duration_hours and QA gates based on scope and complexity estimation.

**Usage**:
```bash
node scope-calculator.js --scope <poc|mvp|mvp_plus|production|enterprise> [OPTIONS]

Options:
  --scope <SCOPE>     Required: scope level
  --est_h <LEVEL>     Optional: bajo (0.5), medio (1.0), alto (2.0)
  --output <FORMAT>   Optional: text, json, markdown
  --help, -h          Show help
```

**Examples**:
```bash
node scope-calculator.js --scope mvp                          # MVP medio = 5h
node scope-calculator.js --scope mvp --est_h alto --output json  # MVP alto = 10h
node scope-calculator.js --scope production --est_h bajo       # Production bajo = 10h
```

**Output**: JSON with duration_hours, duration_minutes, qa_minimal, coverage requirements.

**Formulas**:
```
duration_hours = BASE_HOURS_IA[scope] x FACTOR[est_h]
BASE: PoC=2.5, MVP=5, MVP+=8.3, Production=20, Enterprise=50
FACTOR: bajo=0.5, medio=1.0, alto=2.0
```

---

## Validation (validation/)

### gate-runner.js
**Purpose**: Executes SUCCESS_CRITERIA gates from plan files and reports pass/fail.

**Usage**:
```bash
node gate-runner.js --plan <PATH> [OPTIONS]

Options:
  --plan <PATH>     Required: path to plan file (JSON or MD)
  --continue        Don't stop on first failure
  --help, -h        Show help
```

**Exit Codes**:
| Code | Meaning |
|------|---------|
| 0 | All gates PASS |
| 1 | At least one gate FAIL |
| 2 | Environment error |

**Supported Formats**:
- JSON plans with success_criteria
- Markdown with YAML frontmatter
- Legacy markdown with ### GATE_X sections

**Example**:
```bash
node gate-runner.js --plan ./my-plan.json
node gate-runner.js --plan ./my-plan.md --continue
```

**Output**: Colored console with [PASS]/[FAIL]/[ENV_ERROR] status and summary.

---

## Learning (learning/)

### evidence-collector.js
**Purpose**: Collects project data from agentMemory and calculates variance adjustments for scope baselines.

**Usage**:
```bash
node evidence-collector.js [OPTIONS]

Options:
  --report     Generate markdown learning report
  --help, -h   Show help
```

**Behavior**:
- If fewer than 10 real projects exist, bootstrap data from `core/scopeMatrix/bootstrap-learning-data.json` is used
- Generates `learning-data.json` with recommended base hour adjustments

**Output**:
- Console summary with scope adjustments
- `.claude/core/scopeMatrix/learning-data.json` with full data

**Example**:
```bash
node evidence-collector.js           # Show summary
node evidence-collector.js --report  # Full markdown report
```

---

## Learning (learning/)

### evidence-collector.js
**Purpose**: Collects project data from agentMemory and calculates variance adjustments for scope baselines.

**Usage**:
```bash
node evidence-collector.js [OPTIONS]

Options:
  --report     Generate markdown learning report
  --help, -h   Show help
```

**Behavior**:
- If fewer than 10 real projects exist, bootstrap data from `core/scopeMatrix/bootstrap-learning-data.json` is used
- Generates `learning-data.json` with recommended base hour adjustments

**Output**:
- Console summary with scope adjustments
- `.claude/core/scopeMatrix/learning-data.json` with full data

**Example**:
```bash
node evidence-collector.js           # Show summary
node evidence-collector.js --report  # Full markdown report
```

---

### pattern-extractor.js (RESEARCH-06)
**Purpose**: Extracts error patterns from self-correction sessions for learning.

**Usage**:
```bash
node pattern-extractor.js --session <session_file>  # Extract from specific session
node pattern-extractor.js --all                     # Extract from all session files
node pattern-extractor.js --from-memory             # Extract from session_history
node pattern-extractor.js --from-session            # Extract from current Claude session (hooks)
node pattern-extractor.js --dry-run                 # Preview without writing
node pattern-extractor.js --verbose                 # Detailed output
```

**Flags**:
| Flag | Description |
|------|-------------|
| `--session <file>` | Extract from specific session JSON |
| `--all` | Process all sessions in sessions/ directory |
| `--from-memory` | Use session_history from executor_memory |
| `--from-session` | Auto-detect from CLAUDE_SESSION_FILE (for hooks) |
| `--dry-run` | Preview without writing |
| `--verbose` | Detailed output |

**Output**: Updates `executor_memory.json` with extracted patterns.

**Hook Integration**: Called in PreCompact hook with `--from-session` flag.

---

### memory-sync.js (RESEARCH-06)
**Purpose**: Syncs executor_memory patterns to maisMemory behavioral patterns.

**Usage**:
```bash
node memory-sync.js                 # Sync if 10+ sessions since last sync
node memory-sync.js --force         # Force sync regardless of session count
node memory-sync.js --dry-run       # Preview without writing
node memory-sync.js --auto          # Silent mode for hooks
node memory-sync.js --verbose       # Detailed output
```

**Flags**:
| Flag | Description |
|------|-------------|
| `--force` | Sync regardless of threshold |
| `--dry-run` | Preview without writing |
| `--auto` | Silent mode (for hooks) |
| `--verbose` | Detailed output |

**Sync Threshold**: 10 sessions between syncs.

**Output**: Updates `maisMemory.json` with positive/negative patterns.

**Hook Integration**: Called in PreCompact hook with `--auto` flag.

---

## Metrics (metrics/)

### scheduled-metrics.js (RESEARCH-06)
**Purpose**: Generates self-correction metrics dashboards and alerts.

**Usage**:
```bash
node scheduled-metrics.js              # Daily dashboard (last 24h)
node scheduled-metrics.js --weekly     # Weekly report (last 7 days)
node scheduled-metrics.js --alert      # Check alert thresholds
node scheduled-metrics.js --schedule   # Start cron scheduler (requires node-cron)
node scheduled-metrics.js --verbose    # Detailed output
```

**Flags**:
| Flag | Description |
|------|-------------|
| `--weekly` | Generate weekly report |
| `--alert` | Check thresholds, exit 1 if alerts triggered |
| `--schedule` | Start cron scheduler (daily at 00:00, weekly Monday 00:05) |
| `--verbose` | Show raw metrics count |

**Metrics Tracked**:
| Metric | Target |
|--------|--------|
| Correction Success Rate | >80% |
| First-Iteration Fix Rate | >60% |
| Average Iterations | <3 |
| Escalation Rate | <15% |
| Regression Rate | <5% |
| Time to Correction | <30s |

**Output**:
- Console dashboard
- `.claude/Framework/metrics/self_correction/aggregate_*.json`

**Hook Integration**: Called in SessionEnd hook.

---

### correction-metrics.js (RESEARCH-06)
**Purpose**: Session-level metrics collection for self-correction.

**Usage**:
```bash
node correction-metrics.js --session <file>   # Metrics for specific session
node correction-metrics.js --aggregate        # Aggregate all metrics
node correction-metrics.js --report           # Generate markdown report
```

**Output**: JSON metrics files in `.claude/Framework/metrics/self_correction/`.

---

## Toon (toon/)

### toon-sync.js
**Purpose**: Syncs JSON files to TOON format for token optimization (30-60% savings).

**Usage**:
```bash
node toon-sync.js              # Sync all eligible files
node toon-sync.js --check      # Only check, don't write
node toon-sync.js --stats      # Show statistics
node toon-sync.js --verbose    # Show all details
```

**Output**: Console output with sync statistics.

---

### toon-manager.js
**Purpose**: Dual-storage manager for TOON cache. Module, not executable.

**Exports**:
```javascript
const ToonManager = require('./toon-manager.js');
const data = ToonManager.read('.claude/Memory/agentMemory.json');
ToonManager.write('.claude/Memory/agentMemory.json', data);
```

**Behavior**: Read prefers TOON, write invalidates TOON cache.

---

## A11y (a11y/)

### a11y-quick-checks.js
**Purpose**: Accessibility validation for frontend components.

**Usage**:
```bash
node a11y-quick-checks.js --score --component "./src/Button.tsx"
node a11y-quick-checks.js --autofix --violation "missing-alt"
node a11y-quick-checks.js --check focus-ring --path "./src/"
node a11y-quick-checks.js --check alt-text --path "./src/"
node a11y-quick-checks.js --check contrast --path "./src/"
node a11y-quick-checks.js --check dead-css --css "./styles.css" --html "./src/"
node a11y-quick-checks.js --check aria-role --path "./src/"
```

**Check Types**: `focus-ring`, `alt-text`, `contrast`, `dead-css`, `aria-role`

**Output**: JSON with violations and auto-fix templates.

---

## Research (research/)

### parallel-aggregator.js
**Purpose**: Aggregates and analyzes multi-source research results.

**Usage**:
```bash
node parallel-aggregator.js --aggregate --input "./results/*.json"
node parallel-aggregator.js --contradictions --input "./findings.json"
node parallel-aggregator.js --gaps --type "technology" --current 5
node parallel-aggregator.js --progress --current 5 --type "feature"
```

**Output**: JSON with aggregated results, contradictions, gaps.

---

## Build (build/)

### agent-indexer.js
**Purpose**: Generates agents.json index with refined domain heuristics.

**Usage**:
```bash
node agent-indexer.js
```

**Output**: JSON file at `.claude/core/index/agents.json` with scope scores, useCases.

---

## Legion (legion/)

### sync-legion-agents.js
**Purpose**: Synchronizes all 10 Legion agents with complete structure.

**Usage**:
```bash
node sync-legion-agents.js --sync
node sync-legion-agents.js --verify
```

**Output**: Generates/updates `.claude/agents/mais_z_legion<N>/CLAUDE.md`.

---

## Prompt Enhancer (prompt-enhancer/)

Automatic prompt enhancement system using the MAIS-PROMPTS framework.

### Files

| File | Purpose |
|------|---------|
| `index.js` | Entry point, exports |
| `cli.js` | Command-line interface |
| `mais-prompt-enhancer.js` | Main PromptEnhancerHook class |
| `mode-detector.js` | Linear vs ToT detection |
| `task-classifier.js` | Task type classification |
| `component-templates.js` | MAIS-PROMPTS templates |
| `enhancement-matrix.js` | AUTO/SUGGEST/SKIP logic |
| `test.js` | Test suite |

### CLI Usage

```bash
# Basic enhancement
node cli.js "implement user authentication"

# Analyze without enhancing
node cli.js --analyze "compare REST vs GraphQL"

# Show detected mode
node cli.js --mode "design microservices architecture"

# Force enhancement with JSON output
node cli.js --force --json "fix login bug"
```

### API Usage

```javascript
const { enhance, analyze, createEnhancer } = require('./prompt-enhancer');

// Quick enhancement
const result = await enhance('implement login');
console.log(result.enhanced);

// Analysis only
const analysis = analyze('compare REST vs GraphQL');
console.log(analysis.mode); // 'tot'

// Configured enhancer
const enhancer = createEnhancer({ mode: 'auto' });
const result = await enhancer.preProcess('fix bug');
```

### MAIS-PROMPTS Framework

```
M - Mission     | A - Architecture | I - Instructions | S - Standards
P - Persona     | R - Requirements | O - Output       | M - Metrics
P - Paths (ToT) | T - Tests        | S - Selection
```

**See**: `.claude/core/scripts/prompt-enhancer/README.md` | `RESEARCH-03-Prompt-Enhancer.md`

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
node .claude/core/scripts/executor/launch-tui.js
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/launch-tui.js
```

### MCP Setup
```bash
node .claude/core/scripts/setup/mcp-setup.js --install
```

### Framework Init
```bash
node .claude/core/scripts/setup/mais-start.js
```

### Scope Calculation
```bash
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --output json
```

### Gate Validation
```bash
node .claude/core/scripts/validation/gate-runner.js --plan ./plan.json
```

### Learning Collection
```bash
node .claude/core/scripts/learning/evidence-collector.js --report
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

*MAIS+ Framework v10.2.1 | Core Scripts | Includes hardening and release-gate tooling*
