---
name: mais-quality-tools
description: "MANDATORY comprehensive quality pipeline orchestrator for MAIS+ projects. Runs the FULL 18-phase quality pipeline (quality-pipeline-complete.md) by default at Production scope — CleanCode + Security + QA + Contracts + A11y + Performance + Release Gate — delegating to mais-security-tools, mais-cleancode-enforcement, mais-ui-a11y-tools, mais-playwright, and standalone scripts. Also provides 9 direct QA tools: test generation, flaky detection, mutation testing, coverage trends, pyramid analysis, bug patterns, quality scoring, duplicate finder, coverage reporting. ALWAYS use — NEVER skip — for ANY query about: quality audit, full pipeline, production readiness check, quality score, generating tests, detecting flaky tests, analyzing coverage, test pyramid health, duplicate tests, mutation score, bug patterns, QA tools, test suite health. Trigger ES: auditoria de calidad, pipeline completo, calidad del proyecto, quality score, generar tests, tests flaky, cobertura, piramide, mutation testing, patrones de bugs. Trigger EN: quality audit, full pipeline, project quality, quality score, generate tests, flaky tests, coverage, pyramid, mutation, bug patterns. When invoked generally (no specific --tool), ALWAYS run the comprehensive pipeline — not just QA tools. Do NOT trigger for: writing a single test (mais-qa-one), architecture (senior-architect), running existing tests (Bash)."
---

# MAIS+ Quality Tools v3.1

> Comprehensive quality pipeline orchestrator + 9 QA tools.
> Default: run ALL applicable phases for Production scope.
> Specific tool: run only the requested tool via `--tool=<name>`.

---

## IA-First Contract

**Inputs**: `tool` (optional — specific tool name), `target` (file / dir / project root), `scope` (poc | mvp | mvp+ | production | enterprise — default: production), `opts` (thresholds, flags)

**Outputs** (written to `.claude/Framework/DocContratos/QA/`):

| Output file | Source |
|-------------|--------|
| `pipeline-report.json` | Comprehensive Pipeline (unified) |
| `test-<module>.test.ts` | Tool 1: Test Generator |
| `flaky-report.json` | Tool 2: Flaky Detector |
| `mutation-plan.json` | Tool 3: Mutation (Stryker) |
| `coverage-trend.json` | Tool 4: Coverage Trend |
| `pyramid-analysis.json` | Tool 5: Pyramid Analyzer |
| `bug-patterns.json` | Tool 6: Bug Pattern Detector |
| `coverage-report.json` | Tool 7: Coverage Reporter |
| `duplicate-tests.json` | Tool 8: Duplicate Finder |
| `quality-score.json` | Tool 9: Quality Score (aggregated) |

**Error Codes**:

| Code | Cause | Action |
|------|-------|--------|
| `QT-NO-SOURCE-FILES` | No .ts/.js at target | Verify path + glob pattern |
| `QT-NO-TEST-FILES` | No *.test.ts / *.spec.ts found | Verify test directory |
| `QT-NO-COVERAGE-DATA` | Coverage data missing | Run test:coverage first |
| `QT-NO-RESULTS-HISTORY` | Flaky needs >= 3 CI runs | Collect results across runs |
| `QT-FLAKY-QUARANTINED` | N tests flagged | Add `.skip`; fix root cause |
| `QT-COVERAGE-LOW` | Coverage below threshold | Add tests to uncovered branches |
| `QT-COVERAGE-REGRESSION` | Coverage dropped > 5% | Check removed/skipped tests |
| `QT-PYRAMID-INVERTED` | e2e% > unit% | Replace E2E with unit tests |
| `QT-QUALITY-FAIL` | Score < 60 | Prioritize: coverage > security > complexity |
| `QT-BUG-PATTERN-CRITICAL` | CRITICAL findings | Fix before merge |
| `QT-DUPLICATE-THRESHOLD` | > 200 files for O(n^2) | Split into directory batches |
| `QT-PHASE-BLOCKED` | A pipeline phase returned BLOCK | Fix before continuing |
| `QT-PIPELINE-GAP` | Phase has no tool (RUNNABILITY_GAP) | Document and skip |

---

## Comprehensive Pipeline Protocol

When invoked WITHOUT `--tool` (general invocation like "run quality tools on X", "audit quality of X", "quality pipeline for X"), execute the full pipeline aligned with `quality-pipeline-complete.md`.

### Scope Matrix

| Scope | Phases | Default |
|-------|--------|---------|
| PoC | F0, F1, F2, F5 | No |
| MVP | F0-F2, F4, F5, F11 | No |
| MVP+ | F0-F8, F11, F12 | No |
| **Production** | **F-1, F0-F16** | **YES** |
| Enterprise | All (F-1 through F17) | No |

Override: `--scope=poc` / `--scope=mvp` / etc. If omitted, scope = Production.

### Phase Execution Table

Execute phases in order. For each phase: delegate to the listed skill/script using the Skill tool (see Cross-Skill Delegation below for exact invocations), collect result, record PASS/WARN/FAIL/RUNNABILITY_GAP. A BLOCK in any phase halts subsequent phases. IMPORTANT: For phases F1-F4, F11, F13 you MUST use the Skill tool -- do NOT substitute with manual Grep/Bash analysis.

| Phase | Name | Delegation | RUNNABILITY |
|-------|------|------------|-------------|
| F-1 | Shift-Left (Threat Model) | Manual: check `threat-model.md` exists | GAP-E |
| F0 | Preflight | `node framework-health.js --check all --output json --strict` | EXECUTABLE |
| F1 | CleanCode | Invoke skill `mais-cleancode-enforcement` on target | EXECUTABLE |
| F2 | Security Static | Invoke skill `mais-security-tools --tool=scanSecretsDrift` + `--tool=auditPermissions` + Bug Pattern Detector (Tool 6 below) | EXECUTABLE |
| F3 | Secret History | Invoke skill `mais-security-tools --tool=scanSecretsDrift --checkHistory` | EXECUTABLE |
| F4 | Supply Chain | Invoke skill `mais-security-tools --tool=countDependencies` + `--tool=prioritizeCVEs` + `npm audit --audit-level=high` | EXECUTABLE |
| F5 | Unit Tests | Run test suite + Coverage Reporter (Tool 7) + Pyramid Analyzer (Tool 5) + Flaky Detector (Tool 2) | EXECUTABLE |
| F6 | Integration Tests | Check integration test count and coverage; run if present | EXECUTABLE |
| F7 | Contract Testing | RUNNABILITY_GAP: Pact not integrated | GAP-H |
| F8 | Auth Matrix | RUNNABILITY_GAP: no protocol/script | GAP-I |
| F9 | DAST | RUNNABILITY_GAP: ZAP not in pipeline | GAP-C |
| F10 | Business Logic Sec | RUNNABILITY_GAP: requires manual checklist | GAP-D |
| F11 | E2E | Invoke skill `mais-playwright` if E2E tests exist | EXECUTABLE |
| F12 | Performance | RUNNABILITY_GAP: k6 skill missing | GAP-A |
| F13 | A11y | Invoke skill `mais-ui-a11y-tools` if UI present | EXECUTABLE |
| F14 | Env Parity | RUNNABILITY_GAP: environment-diff.js missing | GAP-J |
| F15 | Release Gate | `node release-gate.js --profile production --output json --strict` | EXECUTABLE |
| F16 | Post-Deploy | Smoke suite check (verify exists) | PARTIAL |
| F17 | Observability | RUNNABILITY_GAP: observability-blueprint.js missing | GAP-L/M/N |

### Execution Protocol

```
1. PARSE scope from --scope flag or default to "production"
2. DETERMINE applicable phases from Scope Matrix
3. FOR EACH applicable phase IN ORDER:
   a. IF RUNNABILITY = EXECUTABLE:
      - Delegate to listed skill/script/tool
      - Collect JSON result
      - Record phase status: PASS / WARN / FAIL / BLOCK
   b. IF RUNNABILITY = GAP-*:
      - Record status as literal string "RUNNABILITY_GAP" (this exact keyword is required by MAIS+ rules)
      - Include the GAP ID (e.g., GAP-H, GAP-I)
      - Continue to next phase (do not block)
   c. IF phase returns BLOCK:
      - Record blocker
      - HALT pipeline (report partial results)
4. AGGREGATE all phase results into Quality Score (Tool 9)
5. WRITE unified pipeline-report.json to DocContratos/QA/
6. PRESENT summary table: phase | status | key finding | action
```

### Unified Report Format (pipeline-report.json)

```json
{
  "pipeline": "mais-quality-tools-v3.1",
  "scope": "production",
  "target": "<path>",
  "timestamp": "<ISO>",
  "phases": [
    { "id": "F0", "name": "Preflight", "status": "PASS", "detail": "..." },
    { "id": "F7", "name": "Contract Testing", "status": "RUNNABILITY_GAP", "gap_id": "GAP-H" }
  ],
  "summary": {
    "total_phases": 18,
    "executed": 10,
    "passed": 8,
    "warned": 1,
    "failed": 1,
    "gaps": 8,
    "blocked": false
  },
  "quality_score": { "score": 74, "grade": "C", "status": "WARN" },
  "recommendations": ["..."]
}
```

### Cross-Skill Delegation (MANDATORY)

For phases that delegate to other skills, you MUST invoke them using the Skill tool. Do NOT replicate their analysis manually with Grep/Bash -- the whole point of the pipeline orchestrator is to delegate, collect results, and aggregate. Manual grep-based analysis is explicitly forbidden for phases that have a skill delegation listed.

**How to delegate** -- use the Skill tool like this:

```
Phase F1 (CleanCode):
  Skill tool -> skill: "mais-cleancode-enforcement", args: "<target-path>"
  Collect: CleanCode score, CCN violations, LOC violations

Phase F2 (Security Static):
  Skill tool -> skill: "mais-security-tools", args: "--tool=scanSecretsDrift <target-path>"
  Skill tool -> skill: "mais-security-tools", args: "--tool=auditPermissions <target-path>"
  Also run: Bug Pattern Detector (Tool 6) directly on target files
  Collect: secrets findings, permission audit, bug patterns

Phase F3 (Secret History):
  Skill tool -> skill: "mais-security-tools", args: "--tool=scanSecretsDrift --checkHistory <target-path>"
  Collect: historical secrets findings

Phase F4 (Supply Chain):
  Skill tool -> skill: "mais-security-tools", args: "--tool=countDependencies <target-path>"
  Skill tool -> skill: "mais-security-tools", args: "--tool=prioritizeCVEs <target-path>"
  Also run: npm audit --audit-level=high via Bash
  Collect: dependency count, CVE prioritization, audit results

Phase F11 (E2E):
  Skill tool -> skill: "mais-playwright", args: "<target-path>"
  Collect: E2E test results, pass/fail count

Phase F13 (A11y):
  Skill tool -> skill: "mais-ui-a11y-tools", args: "<target-path>"
  Collect: violations count, WCAG level, contrast issues
```

**Script-based phases** -- invoke via Bash (not skills):

```
Phase F0 (Preflight):
  Bash: node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict

Phase F15 (Release Gate):
  Bash: node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict
```

**Self-contained phases** -- use the QA Tools defined below directly:

| Phase | Tool | Action |
|-------|------|--------|
| F5 | Tool 5 (Pyramid) + Tool 7 (Coverage) + Tool 2 (Flaky) | Run vitest, parse coverage, analyze pyramid |
| F6 | Bash + Tool 5 | Run integration tests, count and classify |

If a delegated skill is unavailable (Skill tool fails), record the phase as WARN with note "skill unavailable" and continue. Never silently replace delegation with manual analysis.

---

## Tool 1 — AI Test Generator

LLM-driven: Claude reads the source file and generates tests directly.

1. Read the source file; identify all exported functions, classes, and public methods
2. For each unit: extract param types, return type, side effects, external dependencies to mock
3. Generate test cases per unit: happy path + boundary values (min/max/empty/null) + at least one error/rejection path
4. Detect test framework from `package.json` (jest > vitest > mocha; default: jest)
5. Write `.test.ts` in BDD format: `describe('unitName') > it('should <behavior> when <condition>')`
6. Mock all external I/O (fs, network, DB) — unit tests must have zero real side effects
7. Write to `.claude/Framework/DocContratos/QA/test-<module>.test.ts`

---

## Tool 2 — Flaky Test Detector

Input: JSON array of `TestResult` from multiple CI runs (>= 3 times).

```typescript
import { readFileSync } from 'fs';

interface TestResult { testName: string; passed: boolean; duration: number; error?: string; }
interface FlakySummary {
  passRate:       number;
  isFlaky:        boolean;
  recommendation: 'FIX' | 'QUARANTINE' | 'PASS';
  hints:          string[];
}

export function detectFlaky(
  resultsPath: string,
  opts: { threshold?: number } = {},
): { flaky: string[]; quarantined: string[]; analysis: Record<string, FlakySummary> } {
  const threshold = opts.threshold ?? 0.7;
  const results: TestResult[] = JSON.parse(readFileSync(resultsPath, 'utf8'));

  const byTest = results.reduce<Record<string, TestResult[]>>((acc, r) => {
    (acc[r.testName] ??= []).push(r);
    return acc;
  }, {});

  const analysis: Record<string, FlakySummary> = {};
  for (const [name, runs] of Object.entries(byTest)) {
    const passRate = runs.filter(r => r.passed).length / runs.length;
    const failures = runs.filter(r => !r.passed);
    const hints: string[] = [];
    if (failures.some(f => f.error?.includes('timeout'))) hints.push('TIMEOUT');
    if (failures.some(f => f.error?.includes('network'))) hints.push('NETWORK');
    if (failures.some(f => f.duration > 5000))             hints.push('SLOW');
    analysis[name] = {
      passRate,
      isFlaky:        passRate > 0 && passRate < threshold,
      recommendation: passRate === 0 ? 'FIX' : passRate < threshold ? 'QUARANTINE' : 'PASS',
      hints:          hints.length ? hints : (passRate < threshold ? ['UNKNOWN'] : []),
    };
  }
  return {
    flaky:       Object.entries(analysis).filter(([, v]) => v.isFlaky).map(([k]) => k),
    quarantined: Object.entries(analysis).filter(([, v]) => v.recommendation === 'QUARANTINE').map(([k]) => k),
    analysis,
  };
}
```

---

## Tool 3 — Mutation Testing (Stryker)

Mutation testing requires a real runner. Use [Stryker Mutator](https://stryker-mutator.io/):

```bash
# For Jest projects:
npm install --save-dev @stryker-mutator/core @stryker-mutator/jest-runner
# For Vitest projects:
npm install --save-dev @stryker-mutator/core @stryker-mutator/vitest-runner
```

Recommended `stryker.config.json` for MAIS+ TypeScript projects:

```json
{
  "testRunner": "jest",
  "coverageAnalysis": "perTest",
  "reporters": ["html", "json", "clear-text"],
  "thresholds": { "high": 80, "low": 60, "break": 50 },
  "mutate": ["src/**/*.ts", "!src/**/*.spec.ts", "!src/**/*.test.ts"],
  "timeoutMS": 60000
}
```

```bash
npx stryker run
# Output: reports/mutation/mutation.json
# Copy summary to: .claude/Framework/DocContratos/QA/mutation-plan.json
```

Gate: mutation score < 50 -> `QT-QUALITY-FAIL`. Score 50-80 -> `WARN`. >= 80 -> `PASS`.

---

## Tool 4 — Coverage Trend

Pure computation. Input: `CoveragePoint[]` from CI history (date + coverage %).

```typescript
interface CoveragePoint { date: string; coverage: number; }

export function trackCoverageTrend(
  history: CoveragePoint[],
  opts: { alertThreshold?: number; windowSize?: number } = {},
): { current: number; trend: 'UP' | 'DOWN' | 'STABLE'; delta: number; alert: boolean; history: CoveragePoint[] } {
  const threshold  = opts.alertThreshold ?? -5;
  const windowSize = opts.windowSize ?? 7;
  const recent     = history.slice(-windowSize);
  if (recent.length < 2) return { current: recent[0]?.coverage ?? 0, trend: 'STABLE', delta: 0, alert: false, history: recent };
  const delta = recent.at(-1)!.coverage - recent[0].coverage;
  return {
    current: recent.at(-1)!.coverage,
    trend:   delta > 0.5 ? 'UP' : delta < -0.5 ? 'DOWN' : 'STABLE',
    delta:   parseFloat(delta.toFixed(2)),
    alert:   delta < threshold,
    history: recent,
  };
}
```

---

## Tool 5 — Pyramid Analyzer

```typescript
import { readdirSync } from 'fs';
import { join }        from 'path';

function findTestFiles(dir: string): string[] {
  const out: string[] = [];
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory() && entry.name !== 'node_modules' && !entry.name.startsWith('.')) {
        out.push(...findTestFiles(full));
      } else if (/\.(test|spec)\.[tj]sx?$/.test(entry.name)) {
        out.push(full);
      }
    }
  } catch { /* skip unreadable dirs */ }
  return out;
}

export function analyzePyramid(
  dir: string,
): { total: number; actual: Record<string, number>; target: Record<string, number>; status: string; health: number } {
  const target = { unit: 70, integration: 20, e2e: 10 };
  const files  = findTestFiles(dir);
  const counts = files.reduce<Record<string, number>>((acc, f) => {
    const type = /\.(e2e|playwright|cypress)\./i.test(f) || /\/(e2e|playwright|cypress)\//i.test(f) ? 'e2e'
               : /\.(integration|api)\./i.test(f) || /\/(integration|api)\//i.test(f)              ? 'integration'
               : 'unit';
    acc[type] = (acc[type] ?? 0) + 1;
    return acc;
  }, { unit: 0, integration: 0, e2e: 0 });

  const total  = counts.unit + counts.integration + counts.e2e;
  const pct    = (n: number) => total ? Math.round((n / total) * 100) : 0;
  const actual = { unit: pct(counts.unit), integration: pct(counts.integration), e2e: pct(counts.e2e) };
  const dev    = Math.abs(actual.unit - target.unit) + Math.abs(actual.integration - target.integration) + Math.abs(actual.e2e - target.e2e);
  return {
    total, actual, target,
    health: Math.max(0, 100 - dev),
    status: actual.e2e > actual.unit ? 'INVERTED' : dev > 30 ? 'ICE_CREAM' : 'HEALTHY',
  };
}
```

---

## Tool 6 — Bug Pattern Detector

```typescript
import { readFileSync, statSync } from 'fs';
import { basename }               from 'path';

type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM';
interface Finding { file: string; pattern: string; line: number; severity: Severity; }

const PATTERNS: { name: string; regex: RegExp; severity: Severity }[] = [
  { name: 'EMPTY_CATCH',     regex: /catch\s*\([^)]*\)\s*\{\s*\}/g,                                severity: 'HIGH'     },
  { name: 'HARDCODED_CRED',  regex: /(password|secret|token|apikey)\s*=\s*['"][^'"]{4,}['"]/gi,    severity: 'CRITICAL' },
  { name: 'SQL_INJECTION',   regex: /["'`]\s*\+\s*\w+.*?(SELECT|INSERT|UPDATE|DELETE)/gi,          severity: 'CRITICAL' },
  { name: 'SHELL_INJECTION', regex: /exec\s*\([^)]*\+[^)]*\)/g,                                   severity: 'CRITICAL' },
  { name: 'UNBOUND_LOOP',    regex: /while\s*\(\s*true\s*\)/g,                                     severity: 'MEDIUM'   },
  { name: 'CONSOLE_SECRET',  regex: /console\.(log|info|debug)\s*\([^)]*?(token|password|secret)/gi, severity: 'HIGH'  },
  { name: 'NULL_CHECK',      regex: /if\s*\(\s*\w+\s*==\s*null\s*\|\|\s*\w+\s*===\s*undefined\s*\)/g, severity: 'MEDIUM' },
];

export function detectBugPatterns(files: string[]): { total: number; critical: number; findings: Finding[] } {
  const findings: Finding[] = [];
  for (const file of files) {
    if (basename(file).endsWith('.min.js') || statSync(file).size > 500_000) continue;
    const content = readFileSync(file, 'utf8');
    for (const p of PATTERNS) {
      for (const match of content.matchAll(p.regex)) {
        const line = content.slice(0, match.index).split('\n').length;
        findings.push({ file, pattern: p.name, line, severity: p.severity });
      }
    }
  }
  return { total: findings.length, critical: findings.filter(f => f.severity === 'CRITICAL').length, findings };
}
```

---

## Tool 7 — Coverage Reporter

Reads coverage data produced by test runners (Istanbul format or v8 coverage-final.json).

```typescript
import { readFileSync } from 'fs';

interface FileCov { lines: { pct: number }; branches: { pct: number }; functions: { pct: number }; statements: { pct: number }; }

export function reportCoverage(
  coveragePath: string,
  opts: { threshold?: number } = {},
): { overall: number; lines: number; branches: number; functions: number; lowFiles: string[]; status: string } {
  const threshold = opts.threshold ?? 80;
  const data      = JSON.parse(readFileSync(coveragePath, 'utf8')) as Record<string, FileCov>;
  const totals    = data['total'] ?? { lines: { pct: 0 }, branches: { pct: 0 }, functions: { pct: 0 }, statements: { pct: 0 } };
  const lowFiles  = Object.entries(data)
    .filter(([k, v]) => k !== 'total' && v.lines.pct < threshold)
    .map(([k]) => k);
  const overall = Math.round((totals.lines.pct + totals.branches.pct + totals.functions.pct) / 3);
  return { overall, lines: totals.lines.pct, branches: totals.branches.pct, functions: totals.functions.pct, lowFiles, status: overall >= threshold ? 'PASS' : 'FAIL' };
}
```

---

## Tool 8 — Duplicate Test Finder

O(n^2) — guarded at 200 files. Split into directory batches for larger repos.

```typescript
import { readFileSync } from 'fs';

function extractBlocks(content: string, file: string): { name: string; body: string; file: string }[] {
  const blocks: { name: string; body: string; file: string }[] = [];
  for (const m of content.matchAll(/(?:it|test)\s*\(\s*['"`]([^'"`]+)['"`]\s*,[^{]+\{([\s\S]+?)\}\s*\)/g)) {
    blocks.push({ name: m[1], body: m[2].trim(), file });
  }
  return blocks;
}

function similarity(a: string, b: string): number {
  const sa = new Set(a.toLowerCase().split(/\s+/));
  const sb = new Set(b.toLowerCase().split(/\s+/));
  return [...sa].filter(t => sb.has(t)).length / Math.max(sa.size, sb.size);
}

export function findDuplicateTests(
  files: string[],
  opts: { threshold?: number; maxFiles?: number } = {},
): { totalTests: number; duplicates: number; pairs: { test1: string; test2: string; sim: number }[] } {
  const maxFiles = opts.maxFiles ?? 200;
  if (files.length > maxFiles) throw new Error(`QT-DUPLICATE-THRESHOLD: ${files.length} files > ${maxFiles}. Split into batches.`);
  const blocks = files.flatMap(f => extractBlocks(readFileSync(f, 'utf8'), f));
  const pairs: { test1: string; test2: string; sim: number }[] = [];
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const s = similarity(blocks[i].body, blocks[j].body);
      if (s >= (opts.threshold ?? 0.8)) {
        pairs.push({ test1: `${blocks[i].file}::${blocks[i].name}`, test2: `${blocks[j].file}::${blocks[j].name}`, sim: Math.round(s * 100) });
      }
    }
  }
  return { totalTests: blocks.length, duplicates: pairs.length, pairs: pairs.sort((a, b) => b.sim - a.sim) };
}
```

---

## Tool 9 — Quality Score (Aggregated)

Aggregates metrics from ALL pipeline phases — not just QA tools. When running comprehensive pipeline, this score incorporates security, cleancode, a11y, and release gate results.

```typescript
interface QualityMetrics {
  coverage:          number;   // 0-100 (lines %)
  mutationScore?:    number;   // 0-100 (Stryker output)
  avgComplexity?:    number;   // mean CCN across modules
  duplicationPct?:   number;   // % duplicate tests (Tool 8)
  criticalPatterns?: number;   // count from Tool 6
  pyramidHealth?:    number;   // 0-100 from Tool 5
  // Cross-skill inputs (from comprehensive pipeline):
  securityScore?:    number;   // 0-100 from mais-security-tools posture
  cleanCodeScore?:   number;   // 0-100 from mais-cleancode-enforcement
  a11yViolations?:   number;   // count from mais-ui-a11y-tools
  releaseGate?:      'PASS' | 'BLOCK'; // from release-gate.js
}

export function calculateQualityScore(
  m: QualityMetrics,
): { score: number; grade: 'A'|'B'|'C'|'D'|'F'; breakdown: Record<string, number>; status: 'PASS'|'WARN'|'FAIL' } {
  const scores = {
    coverage:    m.coverage,
    mutation:    m.mutationScore    ?? 50,
    complexity:  m.cleanCodeScore   ?? (100 - Math.min(m.avgComplexity ?? 5, 50) * 2),
    duplication: 100 - Math.min(m.duplicationPct ?? 0, 20) * 5,
    security:    m.securityScore    ?? (100 - Math.min(m.criticalPatterns ?? 0, 50) * 2),
    pyramid:     m.pyramidHealth    ?? 100,
    a11y:        m.a11yViolations != null ? Math.max(0, 100 - m.a11yViolations * 10) : 90,
  };
  // Weights: coverage 20%, mutation 15%, complexity 15%, security 20%, pyramid 10%, duplication 5%, a11y 15%
  const w = { coverage: 0.20, mutation: 0.15, complexity: 0.15, duplication: 0.05, security: 0.20, pyramid: 0.10, a11y: 0.15 };
  const total = (Object.keys(w) as (keyof typeof w)[]).reduce((s, k) => s + scores[k] * w[k], 0);
  let score = Math.round(total);
  // Release gate override: if BLOCK, cap score at 59 (grade F/D)
  if (m.releaseGate === 'BLOCK') score = Math.min(score, 59);
  return {
    score,
    grade:     score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F',
    breakdown: scores,
    status:    score >= 80 ? 'PASS' : score >= 60 ? 'WARN' : 'FAIL',
  };
}
```

---

## Edge Cases

- **General invocation without --tool**: Triggers comprehensive pipeline at Production scope. This is the intended default behavior — not a fallback.
- **Specific --tool invocation**: Runs ONLY that tool. Does not trigger full pipeline.
- **Empty test suite**: Tools 5, 8, 9 return zero counts; emit `QT-NO-TEST-FILES` and suggest scaffolding.
- **Coverage format**: Supports both Istanbul `coverage-summary.json` and v8 `coverage-final.json`. Parse accordingly.
- **Flaky detection**: Needs >= 3 CI run entries; fewer runs produce unreliable pass rates.
- **Tool 8 O(n^2) cap**: `findDuplicateTests` throws `QT-DUPLICATE-THRESHOLD` above 200 files.
- **Binary / minified files**: `detectBugPatterns` skips files > 500 KB or `*.min.js`.
- **RUNNABILITY_GAP phases**: Phases with GAP-* status MUST use the exact keyword "RUNNABILITY_GAP" in their status field (not "GAP" or "SKIP"). Pipeline continues past them.
- **Cross-skill unavailability**: If a Skill tool invocation fails, record as WARN (not BLOCK) and continue. But you MUST attempt the Skill tool invocation first -- never skip straight to manual analysis.
- **Stryker on large repos**: Scope `mutate` glob to changed files only; full-repo mutation can exceed 60 minutes.

---

*mais-quality-tools v3.1 | MAIS+ Framework | Comprehensive Pipeline Orchestrator + 9 QA Tools*
