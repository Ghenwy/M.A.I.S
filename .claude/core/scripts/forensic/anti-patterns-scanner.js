#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Forensic Audit - Phase 2: Anti-Patterns by Stack
 *
 * Stack-specific analysis: JavaScript/TypeScript, Python anti-patterns.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

/**
 * JavaScript/TypeScript Anti-Patterns
 */
const JS_ANTI_PATTERNS = [
  {
    name: 'useCallback/useMemo abuse',
    pattern: /useCallback\([^,]+,\s*\[\]\)|useMemo\([^,]+,\s*\[\]\)/g,
    severity: 'LOW',
    description: 'useCallback/useMemo with empty deps may be unnecessary',
    category: 'React'
  },
  {
    name: 'stale closure',
    pattern: /useEffect\(\(\)\s*=>\s*{[\s\S]*?},\s*\[\]\)/g,
    severity: 'MEDIUM',
    description: 'useEffect with empty deps and closure dependencies',
    category: 'React'
  },
  {
    name: 'memory leak - missing cleanup',
    pattern: /useEffect\([^)]*\)\s*(?!\n\s*return\s*\(|\n\s*\/\/)/g,
    severity: 'MEDIUM',
    description: 'useEffect without cleanup function',
    category: 'React'
  },
  {
    name: 'any type usage',
    pattern: /:\s*any\b/g,
    severity: 'MEDIUM',
    description: 'TypeScript any type reduces type safety',
    category: 'TypeScript'
  },
  {
    name: 'console.log in production',
    pattern: /console\.(log|debug|info)\(/g,
    severity: 'LOW',
    description: 'Console statements should be removed in production',
    category: 'Code Quality'
  }
];

/**
 * Python Anti-Patterns
 */
const PYTHON_ANTI_PATTERNS = [
  {
    name: 'mutable default argument',
    pattern: /def\s+\w+\([^)]*=\s*\[[^\]]*\][^)]*\)/g,
    severity: 'HIGH',
    description: 'Mutable default argument can cause unexpected behavior',
    category: 'Python'
  },
  {
    name: 'bare except',
    pattern: /except\s*:/g,
    severity: 'MEDIUM',
    description: 'Bare except catches all exceptions including SystemExit',
    category: 'Python'
  },
  {
    name: 'circular import risk',
    pattern: /^from\s+\.+\s+import|from\s+\w+\s+import\s+\*/gm,
    severity: 'LOW',
    description: 'Potential circular import or wildcard import',
    category: 'Python'
  }
];

/**
 * Scan file for anti-patterns
 */
function scanFileForAntiPatterns(filePath, patterns) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const findings = [];

    for (const pattern of patterns) {
      const matches = content.matchAll(pattern.pattern);
      for (const match of matches) {
        const lineNum = content.substring(0, match.index).split('\n').length;
        findings.push({
          severity: pattern.severity,
          pattern: pattern.name,
          category: pattern.category,
          line: lineNum,
          description: pattern.description
        });
      }
    }

    return findings;
  } catch (e) {
    return [];
  }
}

/**
 * Get all source files by type
 */
function getSourceFilesByType() {
  const files = {
    javascript: [],
    typescript: [],
    python: [],
    react: []
  };

  const extensions = {
    javascript: ['.js'],
    typescript: ['.ts', '.tsx'],
    python: ['.py'],
    react: ['.jsx', '.tsx']
  };

  const searchDirs = ['.claude', 'webos', 'src'];

  for (const dir of searchDirs) {
    const dirPath = path.resolve(PROJECT_ROOT, dir);
    if (!fs.existsSync(dirPath)) continue;

    const stack = [dirPath];
    while (stack.length > 0) {
      const current = stack.pop();
      const entries = fs.readdirSync(current, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'build') continue;

        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name);
          for (const [type, exts] of Object.entries(extensions)) {
            if (exts.includes(ext)) {
              files[type].push(full);
            }
          }
        }
      }
    }
  }

  return files;
}

/**
 * Main anti-patterns scan function
 */
function runAntiPatternsScan() {



  const scan = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    project_root: PROJECT_ROOT,
    summary: {
      files_scanned: 0,
      total_findings: 0,
      by_severity: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
      by_category: {},
      by_language: { javascript: 0, typescript: 0, python: 0, react: 0 }
    },
    findings: []
  };


  const filesByType = getSourceFilesByType();
  scan.summary.files_scanned = Object.values(filesByType).flat().length;


  let processedCount = 0;

  // Scan JavaScript files
  for (const file of filesByType.javascript) {
    const findings = scanFileForAntiPatterns(file, JS_ANTI_PATTERNS);
    for (const finding of findings) {
      finding.file = path.relative(PROJECT_ROOT, file);
      finding.language = 'javascript';
      scan.findings.push(finding);
      scan.summary.total_findings++;
      scan.summary.by_severity[finding.severity]++;
      scan.summary.by_category[finding.category] = (scan.summary.by_category[finding.category] || 0) + 1;
    }
    scan.summary.by_language.javascript += findings.length;
    processedCount++;
    if (processedCount % 100 === 0) {

    }
  }

  // Scan TypeScript files
  for (const file of filesByType.typescript) {
    const findings = scanFileForAntiPatterns(file, JS_ANTI_PATTERNS);
    for (const finding of findings) {
      finding.file = path.relative(PROJECT_ROOT, file);
      finding.language = 'typescript';
      scan.findings.push(finding);
      scan.summary.total_findings++;
      scan.summary.by_severity[finding.severity]++;
      scan.summary.by_category[finding.category] = (scan.summary.by_category[finding.category] || 0) + 1;
    }
    scan.summary.by_language.typescript += findings.length;
    processedCount++;
    if (processedCount % 100 === 0) {

    }
  }

  // Scan Python files
  for (const file of filesByType.python) {
    const findings = scanFileForAntiPatterns(file, PYTHON_ANTI_PATTERNS);
    for (const finding of findings) {
      finding.file = path.relative(PROJECT_ROOT, file);
      finding.language = 'python';
      scan.findings.push(finding);
      scan.summary.total_findings++;
      scan.summary.by_severity[finding.severity]++;
      scan.summary.by_category[finding.category] = (scan.summary.by_category[finding.category] || 0) + 1;
    }
    scan.summary.by_language.python += findings.length;
    processedCount++;
    if (processedCount % 100 === 0) {

    }
  }



  return scan;
}

// Run scan
try {
  const scan = runAntiPatternsScan();




















  for (const [category, count] of Object.entries(scan.summary.by_category)) {

  }

  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-20260309-142110';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_02_anti_patterns.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(scan, null, 2));

  // Write Markdown report
  let markdown = '# MAIS+ Anti-Patterns Analysis\n\n';
  markdown += `**Generated**: ${scan.timestamp}\n`;
  markdown += `**Framework Version**: ${scan.framework_version}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Files Scanned**: ${scan.summary.files_scanned}\n`;
  markdown += `- **Total Findings**: ${scan.summary.total_findings}\n`;
  markdown += `- **CRITICAL**: ${scan.summary.by_severity.CRITICAL}\n`;
  markdown += `- **HIGH**: ${scan.summary.by_severity.HIGH}\n`;
  markdown += `- **MEDIUM**: ${scan.summary.by_severity.MEDIUM}\n`;
  markdown += `- **LOW**: ${scan.summary.by_severity.LOW}\n\n`;

  if (scan.summary.by_severity.CRITICAL > 0 || scan.summary.by_severity.HIGH > 0) {
    markdown += '## Critical & High Findings\n\n';
    markdown += '| File | Line | Pattern | Category | Description |\n';
    markdown += '|------|------|---------|----------|-------------|\n';
    for (const finding of scan.findings.filter(f => f.severity === 'CRITICAL' || f.severity === 'HIGH')) {
      markdown += `| ${finding.file} | ${finding.line} | ${finding.pattern} | ${finding.category} | ${finding.description} |\n`;
    }
    markdown += '\n';
  }

  if (scan.summary.by_severity.MEDIUM > 0) {
    markdown += '## Medium Findings\n\n';
    markdown += '| File | Line | Pattern | Description |\n';
    markdown += '|------|------|---------|-------------|\n';
    for (const finding of scan.findings.filter(f => f.severity === 'MEDIUM').slice(0, 20)) {
      markdown += `| ${finding.file} | ${finding.line} | ${finding.pattern} | ${finding.description} |\n`;
    }
    if (scan.findings.filter(f => f.severity === 'MEDIUM').length > 20) {
      markdown += `\n*... and ${scan.findings.filter(f => f.severity === 'MEDIUM').length - 20} more*\n`;
    }
    markdown += '\n';
  }

  markdown += '## By Category\n\n';
  for (const [category, count] of Object.entries(scan.summary.by_category)) {
    markdown += `- **${category}**: ${count} findings\n`;
  }

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_02_anti_patterns.md');
  fs.writeFileSync(mdPath, markdown);




  if (scan.summary.by_severity.CRITICAL > 0) {
    process.exit(1);
  }
  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
