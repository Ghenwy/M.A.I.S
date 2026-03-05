---
name: mais-code-analysis
description: "Code analysis tooling: dead code finder, memory leak detector, duplication finder. Use for code quality automation."
---

# MAIS+ Code Analysis Tools v1.0

> 3 code analysis tools in one skill. IA-first, compact, executable.

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | project_root, tool_name (findDeadCode / detectMemoryLeaks / findDuplicateCode), options (extensions, threshold, similarity) |
| **Outputs** | JSON report con findings, summary, recommendation (HEALTHY / REVIEW_SUGGESTED / CLEANUP_REQUIRED / FIX_IMMEDIATELY) |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | CA-NO-FILES: no source files found / CA-PARSE-FAIL: file parsing error / CA-UNSUPPORTED-LANG: language not supported |

## Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | project_root, tool_name, options |
| **Outputs** | JSON reports |
| **Errors** | `CA-NO-FILES` | `CA-PARSE-FAIL` | `CA-UNSUPPORTED-LANG` |

---

## TOOLS

### 1. Dead Code Finder (MR2)
```javascript
function findDeadCode(projectRoot, opts = {}) {
  const extensions = opts.extensions || ['.ts', '.js', '.py', '.java', '.go'];
  const results = { unused: [], unreachable: [], zombieDeps: [], summary: { total: 0, byType: {} } };

  const files = glob.sync(`**/*{${extensions.join(',')}}`, { cwd: projectRoot, ignore: ['node_modules', '.git', 'dist', 'build'] });
  const exports = new Map();
  const imports = new Set();
  const usages = new Set();

  for (const file of files) {
    const content = readFile(path.join(projectRoot, file));
    const lang = detectLanguage(file);

    // Extract exports
    const exportPatterns = getExportPatterns(lang);
    for (const p of exportPatterns) {
      const matches = [...content.matchAll(p)];
      for (const m of matches) {
        const name = m[1] || m[0];
        exports.set(name, { file, line: getLineNumber(content, m.index), type: 'export' });
      }
    }

    // Extract imports/usages
    const importPatterns = getImportPatterns(lang);
    for (const p of importPatterns) {
      const matches = [...content.matchAll(p)];
      for (const m of matches) imports.add(m[1] || m[0]);
    }
  }

  // Find unused exports
  for (const [name, info] of exports) {
    if (!imports.has(name) && !isEntryPoint(info.file, name)) {
      results.unused.push({ name, ...info });
    }
  }

  // Find unreachable code (return after return, throw after return)
  for (const file of files) {
    const content = readFile(path.join(projectRoot, file));
    const unreachable = detectUnreachable(content);
    if (unreachable.length) results.unreachable.push(...unreachable.map(u => ({ file, ...u })));
  }

  results.summary.total = results.unused.length + results.unreachable.length + results.zombieDeps.length;
  results.summary.byType = { unused: results.unused.length, unreachable: results.unreachable.length, zombieDeps: results.zombieDeps.length };
  results.recommendation = results.summary.total > 20 ? 'CLEANUP_REQUIRED' : results.summary.total > 5 ? 'REVIEW_SUGGESTED' : 'HEALTHY';
  return results;
}

function getExportPatterns(lang) {
  const patterns = {
    typescript: [/export\s+(?:function|class|const|let|var)\s+(\w+)/g, /export\s*{\s*(\w+)/g],
    python: [/^def\s+(\w+)\s*\(/gm, /^class\s+(\w+)/gm],
    java: [/public\s+(?:class|interface|enum)\s+(\w+)/g],
    go: [/func\s+(\w+)\s*\(/g]
  };
  return patterns[lang] || patterns.typescript;
}

function getImportPatterns(lang) {
  const patterns = {
    typescript: [/import\s+.*?(\w+)/g, /from\s+['"].*?['"]/g],
    python: [/from\s+\S+\s+import\s+(\w+)/g, /import\s+(\w+)/g],
    java: [/import\s+[\w.]+\.(\w+);/g],
    go: [/import\s+['"].*?\/(\w+)['"]/g]
  };
  return patterns[lang] || patterns.typescript;
}

function isEntryPoint(file, name) {
  const entryPoints = ['main', 'index', 'app', 'server', '__init__', 'setup'];
  return entryPoints.some(e => file.includes(e) || name === e);
}

function detectUnreachable(content) {
  const results = [];
  const lines = content.split('\n');
  let inFunction = false, hasReturned = false, braceDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(function|def|func|public|private)/.test(line)) { inFunction = true; hasReturned = false; }
    if (inFunction) {
      braceDepth += (line.match(/{/g) || []).length - (line.match(/}/g) || []).length;
      if (/^\s*(return|throw|panic)/.test(line)) hasReturned = true;
      else if (hasReturned && /\S/.test(line) && !/^\s*(}|\/\/|\/\*)/.test(line) && braceDepth > 0) {
        results.push({ line: i + 1, type: 'UNREACHABLE', snippet: line.trim().substring(0, 50) });
      }
      if (braceDepth <= 0) inFunction = false;
    }
  }
  return results;
}
```

### 2. Memory Leak Detector (MR5)
```javascript
function detectMemoryLeaks(projectRoot, opts = {}) {
  const results = { findings: [], summary: { total: 0, bySeverity: {}, byPattern: {} } };
  const patterns = getLeakPatterns();

  const files = glob.sync('**/*.{ts,js,py,java,go}', { cwd: projectRoot, ignore: ['node_modules', '.git', 'dist'] });

  for (const file of files) {
    const content = readFile(path.join(projectRoot, file));
    const lang = detectLanguage(file);
    const langPatterns = patterns[lang] || patterns.javascript;

    for (const p of langPatterns) {
      const matches = [...content.matchAll(p.regex)];
      for (const m of matches) {
        const finding = { file, line: getLineNumber(content, m.index), pattern: p.name, severity: p.severity, description: p.description, suggestion: p.suggestion };
        results.findings.push(finding);
        results.summary.bySeverity[p.severity] = (results.summary.bySeverity[p.severity] || 0) + 1;
        results.summary.byPattern[p.name] = (results.summary.byPattern[p.name] || 0) + 1;
      }
    }
  }

  results.summary.total = results.findings.length;
  results.recommendation = results.summary.bySeverity.CRITICAL > 0 ? 'FIX_IMMEDIATELY' : results.summary.bySeverity.HIGH > 0 ? 'FIX_SOON' : 'MONITOR';
  return results;
}

function getLeakPatterns() {
  return {
    javascript: [
      { name: 'EVENT_LISTENER_NO_REMOVE', regex: /addEventListener\s*\([^)]+\)\s*;?(?![\s\S]*?removeEventListener)/g, severity: 'HIGH', description: 'Event listener without removal', suggestion: 'Store reference and remove on unmount' },
      { name: 'SET_INTERVAL_NO_CLEAR', regex: /setInterval\s*\([^)]+\)/g, severity: 'HIGH', description: 'setInterval without clearInterval', suggestion: 'Store interval ID and clear on cleanup' },
      { name: 'SET_TIMEOUT_NO_CLEAR', regex: /setTimeout\s*\([^)]+\)/g, severity: 'MEDIUM', description: 'setTimeout without clearTimeout', suggestion: 'Store timeout ID and clear if component unmounts' },
      { name: 'CLOSURE_REFERENCE', regex: /(?:var|let|const)\s+\w+\s*=\s*this\s*;/g, severity: 'MEDIUM', description: 'Closure holding reference', suggestion: 'Use arrow function or bind' },
      { name: 'GLOBAL_ACCUMULATION', regex: /(?:window|global)\.\w+\s*=\s*\[[^\]]*\]/g, severity: 'HIGH', description: 'Global array accumulation', suggestion: 'Clear or limit array size' },
      { name: 'MAP_NO_CLEAR', regex: /new\s+Map\s*\(\s*\)/g, severity: 'LOW', description: 'Map without clear/delete', suggestion: 'Implement cleanup logic' }
    ],
    python: [
      { name: 'OPEN_NO_CLOSE', regex: /open\s*\([^)]+\)(?![\s\S]*?\.close\(\))/g, severity: 'HIGH', description: 'File open without close', suggestion: 'Use context manager (with statement)' },
      { name: 'DB_CONNECTION_NO_CLOSE', regex: /(?:connect|Connection)\s*\([^)]*\)(?![\s\S]*?\.close\(\))/g, severity: 'HIGH', description: 'DB connection without close', suggestion: 'Use context manager or explicit close' },
      { name: 'CIRCULAR_REF', regex: /self\.\w+\s*=\s*self/g, severity: 'MEDIUM', description: 'Potential circular reference', suggestion: 'Use weakref for back-references' },
      { name: 'CACHE_UNBOUNDED', regex: /(?:cache|_cache)\s*=\s*\{\s*\}/g, severity: 'MEDIUM', description: 'Unbounded cache', suggestion: 'Implement LRU or max size' }
    ],
    java: [
      { name: 'STATIC_COLLECTION', regex: /static\s+(?:List|Map|Set|Collection)</g, severity: 'HIGH', description: 'Static collection growing unbounded', suggestion: 'Use weak references or bounded collection' },
      { name: 'UNCLOSED_STREAM', regex: /new\s+(?:FileInputStream|BufferedReader|Scanner)/g, severity: 'HIGH', description: 'Stream without try-with-resources', suggestion: 'Use try-with-resources' },
      { name: 'THREAD_NO_SHUTDOWN', regex: /new\s+Thread\s*\(/g, severity: 'MEDIUM', description: 'Thread without shutdown', suggestion: 'Use ExecutorService with proper shutdown' },
      { name: 'LISTENER_NO_REMOVE', regex: /add\w+Listener\s*\(/g, severity: 'MEDIUM', description: 'Listener without removal', suggestion: 'Store reference and remove on dispose' }
    ],
    go: [
      { name: 'GOROUTINE_LEAK', regex: /go\s+func\s*\(/g, severity: 'HIGH', description: 'Goroutine without done channel', suggestion: 'Use context.WithCancel or done channel' },
      { name: 'DEFER_IN_LOOP', regex: /for\s*[^{]*\{[^}]*defer\s/g, severity: 'MEDIUM', description: 'Defer in loop', suggestion: 'Move defer outside loop or use immediate execution' },
      { name: 'CHANNEL_NO_CLOSE', regex: /make\s*\(\s*chan\s+/g, severity: 'MEDIUM', description: 'Channel without close', suggestion: 'Close channel when producer done' },
      { name: 'FILE_NO_CLOSE', regex: /os\.Open\s*\([^)]+\)(?![\s\S]*?\.Close\(\))/g, severity: 'HIGH', description: 'File without close', suggestion: 'Use defer f.Close() immediately after open' }
    ]
  };
}
```

### 3. Duplication Finder (Gem 2)
```javascript
function findDuplicateCode(projectRoot, opts = {}) {
  const threshold = opts.threshold || 6; // Minimum lines to consider
  const minSimilarity = opts.similarity || 0.8;
  const results = { duplicates: [], summary: { totalBlocks: 0, duplicateLines: 0, duplicationPercent: 0 } };

  const files = glob.sync('**/*.{ts,js,py,java,go}', { cwd: projectRoot, ignore: ['node_modules', '.git', 'dist', 'test', 'spec'] });
  const blocks = [];

  // Extract code blocks
  for (const file of files) {
    const content = readFile(path.join(projectRoot, file));
    const lines = content.split('\n');
    const codeLines = lines.map((l, i) => ({ line: l.trim(), num: i + 1, file })).filter(l => l.line && !l.line.startsWith('//') && !l.line.startsWith('#') && !l.line.startsWith('import'));

    for (let i = 0; i <= codeLines.length - threshold; i++) {
      const block = codeLines.slice(i, i + threshold);
      const fingerprint = block.map(l => normalizeLine(l.line)).join('|');
      blocks.push({ file, startLine: block[0].num, endLine: block[block.length - 1].num, fingerprint, lines: block.map(l => l.line) });
    }
  }

  results.summary.totalBlocks = blocks.length;

  // Find duplicates by fingerprint
  const byFingerprint = new Map();
  for (const b of blocks) {
    if (!byFingerprint.has(b.fingerprint)) byFingerprint.set(b.fingerprint, []);
    byFingerprint.get(b.fingerprint).push(b);
  }

  for (const [fp, matches] of byFingerprint) {
    if (matches.length > 1) {
      // Group by file to avoid self-duplicates
      const byFile = new Map();
      for (const m of matches) {
        if (!byFile.has(m.file)) byFile.set(m.file, []);
        byFile.get(m.file).push(m);
      }
      if (byFile.size > 1) {
        results.duplicates.push({ lines: matches[0].lines, locations: matches.map(m => ({ file: m.file, startLine: m.startLine, endLine: m.endLine })), similarity: 1.0, type: 'EXACT' });
        results.summary.duplicateLines += matches[0].lines.length * (matches.length - 1);
      }
    }
  }

  // Calculate duplication percentage
  const totalLines = files.reduce((sum, f) => sum + readFile(path.join(projectRoot, f)).split('\n').length, 0);
  results.summary.duplicationPercent = totalLines > 0 ? Math.round((results.summary.duplicateLines / totalLines) * 10000) / 100 : 0;
  results.recommendation = results.summary.duplicationPercent > 10 ? 'REFACTOR_REQUIRED' : results.summary.duplicationPercent > 5 ? 'REVIEW_SUGGESTED' : 'HEALTHY';
  return results;
}

function normalizeLine(line) {
  return line.replace(/\s+/g, ' ').replace(/['"]/g, '"').replace(/\d+/g, 'N').trim().toLowerCase();
}
```

---

## Usage
```bash
/skill:mais-code-analysis --tool=findDeadCode --root=/project
/skill:mais-code-analysis --tool=detectMemoryLeaks --root=/project
/skill:mais-code-analysis --tool=findDuplicateCode --root=/project --threshold=8
```

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*mais-code-analysis v1.0 | MAIS+ Framework | 3 Code Analysis Tools*
