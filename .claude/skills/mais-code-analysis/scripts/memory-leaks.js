'use strict';

const { readFile, detectLanguage, getLineNumber, collectFiles, toRelPath } = require('./shared/file-utils.js');

// Each pattern: detect (regex), counterpart (safety signal in same file), contextCheck (optional)
// counterpart presence in file means the risk is likely mitigated -> skip finding
const PATTERNS = {
  javascript: [
    {
      name: 'SET_INTERVAL_NO_CLEAR',
      severity: 'HIGH',
      description: 'setInterval without clearInterval in file',
      suggestion: 'Store interval ID and call clearInterval on cleanup/unmount',
      detect: /\bsetInterval\s*\(/g,
      counterpart: /\bclearInterval\b/
    },
    {
      name: 'SET_TIMEOUT_IN_LOOP',
      severity: 'MEDIUM',
      description: 'setTimeout called inside a loop — timeouts accumulate',
      suggestion: 'Track timeout IDs in array and clearTimeout on cleanup',
      detect: /\bsetTimeout\s*\(/g,
      contextCheck: (content, index) => {
        const before = content.slice(Math.max(0, index - 300), index);
        return /\b(?:for|while|forEach|map|reduce)\b/.test(before);
      }
    },
    {
      name: 'GLOBAL_ARRAY_ACCUMULATION',
      severity: 'HIGH',
      description: 'Array pushed onto window/globalThis without bound or cleanup',
      suggestion: 'Cap array size, use WeakRef, or clean up entries on unload',
      detect: /(?:window|globalThis)\s*\.\s*\w+\s*\.push\s*\(/g,
      counterpart: null
    },
    {
      name: 'OBSERVABLE_NO_UNSUBSCRIBE',
      severity: 'MEDIUM',
      description: 'Observable/EventEmitter subscribe without unsubscribe reference',
      suggestion: 'Capture subscription and call unsubscribe/off on destroy',
      detect: /\.(?:subscribe|on)\s*\(\s*(?:function|\()/g,
      counterpart: /\.(?:unsubscribe|off|removeListener|removeAllListeners)\s*\(/
    }
  ],
  python: [
    {
      name: 'FILE_OPEN_NO_CONTEXT_MANAGER',
      severity: 'HIGH',
      description: 'File opened with open() without `with` statement — may not close on exception',
      suggestion: 'Use `with open(...) as f:` to guarantee file closure',
      detect: /(?:^|[^=\w])open\s*\([^)]+\)(?!\s*as\b)/gm,
      counterpart: /\bwith\s+open\s*\(/
    },
    {
      name: 'CIRCULAR_REFERENCE',
      severity: 'MEDIUM',
      description: 'self-referential assignment may create reference cycle',
      suggestion: 'Use weakref.ref() for back-references to avoid reference cycles',
      detect: /\bself\.\w+\s*=\s*self\b/g,
      counterpart: null
    },
    {
      name: 'UNBOUNDED_CACHE',
      severity: 'MEDIUM',
      description: 'Dictionary used as cache without eviction policy',
      suggestion: 'Use functools.lru_cache(maxsize=N) or implement LRU',
      detect: /(?:_cache|cache)\s*=\s*\{\s*\}/g,
      counterpart: /lru_cache|maxsize|evict|clear\s*\(\s*\)/
    }
  ],
  java: [
    {
      name: 'STATIC_COLLECTION_GROWTH',
      severity: 'HIGH',
      description: 'Static collection may grow unbounded across requests',
      suggestion: 'Use weak references, bounded collection, or explicit periodic cleanup',
      detect: /\bstatic\s+(?:final\s+)?(?:List|Map|Set|Collection|ArrayList|HashMap|HashSet)\s*</g,
      counterpart: null
    },
    {
      name: 'STREAM_NO_TRY_RESOURCES',
      severity: 'HIGH',
      description: 'I/O stream opened outside try-with-resources',
      suggestion: 'Use try(InputStream in = new ...) { } pattern to auto-close',
      detect: /\bnew\s+(?:FileInputStream|FileOutputStream|BufferedReader|BufferedWriter|Scanner|PrintWriter)\s*\(/g,
      counterpart: /\btry\s*\(\s*(?:final\s+)?\w/
    },
    {
      name: 'THREAD_NO_EXECUTOR',
      severity: 'MEDIUM',
      description: 'Raw Thread creation — no lifecycle management',
      suggestion: 'Use ExecutorService.submit() for proper shutdown and monitoring',
      detect: /\bnew\s+Thread\s*\(/g,
      counterpart: /ExecutorService|ThreadPoolExecutor|shutdown\s*\(\s*\)/
    }
  ],
  go: [
    {
      name: 'GOROUTINE_NO_CANCEL',
      severity: 'HIGH',
      description: 'Goroutine launched without context cancellation guard',
      suggestion: 'Pass context.Context; check <-ctx.Done() inside goroutine body',
      detect: /\bgo\s+func\s*\(/g,
      counterpart: /ctx\.Done\(\)|context\.WithCancel|context\.WithTimeout|context\.WithDeadline/
    },
    {
      name: 'DEFER_IN_LOOP',
      severity: 'MEDIUM',
      description: 'defer inside loop — deferred calls stack until function returns, not loop iteration',
      suggestion: 'Extract loop body to inner function or call cleanup explicitly inside loop',
      detect: /\bfor\b[^{]*\{(?:[^{}]|\{[^{}]*\})*\bdefer\b/gs,
      counterpart: null
    },
    {
      name: 'FILE_NO_DEFER_CLOSE',
      severity: 'HIGH',
      description: 'File opened without immediate defer Close()',
      suggestion: 'Add `defer f.Close()` on the line immediately after os.Open()',
      detect: /\bos\.Open\s*\(/g,
      counterpart: /\bdefer\s+\w+\.Close\s*\(\s*\)/
    }
  ]
};

// TypeScript shares JS patterns; map before lookup
function resolvePatternKey(lang) {
  return lang === 'typescript' ? 'javascript' : lang;
}

function analyzeFile(filePath, content, lang) {
  const relPath = toRelPath(filePath);
  const langPatterns = PATTERNS[resolvePatternKey(lang)];
  const findings = [];

  for (const pattern of langPatterns) {
    const rx = new RegExp(pattern.detect.source, pattern.detect.flags);

    // File-level counterpart check: if mitigating pattern exists anywhere in file, skip
    if (pattern.counterpart && pattern.counterpart.test(content)) continue;

    for (const m of content.matchAll(rx)) {
      if (pattern.contextCheck && !pattern.contextCheck(content, m.index)) continue;

      findings.push({
        file: relPath,
        line: getLineNumber(content, m.index),
        pattern: pattern.name,
        severity: pattern.severity,
        description: pattern.description,
        suggestion: pattern.suggestion,
        snippet: m[0].trim().substring(0, 70)
      });
    }
  }

  return findings;
}

function detectMemoryLeaks(targetPath) {
  const files = collectFiles(targetPath);
  if (files.length === 0) {
    return { error: 'CA-NO-FILES', target: targetPath };
  }

  const findings = [];
  let filesScanned = 0;

  for (const filePath of files) {
    const content = readFile(filePath);
    if (content === null) continue;
    const lang = detectLanguage(filePath);
    if (!PATTERNS[resolvePatternKey(lang)]) continue;

    filesScanned++;
    findings.push(...analyzeFile(filePath, content, lang));
  }

  const bySeverity = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  const byPattern = {};
  for (const f of findings) {
    bySeverity[f.severity] = (bySeverity[f.severity] || 0) + 1;
    byPattern[f.pattern] = (byPattern[f.pattern] || 0) + 1;
  }

  const summary = { files_scanned: filesScanned, total: findings.length, bySeverity, byPattern };

  const recommendation =
    bySeverity.CRITICAL > 0 ? 'FIX_IMMEDIATELY' :
    bySeverity.HIGH > 0     ? 'FIX_SOON' :
    bySeverity.MEDIUM > 0   ? 'REVIEW_SUGGESTED' : 'HEALTHY';

  return {
    tool: 'detectMemoryLeaks',
    target: targetPath,
    generated_at: new Date().toISOString(),
    findings,
    summary,
    recommendation
  };
}

module.exports = { detectMemoryLeaks };
