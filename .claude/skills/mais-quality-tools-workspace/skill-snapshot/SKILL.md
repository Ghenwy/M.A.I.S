---
name: mais-quality-tools
description: "MANDATORY QA tooling suite with 9 tools: test generation, flaky detection, mutation testing, coverage trends, pyramid analysis, bug pattern detection, quality scoring, duplicate finder, and coverage reporting that Claude cannot execute without this skill. ALWAYS use -- NEVER skip -- for ANY query about generating tests, detecting flaky tests, analyzing coverage, assessing test pyramid health, finding duplicate tests, calculating quality scores, or detecting bug patterns. Trigger ES: generar tests, tests flaky, analizar cobertura, coverage bajo, piramide de tests, tests duplicados, mutation testing, quality score, patrones de bugs, calidad del codigo. Trigger EN: generate tests, detect flaky tests, analyze coverage, test pyramid, duplicate tests, mutation score, quality score, bug patterns, QA tools, test suite health. Do NOT trigger for: writing a single test (mais-qa-one), security scans (mais-security-tools), architecture (senior-architect), running tests (Bash)."
---

# MAIS+ Quality Tools v2.1

> 9 QA tools. TypeScript-first. No pseudo-code — all functions use only Node.js built-ins.

---

## IA-First Contract

**Inputs**: `tool` (name below), `target` (file / dir / JSON path), `opts` (thresholds, window size)

**Outputs** (written to `.claude/Framework/DocContratos/QA/`):

| Output file | Tool |
|-------------|------|
| `test-<module>.test.ts` | Test Generator |
| `flaky-report.json` | Flaky Detector |
| `mutation-plan.json` | Mutation (Stryker config) |
| `coverage-trend.json` | Coverage Trend |
| `pyramid-analysis.json` | Pyramid Analyzer |
| `bug-patterns.json` | Bug Pattern Detector |
| `coverage-report.json` | Coverage Reporter |
| `duplicate-tests.json` | Duplicate Finder |
| `quality-score.json` | Quality Score |

**Error Codes**:

| Code | Cause | Action |
|------|-------|--------|
| `QT-NO-SOURCE-FILES` | No .ts/.js at target | Verify path + glob pattern |
| `QT-NO-TEST-FILES` | No *.test.ts / *.spec.ts found | Verify test directory |
| `QT-NO-COVERAGE-DATA` | coverage-summary.json missing | Run `npx jest --coverage` first |
| `QT-NO-RESULTS-HISTORY` | Flaky needs >= 3 CI run entries | Collect results across runs |
| `QT-FLAKY-QUARANTINED` | N tests flagged for quarantine | Add `.skip`; fix root cause |
| `QT-COVERAGE-LOW` | Coverage below threshold | Add tests to uncovered branches |
| `QT-COVERAGE-REGRESSION` | Coverage dropped > 5% | Check removed/skipped tests |
| `QT-PYRAMID-INVERTED` | e2e% > unit% (anti-pattern) | Replace E2E with unit tests |
| `QT-QUALITY-FAIL` | Score < 60 | Prioritize: coverage > security > complexity |
| `QT-BUG-PATTERN-CRITICAL` | CRITICAL severity findings | Fix before merge (block PR) |
| `QT-DUPLICATE-THRESHOLD` | > 200 files for O(n^2) scan | Split into directory batches |

---

## Workflow

1. Identify tool from `--tool` flag or user intent
2. Read target files or accept JSON input path
3. Execute relevant tool below
4. Write output JSON to `.claude/Framework/DocContratos/QA/`
5. Report: tool + inputs + key findings + gate (PASS / WARN / FAIL)
6. Suggest next steps if gate = WARN or FAIL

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

Input: JSON array of `TestResult` from multiple CI runs (`npx jest --json > results.json`, repeated >= 3 times).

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
  "testRunner": "jest",            // or "vitest" for Vitest projects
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

Gate: mutation score < 50 → `QT-QUALITY-FAIL`. Score 50-80 → `WARN`. >= 80 → `PASS`.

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

Reads Istanbul `coverage-summary.json` produced by `npx jest --coverage`.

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

## Tool 9 — Quality Score

Pure computation. Aggregate metrics from all other tools.

```typescript
interface QualityMetrics {
  coverage:          number;   // 0-100 (lines %)
  mutationScore?:    number;   // 0-100 (Stryker output)
  avgComplexity?:    number;   // mean CCN across modules
  duplicationPct?:   number;   // % duplicate tests (Tool 8)
  criticalPatterns?: number;   // count from Tool 6
  pyramidHealth?:    number;   // 0-100 from Tool 5
}

export function calculateQualityScore(
  m: QualityMetrics,
): { score: number; grade: 'A'|'B'|'C'|'D'|'F'; breakdown: Record<string, number>; status: 'PASS'|'WARN'|'FAIL' } {
  const scores = {
    coverage:    m.coverage,
    mutation:    m.mutationScore  ?? 50,
    complexity:  100 - Math.min(m.avgComplexity   ?? 5,  50) * 2,
    duplication: 100 - Math.min(m.duplicationPct  ?? 0,  20) * 5,
    security:    100 - Math.min(m.criticalPatterns ?? 0,  50) * 2,
    pyramid:     m.pyramidHealth ?? 100,
  };
  const w = { coverage: 0.25, mutation: 0.20, complexity: 0.15, duplication: 0.10, security: 0.15, pyramid: 0.15 };
  const total = (Object.keys(w) as (keyof typeof w)[]).reduce((s, k) => s + scores[k] * w[k], 0);
  const score = Math.round(total);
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

- **Empty test suite**: Tools 5, 8, 9 return zero counts; emit `QT-NO-TEST-FILES` and suggest scaffolding.
- **Coverage format**: Expects Istanbul `coverage-summary.json` (Jest default). V8 raw format requires `--coverageProvider=babel` to produce Istanbul output.
- **Flaky detection**: Needs >= 3 CI run entries in the results JSON; fewer runs produce statistically unreliable pass rates.
- **Tool 8 O(n^2) cap**: `findDuplicateTests` throws `QT-DUPLICATE-THRESHOLD` above 200 files — batch by directory.
- **Binary / minified files**: `detectBugPatterns` skips files > 500 KB or matching `*.min.js` to avoid false positives and OOM.
- **Tool 1 generated tests**: Always mock external I/O — generated tests are unit tests, not integration tests.
- **Stryker on large repos**: Scope `mutate` glob to changed files only; full-repo mutation can exceed 60 minutes.
- **Coverage per file vs overall**: Tool 7 reports both; a single low-coverage file can hide behind a healthy overall average.

---

*mais-quality-tools v2.1 | MAIS+ Framework | 9 QA Tools — TypeScript-first, runnable*
