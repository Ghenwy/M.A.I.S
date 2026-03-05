---
name: mais-quality-tools
description: "QA tooling: test generation, flaky detection, mutation, coverage trends, pyramid analysis, bug patterns, quality scoring. Use for QA automation."
---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | tool_name (detectFlaky / analyzeCoverage / detectBugPatterns / scoreQuality / etc.), project files, options (runs, threshold) |
| **Outputs** | JSON report con findings, quality score, quarantined tests, coverage trends, bug patterns |
| **Quality Gates** | LINT, BUILD, UNIT, E2E |
| **Error Codes** | QT-NO-TESTS: no test files found / QT-FLAKY-QUARANTINE: flaky tests quarantined / QT-COVERAGE-LOW: coverage below threshold |

# MAIS+ Quality Tools v1.0

> 9 QA tools in one skill. IA-first, compact, executable.

## Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | project_root, tool_name, options |
| **Outputs** | JSON reports |
| **Errors** | `QT-NO-COVERAGE` | `QT-NO-TESTS` | `QT-PARSE-FAIL` |

---

## TOOLS

### 1. AI Test Generator (GC1)
```javascript
function generateTests(sourceFile, opts = {}) {
  const content = fs.readFileSync(sourceFile, 'utf8');
  const framework = detectFramework(content);
  const functions = extractFunctions(content, framework);
  const tests = functions.map(fn => ({ name: `test_${fn.name}`, cases: generateTestCases(fn), setup: generateSetup(fn, framework), asserts: generateAsserts(fn, framework) }));
  return { source: sourceFile, framework, generated: tests.length, testCode: renderTestFile(tests, framework), coverage: { estimated: estimateCoverage(tests, functions) } };
}
function generateTestCases(fn) {
  const cases = [];
  if (fn.params.some(p => p.type === 'number')) cases.push({ name: 'min', args: getMinValues(fn.params) }, { name: 'max', args: getMaxValues(fn.params) }, { name: 'zero', args: getZeroValues(fn.params) });
  cases.push({ name: 'null', args: getNullValues(fn.params), expectError: true }, { name: 'empty', args: getEmptyValues(fn.params) }, { name: 'valid', args: getValidValues(fn.params) });
  return cases;
}
```

### 2. Flaky Test Detector (GC2)
```javascript
function detectFlaky(testResults, opts = {}) {
  const runs = opts.runs || 5, threshold = opts.threshold || 0.7;
  const byTest = groupBy(testResults, 'testName');
  const analysis = {};
  for (const [name, results] of Object.entries(byTest)) {
    const passRate = results.filter(r => r.passed).length / results.length;
    analysis[name] = { passRate, isFlaky: passRate < threshold && passRate > 0, recommendation: passRate < threshold ? (passRate === 0 ? 'FIX' : 'QUARANTINE') : 'PASS', rootCauseHints: diagnoseFlaky(results) };
  }
  return { total: Object.keys(analysis).length, flaky: Object.values(analysis).filter(a => a.isFlaky).map(a => a.name), quarantined: Object.values(analysis).filter(a => a.recommendation === 'QUARANTINE').map(a => a.name), analysis };
}
function diagnoseFlaky(results) {
  const hints = [], failures = results.filter(r => !r.passed);
  if (failures.some(f => f.error?.includes('timeout'))) hints.push('TIMEOUT');
  if (failures.some(f => f.error?.includes('network'))) hints.push('NETWORK');
  if (failures.some(f => f.duration > 5000)) hints.push('SLOW');
  return hints.length ? hints : ['UNKNOWN'];
}
```

### 3. Mutation Selector (GC4)
```javascript
function selectMutations(changedFiles, coverage, opts = {}) {
  const budget = opts.budget || 100;
  const changedLines = extractChangedLines(changedFiles);
  const scored = changedLines.map(line => ({ ...line, score: scoreMutation(line, coverage), mutations: generateMutationsForLine(line) }));
  const selected = scored.sort((a, b) => b.score - a.score).slice(0, budget);
  return { totalLines: changedLines.length, selectedMutations: selected.flatMap(s => s.mutations).slice(0, budget), estimatedTime: `${Math.ceil(selected.length * 0.5)}min` };
}
function generateMutationsForLine(line) {
  const m = [];
  if (/[+\-*/]/.test(line.code)) m.push({ type: 'ARITHMETIC', line: line.number });
  if (/\b(if|while|for)\b/.test(line.code)) m.push({ type: 'CONDITIONAL', line: line.number });
  if (/[<>=!]=?/.test(line.code)) m.push({ type: 'COMPARISON', line: line.number });
  if (/\b(true|false)\b/.test(line.code)) m.push({ type: 'BOOLEAN', line: line.number });
  return m;
}
```

### 4. Coverage Trend (MR1)
```javascript
function trackCoverageTrend(history, opts = {}) {
  const threshold = opts.alertThreshold || -5, window = opts.window || 7;
  const recent = history.slice(-window);
  const delta = recent[recent.length - 1]?.coverage - recent[0]?.coverage;
  return { current: recent[recent.length - 1]?.coverage || 0, trend: delta > 0 ? 'UP' : delta < 0 ? 'DOWN' : 'STABLE', delta: delta?.toFixed(2) || 0, alert: (delta || 0) < threshold, history: recent.map(h => ({ date: h.date, coverage: h.coverage })) };
}
```

### 5. Pyramid Analyzer (MR3)
```javascript
function analyzePyramid(testFiles, opts = {}) {
  const target = opts.target || { unit: 70, integration: 20, e2e: 10 };
  const classified = testFiles.map(f => ({ file: f, type: classifyTest(f), count: countTestsInFile(f) }));
  const byType = groupBy(classified, 'type');
  const totals = { unit: byType.unit?.reduce((s, t) => s + t.count, 0) || 0, integration: byType.integration?.reduce((s, t) => s + t.count, 0) || 0, e2e: byType.e2e?.reduce((s, t) => s + t.count, 0) || 0 };
  const total = totals.unit + totals.integration + totals.e2e;
  const actual = { unit: total ? Math.round((totals.unit / total) * 100) : 0, integration: total ? Math.round((totals.integration / total) * 100) : 0, e2e: total ? Math.round((totals.e2e / total) * 100) : 0 };
  const deviation = Math.abs(actual.unit - target.unit) + Math.abs(actual.integration - target.integration) + Math.abs(actual.e2e - target.e2e);
  return { total, actual, target, health: Math.max(0, 100 - deviation), status: actual.e2e > actual.unit ? 'INVERTED' : deviation > 30 ? 'ICE_CREAM' : 'HEALTHY' };
}
function classifyTest(file) {
  if (/\.?(e2e|playwright|cypress)/i.test(file)) return 'e2e';
  if (/\.?(integration|api|service)/i.test(file)) return 'integration';
  return 'unit';
}
```

### 6. Bug Pattern Detector (MR4)
```javascript
function detectBugPatterns(sourceFiles, opts = {}) {
  const patterns = [
    { name: 'NULL_CHECK', regex: /\.\w+\(\)\s*[;{]/g, severity: 'HIGH' },
    { name: 'EMPTY_CATCH', regex: /catch\s*\([^)]+\)\s*{\s*}/g, severity: 'HIGH' },
    { name: 'HARDCODED_CRED', regex: /(password|secret|token)\s*=\s*['"][^'"]+['"]/gi, severity: 'CRITICAL' },
    { name: 'SQL_INJECTION', regex: /["'`]\s*\+\s*\w+.*(?:SELECT|INSERT|UPDATE|DELETE)/gi, severity: 'CRITICAL' },
    { name: 'UNBOUND_LOOP', regex: /while\s*\(\s*true\s*\)/g, severity: 'MEDIUM' }
  ];
  const findings = [];
  for (const file of sourceFiles) {
    const content = readFile(file);
    for (const p of patterns) {
      const matches = [...content.matchAll(p.regex)];
      for (const m of matches) findings.push({ file, pattern: p.name, line: getLineNumber(content, m.index), severity: p.severity });
    }
  }
  return { total: findings.length, bySeverity: groupCount(findings, 'severity'), findings };
}
```

### 7. Coverage Reporter (Gem 1)
```javascript
function reportCoverage(coverageFile, opts = {}) {
  const data = parseCoverageFile(coverageFile);
  const files = Object.entries(data);
  const summary = { lines: aggregate(files, 'lines'), statements: aggregate(files, 'statements'), branches: aggregate(files, 'branches'), functions: aggregate(files, 'functions') };
  const lowCoverage = files.filter(([_, f]) => f.lines.pct < (opts.threshold || 80));
  return { summary: { ...summary, overall: average(summary) }, files: files.length, lowCoverage: lowCoverage.map(([f, d]) => ({ file: f, coverage: d.lines.pct })), status: average(summary) >= (opts.threshold || 80) ? 'PASS' : 'FAIL' };
}
function aggregate(files, type) {
  const total = files.reduce((s, [_, f]) => s + f[type].total, 0);
  const covered = files.reduce((s, [_, f]) => s + f[type].covered, 0);
  return { total, covered, pct: total ? Math.round((covered / total) * 100) : 0 };
}
```

### 8. Duplicate Finder (Gem 7)
```javascript
function findDuplicateTests(testFiles, opts = {}) {
  const threshold = opts.similarity || 0.8;
  const tests = testFiles.flatMap(file => extractTestBlocks(readFile(file)).map(t => ({ ...t, file })));
  const duplicates = [];
  for (let i = 0; i < tests.length; i++) {
    for (let j = i + 1; j < tests.length; j++) {
      const sim = calcSimilarity(tests[i].body, tests[j].body);
      if (sim >= threshold) duplicates.push({ test1: { name: tests[i].name, file: tests[i].file }, test2: { name: tests[j].name, file: tests[j].file }, similarity: Math.round(sim * 100) });
    }
  }
  return { totalTests: tests.length, duplicates: duplicates.length, pairs: duplicates.sort((a, b) => b.similarity - a.similarity) };
}
function calcSimilarity(a, b) {
  const t1 = new Set(a.toLowerCase().split(/\s+/)), t2 = new Set(b.toLowerCase().split(/\s+/));
  return [...t1].filter(t => t2.has(t)).length / Math.max(t1.size, t2.size);
}
```

### 9. Quality Score (Gem 10)
```javascript
function calculateQualityScore(metrics, opts = {}) {
  const w = opts.weights || { coverage: 0.25, mutation: 0.20, complexity: 0.15, duplications: 0.10, security: 0.15, pyramid: 0.15 };
  const scores = {
    coverage: metrics.coverage || 0, mutation: metrics.mutationScore || 0,
    complexity: 100 - Math.min(metrics.avgComplexity || 0, 50) * 2,
    duplications: 100 - Math.min(metrics.duplicationPercent || 0, 20) * 5,
    security: 100 - Math.min(metrics.securityIssues || 0, 50) * 2,
    pyramid: metrics.pyramidHealth || 100
  };
  const total = Object.entries(w).reduce((s, [k, wt]) => s + scores[k] * wt, 0);
  return { score: Math.round(total), grade: total >= 90 ? 'A' : total >= 80 ? 'B' : total >= 70 ? 'C' : total >= 60 ? 'D' : 'F', breakdown: scores, status: total >= 80 ? 'PASS' : total >= 60 ? 'WARN' : 'FAIL' };
}
```

---

## Usage
```bash
/skill:mais-quality-tools --tool=generateTests --source=src/utils.ts
/skill:mais-quality-tools --tool=detectFlaky --results=test-results.json
/skill:mais-quality-tools --tool=analyzePyramid --dir=tests/
/skill:mais-quality-tools --tool=calculateQualityScore --metrics=metrics.json
/skill:mais-quality-tools --tool=detectBugPatterns --files=src/**/*.ts
```

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*mais-quality-tools v1.0 | MAIS+ Framework | 9 QA Tools*
