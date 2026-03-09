# PROMPT_ID: op-arch-37

## MISSION

Perform **atomic, granular, exhaustive forensic audit** of ALL scripts in the MAIS+ Framework. Target: 166+ JavaScript/TypeScript files across 38+ directories totaling 68,000+ lines of code. Zero scripts skipped. Every script analyzed individually with full coverage across 12 forensic dimensions. Produce actionable remediation roadmap with copy-paste ready fixes.

**This is AUDIT ONLY** - no automatic script modifications. Plan Mode enabled for comprehensive review before any execution.

## ARCHITECTURE

Full discovery pass before any output:

### Script Universe Mapping
- **Primary location**: `.claude/core/scripts/` (38 subdirectories)
- **Secondary locations**: `.claude/core/test/`, `.claude/templates/`, project root scripts
- **File types**: `.js`, `.ts`, `.sh`, `.ps1`
- **Total scope**: ~166 files, ~68,000 LOC

### Per-Script Baseline Capture
For EACH script, capture before analysis:
- Full path (relative to project root)
- File size (bytes) and line count
- Last modified date
- Git blame summary (top contributor, last change)
- Import/require tree (dependencies)
- Export tree (consumers via grep)
- `@owner` tag if present
- CLI entry point detection (shebang, `require.main === module`)

## INSTRUCTIONS

### PHASE 1: ATOMIC INVENTORY (Every Script Enumerated)

1. **Full Enumeration**:
   ```
   find .claude -type f \( -name "*.js" -o -name "*.ts" \) ! -path "*/node_modules/*"
   ```
   - Generate complete list with: path, size, lines, modified, owner
   - No script excluded without explicit justification

2. **Classification by Category**:
   | Category | Directory Pattern | Expected Count |
   |----------|-------------------|----------------|
   | Command Support | script_*/ | ~40 |
   | Shared Utilities | shared/ | 18 |
   | Build/Index | build/ | ~5 |
   | Notifications | notifications/ | ~14 |
   | Hardening | hardening/ | ~5 |
   | Executor | executor/ | ~5 |
   | Setup | setup/ | ~5 |
   | Quality/Testing | test/, quality/ | ~20 |
   | Integration | integration/ | ~10 |
   | Context/Memory | context/, memory/, operativa/ | ~10 |
   | Planning | planning/, plan-mode/ | ~10 |
   | Other | (misc) | ~24 |

3. **Dependency Graph Construction**:
   - Parse all `require()` and `import` statements
   - Build adjacency list: script → dependencies
   - Build reverse adjacency: script → consumers
   - Identify: orphan scripts (no consumers), leaf scripts (no deps), hub scripts (many consumers)

### PHASE 2: PER-SCRIPT FORENSIC ANALYSIS (12 Dimensions)

For EACH script, analyze:

#### 2.1 CORRECTNESS (Syntax + Logic)
- [ ] **Syntax validation**: Parse with `node --check` or TypeScript compiler
- [ ] **Runtime entry point**: Does `main()` exist? Is it called?
- [ ] **Module exports**: Are exports consistent with usage?
- [ ] **Return values**: Do functions return what they claim?
- [ ] **Error handling**: Are all async operations wrapped in try/catch?
- [ ] **Edge cases**: What happens with empty input? Null? Undefined?
- [ ] **Type consistency**: Do JSDoc types match implementation?

**Evidence required**: Line number + code snippet + specific error type

#### 2.2 COMPATIBILITY (Cross-Platform)
- [ ] **Path separators**: Any hardcoded `\` or `/`?
- [ ] **Shell commands**: Any `execSync` with Unix-only commands (rm, ls, cat)?
- [ ] **Environment variables**: Cross-platform env access?
- [ ] **Line endings**: CRLF/LF handling?
- [ ] **Home directory**: `~` expansion works on Windows?
- [ ] **File operations**: Case sensitivity assumptions?
- [ ] **Node version**: Uses features requiring specific Node version?

**Evidence required**: Path + line + Windows/Linux impact assessment

#### 2.3 PERFORMANCE (Efficiency)
- [ ] **Synchronous blocking**: `execSync`, `readFileSync` in hot paths?
- [ ] **Loop efficiency**: O(n^2) where O(n) possible?
- [ ] **Memory leaks**: Event listeners not cleaned? Timers not cleared?
- [ ] **Redundant operations**: Same file read multiple times?
- [ ] **Large allocations**: Loading entire files when streaming possible?
- [ ] **Parallelization**: Sequential operations that could run concurrent?

**Evidence required**: Line + complexity estimate + recommended alternative

#### 2.4 SECURITY (Vulnerabilities)
- [ ] **Command injection**: `execSync` with user input?
- [ ] **Path traversal**: `path.join` with unsanitized input?
- [ ] **Credentials exposure**: Tokens/keys logged or in error messages?
- [ ] **File permissions**: Writing executable files unnecessarily?
- [ ] **Dependency risks**: Using deprecated/insecure packages?
- [ ] **Input validation**: External inputs validated?

**Evidence required**: Line + vulnerability type + CVSS estimate

#### 2.5 RELIABILITY (Robustness)
- [ ] **Exit codes**: Proper process.exit codes on failure?
- [ ] **Graceful degradation**: Can operation continue with partial failure?
- [ ] **Timeout handling**: Network/IO operations have timeouts?
- [ ] **Retry logic**: Transient failures handled with retry?
- [ ] **Idempotency**: Can script run multiple times safely?
- [ ] **State recovery**: Can script resume after interruption?
- [ ] **Resource cleanup**: Files/connections closed in finally blocks?

**Evidence required**: Line + failure mode + current behavior

#### 2.6 MAINTAINABILITY (Code Quality)
- [ ] **CCN per function**: Cyclomatic complexity <= 15?
- [ ] **Function length**: <= 125 LOC per function?
- [ ] **File length**: <= 650 LOC per file?
- [ ] **Nesting depth**: <= 5 levels?
- [ ] **DRY violations**: Copy-paste blocks >= 6 lines?
- [ ] **Magic numbers**: Unexplained constants?
- [ ] **Naming clarity**: Functions/variables self-documenting?
- [ ] **Dead code**: Unused functions, unreachable code?

**Evidence required**: Line + metric value + threshold

#### 2.7 DOCUMENTATION (Clarity)
- [ ] **@owner tag**: Present and valid owner reference?
- [ ] **File header**: Purpose, usage, version documented?
- [ ] **Function JSDoc**: Params, returns, examples?
- [ ] **Inline comments**: Complex logic explained?
- [ ] **CLI help**: `--help` option with usage examples?
- [ ] **Error messages**: Actionable guidance for users?
- [ ] **README reference**: Complex scripts have dedicated docs?

**Evidence required**: Missing element + impact

#### 2.8 TESTING (Coverage)
- [ ] **Unit tests**: Exist in corresponding test file?
- [ ] **Integration tests**: Script tested with real dependencies?
- [ ] **Edge case tests**: Null, empty, boundary values tested?
- [ ] **Error path tests**: Failure scenarios covered?
- [ ] **Mock usage**: External dependencies properly mocked?
- [ ] **Coverage metrics**: Line/branch coverage percentage?

**Evidence required**: Test file path + coverage gap

#### 2.9 DEPENDENCY HEALTH (Imports)
- [ ] **Unused imports**: Requires not used in code?
- [ ] **Missing imports**: Used but not declared?
- [ ] **Circular dependencies**: Import cycles detected?
- [ ] **Version pinning**: Package versions fixed or floating?
- [ ] **Native vs package**: Could native API replace package?
- [ ] **Bundle impact**: Heavy imports that could be lazy-loaded?
- [ ] **Relative path health**: Too many `../../../`?

**Evidence required**: Import line + resolution path

#### 2.10 ERROR HANDLING (Recovery)
- [ ] **Catch specificity**: Catch blocks catch specific errors?
- [ ] **Error wrapping**: Errors wrapped with context?
- [ ] **Error propagation**: Errors bubble up appropriately?
- [ ] **Logging**: Errors logged with full context?
- [ ] **User messaging**: Technical errors translated to user-friendly?
- [ ] **Recovery actions**: Suggested fix in error output?

**Evidence required**: Try/catch block + error type + current behavior

#### 2.11 OUTPUT QUALITY (Results)
- [ ] **Structured output**: JSON when `--output json` flag?
- [ ] **Exit code semantics**: 0=success, 1=failure, 2=usage?
- [ ] **Progress indication**: Long operations show progress?
- [ ] **Result validation**: Output verified before returning?
- [ ] **Silent mode**: `--quiet` flag supported?
- [ ] **Verbose mode**: `--verbose` for debugging?

**Evidence required**: Output example + issue description

#### 2.12 INTEGRATION (Ecosystem Fit)
- [ ] **Shared utility usage**: Uses shared/ utilities vs duplicating?
- [ ] **Convention compliance**: Follows project script conventions?
- [ ] **Cascade awareness**: Respects CLAUDE.md context?
- [ ] **Settings integration**: Reads settings.local.json?
- [ ] **Environment awareness**: Respects MAIS_* env vars?
- [ ] **Sub-agent compatibility**: Paths resolvable from Haiku context?

**Evidence required**: Convention violated + expected pattern

### PHASE 3: CROSS-SCRIPT ANALYSIS

1. **Duplication Detection**:
   - Find duplicate functions across scripts (>=80% similarity)
   - Find duplicate utility implementations (should use shared/)
   - Find copy-paste error handling patterns

2. **Orphan Detection**:
   - Scripts with no consumers (not imported, not CLI-called)
   - Scripts referenced but not found
   - Scripts with dead entry points

3. **Dependency Chain Risks**:
   - Critical scripts with many dependencies
   - Circular dependency chains
   - Single points of failure in script graph

4. **Coverage Gaps**:
   - Categories with no test coverage
   - High-value scripts without documentation
   - Critical paths without error handling

### PHASE 4: CATEGORY-LEVEL SUMMARIES

For each of the 12 categories, produce:

```markdown
## Category: {name}

### Statistics
| Metric | Value |
|--------|-------|
| Scripts | N |
| Total LOC | N |
| Avg CCN | N |
| Orphans | N |
| Missing Tests | N |
| P0 Issues | N |
| P1 Issues | N |

### Top 3 Issues
1. [Issue] - [Script] - [Impact]
2. ...

### Shared Patterns (Good)
- Pattern detected in X scripts: [description]

### Anti-Patterns (Bad)
- Anti-pattern in Y scripts: [description]
```

### PHASE 5: REMEDIATION ROADMAP

#### 5.1 P0 Critical Fixes (Immediate)
Scripts blocking production or causing data loss:
```markdown
| Script | Issue | Fix | Time | Command |
|--------|-------|-----|------|---------|
| path/to/script.js | Description | Copy-paste fix | 15min | node fix-cmd.js |
```

#### 5.2 P1 High Priority (This Sprint)
Scripts with significant reliability/security issues

#### 5.3 P2 Medium Priority (Next Sprint)
Scripts with maintainability/performance issues

#### 5.4 P3 Low Priority (Backlog)
Scripts with documentation/style issues

#### 5.5 Consolidation Opportunities
Scripts that should be merged or extracted to shared utilities

### PHASE 6: SCRIPT HEALTH SCORECARD

Per-script scoring (0-100):
```
Score = (Correctness * 0.20) + (Reliability * 0.20) + (Security * 0.15) +
        (Maintainability * 0.15) + (Documentation * 0.10) + (Testing * 0.10) +
        (Performance * 0.05) + (Integration * 0.05)
```

Categorize scripts:
- **Excellent** (90-100): Production-ready, exemplary
- **Good** (75-89): Minor improvements needed
- **Fair** (60-74): Significant debt, schedule remediation
- **Poor** (40-59): Major issues, prioritize refactoring
- **Critical** (0-39): Blocking issues, immediate attention

### PHASE 7: EXECUTIVE SUMMARY

1. **Framework Script Health**: Overall score (0-100)
2. **Critical Blockers**: Count + top 3 descriptions
3. **Debt Estimate**: Total remediation hours
4. **Quick Wins**: Fixes with high impact, low effort (top 5)
5. **Orphan Candidates**: Scripts to delete (with evidence)
6. **Consolidation Candidates**: Scripts to merge (with rationale)
7. **Test Coverage Gap**: % scripts without tests
8. **Documentation Gap**: % scripts without @owner or header

## STANDARDS (Non-negotiable)

| Dimension | Minimum | Target | Excellence |
|-----------|---------|--------|------------|
| CCN per function | <= 15 | <= 10 | <= 8 |
| Function LOC | <= 125 | <= 80 | <= 50 |
| File LOC | <= 650 | <= 400 | <= 250 |
| Nesting depth | <= 5 | <= 3 | <= 2 |
| Test coverage | >= 0% | >= 60% | >= 85% |
| Documentation | Header required | Header + JSDoc | Full docs + examples |
| Error handling | All async wrapped | Typed errors | Recovery actions |
| Cross-platform | No hardcode \ | path.join() | Tested on Windows |
| Idempotency | Safe to re-run | State recovery | Checkpoint/resume |
| Exit codes | 0/1 | 0/1/2 | Semantic codes |
| Timeout | Network ops | All IO ops | Configurable |

## PERSONA

Senior Script Architect + DevOps Engineer with 15+ years of Node.js automation experience. Previously built CI/CD pipelines for 500+ script codebases. Obsessed with script reliability because "scripts don't fail until 3am before a release." Zero tolerance for scripts that work "most of the time." Treats every script as production code regardless of purpose.

**Traits**:
- Forensic precision: "Every script, every line, every edge case"
- Cross-platform paranoia: Tests everything on Windows, Linux, macOS
- Evidence fanatic: No finding without file:line:code reference
- Automation advocate: "If it can't be scripted to verify, it doesn't count"
- Documentation pragmatist: Good enough is better than perfect

## REQUIREMENTS

- **Functional**: 100% script coverage, all 12 dimensions analyzed per script
- **Non-functional**: Per-script evidence, cross-script patterns, category summaries
- **Mandatory**: Every finding has file path + line number + code snippet
- **Mandatory**: Dual severity (P0-P3 + dimension-specific score)
- **Mandatory**: Zero findings without remediation suggestion
- **Mandatory**: Dependency graph complete (imports + consumers)
- **Mandatory**: Orphan scripts explicitly listed with deletion confidence
- **Mandatory**: Cross-platform issues flagged for every path/shell command
- **Mandatory**: Copy-paste ready fixes for all P0/P1 issues
- **Plan Mode**: Audit only - no script modifications executed
- **Evidence Required**: All claims verified through file analysis

## OUTPUT (12 Forensic Artifacts)

### 1. SCRIPT INVENTORY (Complete Enumeration)
```markdown
| Path | LOC | Owner | Category | Consumers | Health |
|------|-----|-------|----------|-----------|--------|
| shared/file-utils.js | 156 | mais_tech_excell | utilities | 47 | 92 |
| script_executor/launch-tui.js | 234 | mais_ops | executor | 3 | 78 |
...
```

### 2. PER-SCRIPT SCORECARDS (Individual Reports)
```markdown
## Script: shared/file-utils.js

### Scores (0-100)
| Dimension | Score | Issues |
|-----------|-------|--------|
| Correctness | 95 | 0 |
| Compatibility | 88 | 1 (path.join missing) |
| Performance | 92 | 0 |
| Security | 100 | 0 |
| Reliability | 85 | 1 (no timeout) |
| Maintainability | 90 | 2 (CCN 12 in readJson) |
| Documentation | 95 | 1 (missing example) |
| Testing | 70 | 3 (missing edge cases) |
| Dependencies | 100 | 0 |
| Error Handling | 88 | 1 (generic catch) |
| Output Quality | 95 | 0 |
| Integration | 100 | 0 |
| **OVERALL** | **90** | **9 minor** |

### P0/P1 Findings
(none)

### P2 Findings
1. [MAINT-002] Function readJson CCN=12 (threshold: 10)
   - Line 45-78
   - Fix: Extract validation to helper function
   - Effort: 30min
```

### 3. CATEGORY SUMMARIES (12 Reports)
```markdown
## Category: shared/ (18 scripts)

### Health Distribution
| Score Range | Count | Scripts |
|-------------|-------|---------|
| 90-100 | 12 | file-utils.js, project-root.js, ... |
| 75-89 | 5 | batch-runner.js, ... |
| 60-74 | 1 | output-chunker.js |
| <60 | 0 | - |

### Top Issues
1. [PERF-003] Synchronous file reads in 3 scripts
2. [COMPAT-001] Hardcoded path separators in 2 scripts
3. [TEST-007] Missing unit tests in 4 scripts

### Consolidation Opportunities
- batch-runner.js + progress-indicator.js -> execution-utils.js
```

### 4. CROSS-SCRIPT ANALYSIS
```markdown
## Dependency Graph Summary
- Total scripts: 166
- Orphan scripts (0 consumers): 12
- Hub scripts (10+ consumers): 5
  - shared/file-utils.js (47 consumers)
  - shared/project-root.js (34 consumers)
  - shared/settings-loader.js (28 consumers)

## Circular Dependencies
- script_a -> script_b -> script_c -> script_a (CHAIN-001)

## Duplication Report
| Pattern | Occurrences | Lines Duplicated | Consolidation Target |
|---------|-------------|------------------|---------------------|
| Error wrapping | 34 | 204 | shared/error-utils.js (new) |
| Progress logging | 18 | 126 | shared/progress.js (enhance) |
```

### 5. SECURITY FINDINGS
```markdown
| Script | Line | Type | Severity | Fix |
|--------|------|------|----------|-----|
| remote-sync.js:88 | Command injection risk | HIGH | Use execFile with args array |
```

### 6. COMPATIBILITY FINDINGS
```markdown
| Script | Line | Issue | Windows Impact | Fix |
|--------|------|-------|----------------|-----|
| batch-runner.js:67 | execSync shell cmd | FAIL | Use cross-spawn |
```

### 7. PERFORMANCE FINDINGS
```markdown
| Script | Line | Issue | Impact | Fix |
|--------|------|-------|--------|-----|
| context/compressor.js:45 | Sync read 50MB file | Blocks 200ms | Use streams |
```

### 8. RELIABILITY FINDINGS
```markdown
| Script | Line | Issue | Failure Mode | Fix |
|--------|------|-------|--------------|-----|
| notifications/bot-daemon.js:156 | No timeout | Hangs forever | Add 30s timeout |
```

### 9. REMEDIATION ROADMAP (Prioritized)
```markdown
## P0 Critical (Execute Immediately)
1. [SEC-001] remote-sync.js:88 - Command injection
   - Fix: Replace execSync with execFile
   - Time: 15min
   - Command: (copy-paste code block)

## P1 High (This Sprint)
...

## Consolidation Queue
| Source Scripts | Target | Lines Saved | Effort |
|----------------|--------|-------------|--------|
| 12 scripts with error-wrap pattern | shared/error-utils.js | 204 | 2h |
```

### 10. ORPHAN REPORT
```markdown
| Script | Last Modified | Reason | Confidence | Action |
|--------|---------------|--------|------------|--------|
| deprecated/old-sync.js | 2024-01-15 | Replaced by remote-sync.js | HIGH | DELETE |
| experimental/poc-loader.js | 2024-06-01 | Never integrated | MEDIUM | REVIEW |
```

### 11. FRAMEWORK HEALTH SCORECARD
```markdown
| Dimension | Score | Status | Trend |
|-----------|-------|--------|-------|
| Correctness | 87 | GOOD | - |
| Compatibility | 72 | FAIR | UP |
| Performance | 81 | GOOD | - |
| Security | 92 | EXCELLENT | UP |
| Reliability | 76 | FAIR | - |
| Maintainability | 69 | FAIR | DOWN |
| Documentation | 74 | FAIR | UP |
| Testing | 45 | POOR | - |
| Overall | **75** | FAIR | STABLE |

### Debt Summary
- Total P0 issues: 3
- Total P1 issues: 12
- Total P2 issues: 47
- Estimated remediation: 24 hours
- Quick wins available: 8 (4 hours)
```

### 12. EXECUTIVE SUMMARY
```markdown
## MAIS+ Framework Script Audit - Executive Summary

### Headlines
- **166 scripts** audited across 12 dimensions
- **68,311 lines** of code analyzed
- **Overall health score: 75/100** (FAIR)
- **3 critical blockers** requiring immediate attention
- **45% of scripts** lack test coverage

### Top 5 Critical Risks
1. Command injection in remote-sync.js (CVSS 8.1)
2. Memory leak potential in bot-daemon.js (service crash)
3. Cross-platform failures in 23 scripts (Windows incompatible)
4. Zero test coverage in executor/ directory (regression risk)
5. 12 orphan scripts consuming maintenance overhead

### Recommended Actions (Prioritized)
1. **IMMEDIATE** (4h): Fix 3 P0 security/reliability issues
2. **THIS WEEK** (8h): Add tests to executor/ directory
3. **THIS SPRINT** (12h): Resolve cross-platform issues
4. **NEXT SPRINT** (16h): Consolidate duplicated patterns
5. **ONGOING**: Delete 12 orphan scripts

### ROI Analysis
- Remediation investment: 40 hours
- Expected incident reduction: 65%
- Developer productivity gain: 2h/week
- Annual savings estimate: 104 hours

### Certification
**AUDIT COMPLETE** | Scripts Ready for Production: 89% | Blocking Issues: 3
```

## METRICS

- 100% scripts enumerated and classified
- 100% scripts scored on all 12 dimensions
- Every finding has file path + line number + code snippet
- Dependency graph 100% complete (imports + consumers)
- Orphan detection with confidence scores
- Duplication detection with consolidation targets
- Cross-platform validation on all path/shell operations
- Performance profiling on all IO operations
- Security scan on all exec/eval operations
- Remediation time estimates with copy-paste fixes

## PATHS

Per finding, evaluate:
- **Path A: Inline fix** - Minimal change, lowest risk, <15min
- **Path B: Refactor** - Structural improvement, medium effort, 15-60min
- **Path C: Replace** - Complete rewrite or delete, high effort, >1h

Score by: `(Impact × Urgency) / Effort`

For orphan scripts:
- **Path A: Delete** - No evidence of use, high confidence
- **Path B: Archive** - Low confidence, move to deprecated/
- **Path C: Document** - Keep but add README explaining purpose

## TESTS

Plan acceptance criteria:
- [ ] Every script has a scorecard entry
- [ ] Every P0/P1 finding has copy-paste fix
- [ ] Dependency graph has no unresolved references
- [ ] Orphan scripts have confidence scores >= 70%
- [ ] Cross-platform issues list is complete
- [ ] Security scan covers all exec/eval operations
- [ ] Performance issues include estimated impact
- [ ] Remediation roadmap is ordered by priority
- [ ] Executive summary actionable in 30 seconds
- [ ] All 12 output artifacts generated

## SELECTION

Before closing:
- [ ] Verify every script in inventory has been analyzed
- [ ] Confirm all P0/P1 findings have remediation commands
- [ ] Validate dependency graph against actual imports
- [ ] Cross-check orphan list with git history (recent changes?)
- [ ] Confirm cross-platform issues tested on both OS types
- [ ] Score overall framework script health (0-100)
- [ ] List top 3 highest-impact improvements
- [ ] Final statement: Is the script ecosystem production-ready?
  If NO - list exact blockers and remediation timeline.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scripts_path | string | No | Specific scripts directory (default: .claude/core/scripts) |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for threshold selection |
| focus_dimensions | array<string> | No | Specific dimensions to prioritize |
| exclude_categories | array<string> | No | Script categories to exclude |
| include_orphans | boolean | No | Include orphan analysis (default: true) |
| min_score | number | No | Minimum score to report (default: 0) |
| output_detail | enum(summary,standard,full) | No | Output verbosity (default: standard) |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| script_inventory | array<object> | Complete enumeration with metadata |
| per_script_scorecards | array<object> | Individual reports for each script |
| category_summaries | array<object> | Aggregated reports by category |
| cross_script_analysis | object | Dependency graph, duplications, orphans |
| security_findings | array<object> | Security vulnerabilities |
| compatibility_findings | array<object> | Cross-platform issues |
| performance_findings | array<object> | Performance bottlenecks |
| reliability_findings | array<object> | Reliability gaps |
| remediation_roadmap | array<object> | Prioritized fix list |
| orphan_report | array<object> | Scripts with no consumers |
| framework_scorecard | object | Overall health metrics |
| executive_summary | object | TL;DR summary with actions |
| score | number | Overall health score (0-100) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| metadata | object | Execution metadata: duration, scripts_analyzed, coverage |

---

*MAIS+ Framework v10.3.2 | 37-scripts-forensic-audit | GEM-8 | operational/architecture*
