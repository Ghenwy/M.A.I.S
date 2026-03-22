---
name: mais-code-analysis
description: "MANDATORY skill for ALL dead code, memory leak, and duplicate code analysis. Claude cannot execute static code analysis without this skill -- it provides 3 real runtime tools (findDeadCode, detectMemoryLeaks, findDuplicateCode) for JS/TS/Python/Java/Go that produce JSON reports in .claude/Framework/reports/code-analysis/. ALWAYS use this skill instead of Agent tool, Read tool, or manual grep when analyzing code quality. NEVER skip this skill for: unused exports, unreachable code paths, setInterval without clear, goroutine leaks, file open without close, static collection growth, copy-paste detection, or normalized block fingerprinting. Trigger keywords ES: codigo muerto, codigo sin usar, funciones que nadie llama, exports sin usar, codigo inalcanzable, fuga de memoria, leak de memoria, setInterval sin limpiar, recursos sin liberar, codigo repetido, duplicacion de codigo, cuanto codigo repetido hay, limpia el codigo, analisis de calidad, auditar codebase. Trigger keywords EN: dead code, unused exports, unreachable code, memory leak, goroutine leak, duplicate code, copy-paste detection, find unused, code quality analysis, clean up codebase, find dead functions."
---

# MAIS+ Code Analysis v1.1

> 3 static analysis tools with real runtimes. No pseudocode — everything runs.
> Reports written to `.claude/Framework/reports/code-analysis/`.

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | `--tool`, `--target` (file or dir), `--agent`, `--threshold`, `--output` |
| **Outputs** | JSON report + text summary; recommendation: HEALTHY / REVIEW_SUGGESTED / CLEANUP_REQUIRED / REFACTOR_REQUIRED / FIX_SOON / FIX_IMMEDIATELY |
| **Languages** | JS / TS / Python / Java / Go (`.js .jsx .mjs .cjs .ts .tsx .mts .cts .py .java .go`) |
| **Error Codes** | `CA-NO-FILES`: no supported files at target / `CA-REPORT-DIR`: cannot create reports dir |

---

## Quick Start

```bash
# Dead code: unused exports + unreachable blocks
node .claude/skills/mais-code-analysis/scripts/invoke.js \
  --tool findDeadCode --target src/ --agent manual

# Memory leaks: language-specific resource leak patterns
node .claude/skills/mais-code-analysis/scripts/invoke.js \
  --tool detectMemoryLeaks --target src/ --agent manual

# Duplicate code: exact + normalised block fingerprinting
node .claude/skills/mais-code-analysis/scripts/invoke.js \
  --tool findDuplicateCode --target src/ --threshold 8 --agent manual

# JSON output (pipe-friendly)
node .claude/skills/mais-code-analysis/scripts/invoke.js \
  --tool detectMemoryLeaks --target src/ --output json --no-report
```

---

## Tools

### findDeadCode
Detects two categories:
- **Unused exports** — exported symbols whose name token appears only once across
  the entire codebase (i.e. only in the definition itself). Entry files
  (`index`, `main`, `app`, `server`) are excluded automatically.
- **Unreachable blocks** — statements after `return`/`throw`/`panic`/`raise`
  inside a function body that will never execute.

Recommendation thresholds: `>20 total` → CLEANUP_REQUIRED / `>5` → REVIEW_SUGGESTED.

### detectMemoryLeaks
Pattern-based scan per language. Each pattern has a **counterpart**: if the
mitigating call (e.g. `clearInterval`, `defer f.Close()`) is found anywhere in
the same file, the finding is suppressed to avoid false positives.

| Language | Patterns detected |
|----------|-------------------|
| JS/TS | setInterval without clear, setTimeout in loop, global array accumulation, subscribe without unsubscribe |
| Python | open() without `with`, self-referential circular ref, unbounded cache dict |
| Java | static collection growth, stream without try-with-resources, raw Thread creation |
| Go | goroutine without context cancel, defer in loop, os.Open without defer Close |

Recommendation: `CRITICAL > 0` → FIX_IMMEDIATELY / `HIGH > 0` → FIX_SOON / `MEDIUM > 0` → REVIEW_SUGGESTED.

### findDuplicateCode
Sliding-window block fingerprinting after comment/import stripping and line
normalisation (whitespace, quotes, numbers, var/let/const). Only flags blocks
that appear in at least 2 distinct files (CROSS_FILE) or twice in the same file
with sufficient gap (SAME_FILE). The `minSimilarity` option is intentionally not
implemented — normalisation handles near-duplicate detection without fuzzy
matching overhead.

Recommendation: `>10%` duplication → REFACTOR_REQUIRED / `>5%` → REVIEW_SUGGESTED.

---

## Script Structure

```
scripts/
  invoke.js              CLI entry point (--tool, --target, --agent, --threshold, --output)
  dead-code.js           findDeadCode module
  memory-leaks.js        detectMemoryLeaks module
  duplicate-code.js      findDuplicateCode module
  shared/
    file-utils.js        collectFiles, readFile, detectLanguage, getLineNumber, toRelPath
    reporters.js         writeReport -> .claude/Framework/reports/code-analysis/
```

---

## Coverage Gaps

- **Dead code**: token-frequency heuristic has false positives on single-char names
  and false negatives on re-exports via barrel files. Dynamic `require()` calls
  are not traced.
- **Memory leaks**: file-level counterpart check may suppress legitimate findings
  in large files where mitigating code is in an unrelated scope.
- **Duplication**: only exact/normalised matching — semantic duplication
  (same logic, different variable names) is not detected.
- **Languages not supported**: Ruby, Rust, C/C++, Swift — `CA-NO-FILES` returned.

---

*mais-code-analysis v1.1 | MAIS+ Framework | JS/TS/Python/Java/Go*
