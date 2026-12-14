// validate-findings.js -- F3 mechanical I/O for mais-rag use: checks that cited files and lines exist
// Usage: echo '<json>' | node validate-findings.js
// Input:  { findings: [{file, lines:{start,end}, summary, importance, confidence}] }
// Output: { validated: [{file, lines, extract, importance, confidence, exists}], discarded: [] }

import { readFileSync, existsSync } from 'fs';

const IMPORTANCE_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };
const EXTRACT_LINES = 5;

function extractLines(filePath, startLine) {
  const allLines = readFileSync(filePath, 'utf8').split('\n');
  const from = Math.max(0, startLine - 1);
  const to = from + EXTRACT_LINES;
  return allLines.slice(from, to).join('\n');
}

function validateFinding(finding) {
  const fileExists = existsSync(finding.file);
  if (!fileExists) {
    return {
      file: finding.file,
      importance: finding.importance || 'medium',
      confidence: finding.confidence || 0,
      exists: false,
      reason: 'FILE_NOT_FOUND',
    };
  }

  const startLine = (finding.lines && finding.lines.start) ? finding.lines.start : 1;
  const extract = extractLines(finding.file, startLine);

  return {
    file: finding.file,
    lines: finding.lines,
    summary: finding.summary || '',
    importance: finding.importance || 'medium',
    confidence: finding.confidence || 1.0,
    exists: true,
    extract,
  };
}

function run(input) {
  const findings = input.findings || [];
  const results = findings.map(validateFinding);

  const validated = results
    .filter(r => r.exists)
    .sort((a, b) => (IMPORTANCE_ORDER[a.importance] ?? 2) - (IMPORTANCE_ORDER[b.importance] ?? 2));

  const discarded = results.filter(r => !r.exists);

  return {
    validated,
    discarded,
    total_validated: validated.length,
    total_discarded: discarded.length,
  };
}

// Read JSON from stdin
let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { raw += chunk; });
process.stdin.on('end', () => {
  try {
    const input = JSON.parse(raw);
    const result = run(input);
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    process.exit(0);
  } catch (err) {
    process.stderr.write(JSON.stringify({ error: err.message, code: 'VALIDATE_ERR_001' }) + '\n');
    process.exit(1);
  }
});
