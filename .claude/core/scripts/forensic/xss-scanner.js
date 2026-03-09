#!/usr/bin/env node
'use strict';
/**
 * @owner mais_security_master
 * MAIS+ Forensic Audit - Phases 3/4: XSS Security Scanner
 *
 * Scans WebOS and web applications for XSS patterns and vulnerabilities.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

/**
 * XSS Patterns to detect
 */
const XSS_PATTERNS = [
  {
    name: 'innerHTML assignment',
    pattern: /\.innerHTML\s*=\s*[^+]/g,
    severity: 'HIGH',
    description: 'Direct innerHTML assignment without sanitization',
    remediation: 'Use textContent or DOMPurify.sanitize()'
  },
  {
    name: 'dangerouslySetInnerHTML',
    pattern: /dangerouslySetInnerHTML/g,
    severity: 'HIGH',
    description: 'React dangerouslySetInnerHTML without explicit sanitizer',
    remediation: 'Import and use DOMPurify, add comment: // Sanitized with DOMPurify'
  },
  {
    name: 'eval() with user input',
    pattern: /\beval\s*\([^)]*\+/g,
    severity: 'CRITICAL',
    description: 'eval() with potential string concatenation (user input)',
    remediation: 'Never use eval with user-controlled data'
  },
  {
    name: 'document.write with variables',
    pattern: /document\.write\s*\([^)]*\+/g,
    severity: 'HIGH',
    description: 'document.write with string concatenation',
    remediation: 'Use DOM manipulation with textContent or sanitized HTML'
  },
  {
    name: 'insertAdjacentHTML',
    pattern: /\.insertAdjacentHTML\s*\(/g,
    severity: 'MEDIUM',
    description: 'insertAdjacentHTML without visible sanitization',
    remediation: 'Ensure HTML is sanitized or use text-only methods'
  },
  {
    name: 'DOMPurify not imported',
    pattern: /innerHTML/g,
    severity: 'MEDIUM',
    description: 'innerHTML usage found - verify DOMPurify is imported',
    remediation: 'If innerHTML is required, import DOMPurify and sanitize'
  }
];

/**
 * Search for XSS patterns in a file
 */
function searchXSSPatterns(content, filePath) {
  const findings = [];

  for (const pattern of XSS_PATTERNS) {
    const matches = content.matchAll(pattern.pattern);
    for (const match of matches) {
      const lineNum = content.substring(0, match.index).split('\n').length;
      findings.push({
        severity: pattern.severity,
        pattern: pattern.name,
        line: lineNum,
        description: pattern.description,
        remediation: pattern.remediation,
        context: extractContext(content, match.index, 2)
      });
    }
  }

  return findings;
}

/**
 * Extract surrounding context for a finding
 */
function extractContext(content, index, contextLines = 2) {
  const lines = content.split('\n');
  const lineNum = content.substring(0, index).split('\n').length;
  const start = Math.max(0, lineNum - contextLines - 1);
  const end = Math.min(lines.length, lineNum + contextLines);

  return {
    line: lineNum,
    snippet: lines.slice(start, end).join('\n')
  };
}

/**
 * Scan a single file
 */
function scanFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const findings = searchXSSPatterns(content, filePath);

    return {
      file: path.relative(PROJECT_ROOT, filePath),
      findings_count: findings.length,
      findings: findings
    };
  } catch (e) {
    return {
      file: path.relative(PROJECT_ROOT, filePath),
      error: e.message,
      findings_count: 0,
      findings: []
    };
  }
}

/**
 * Get all web-related files
 */
function getWebFiles() {
  const webDirs = [
    'webos',
    'src',
    'public',
    '.claude/web'
  ];

  const extensions = ['.js', '.jsx', '.ts', '.tsx', '.svelte', '.vue'];
  const files = [];

  for (const dir of webDirs) {
    const dirPath = path.resolve(PROJECT_ROOT, dir);
    if (!fs.existsSync(dirPath)) continue;

    const stack = [dirPath];
    while (stack.length > 0) {
      const current = stack.pop();
      const entries = fs.readdirSync(current, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        const full = path.join(current, entry.name);

        if (entry.isDirectory()) {
          // Skip node_modules and similar
          if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'build') {
            continue;
          }
          stack.push(full);
        } else if (entry.isFile()) {
          if (extensions.includes(path.extname(entry.name))) {
            files.push(full);
          }
        }
      }
    }
  }

  return files;
}

/**
 * Main scan function
 */
function runXSSScan() {



  const scan = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    project_root: PROJECT_ROOT,
    summary: {
      files_scanned: 0,
      total_findings: 0,
      by_severity: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 }
    },
    files: []
  };

  // Get web files

  const webFiles = getWebFiles();
  scan.summary.files_scanned = webFiles.length;


  // Scan files

  let processedCount = 0;

  for (const file of webFiles) {
    const result = scanFile(file);
    scan.files.push(result);
    scan.summary.total_findings += result.findings_count;

    for (const finding of result.findings) {
      scan.summary.by_severity[finding.severity]++;
    }

    processedCount++;
    if (processedCount % 50 === 0) {

    }
  }

  return scan;
}

// Run scan
try {
  const scan = runXSSScan();













  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-latest';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_03_xss_findings.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(scan, null, 2));

  // Write Markdown report
  let markdown = '# MAIS+ XSS Security Forensics\n\n';
  markdown += `**Generated**: ${scan.timestamp}\n`;
  markdown += `**Framework Version**: ${scan.framework_version}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Files Scanned**: ${scan.summary.files_scanned}\n`;
  markdown += `- **Total Findings**: ${scan.summary.total_findings}\n`;
  markdown += `- **CRITICAL**: ${scan.summary.by_severity.CRITICAL}\n`;
  markdown += `- **HIGH**: ${scan.summary.by_severity.HIGH}\n`;
  markdown += `- **MEDIUM**: ${scan.summary.by_severity.MEDIUM}\n`;
  markdown += `- **LOW**: ${scan.summary.by_severity.LOW}\n\n`;

  // Group findings by severity
  const findingsBySeverity = { CRITICAL: [], HIGH: [], MEDIUM: [], LOW: [] };
  for (const file of scan.files) {
    for (const finding of file.findings) {
      findingsBySeverity[finding.severity].push({
        file: file.file,
        ...finding
      });
    }
  }

  if (findingsBySeverity.CRITICAL.length > 0) {
    markdown += '## CRITICAL Findings\n\n';
    markdown += '| File | Line | Pattern | Description | Remediation |\n';
    markdown += '|------|------|----------|-------------|-------------|\n';
    for (const finding of findingsBySeverity.CRITICAL) {
      markdown += `| ${finding.file} | ${finding.line} | ${finding.pattern} | ${finding.description} | ${finding.remediation} |\n`;
    }
    markdown += '\n';
  }

  if (findingsBySeverity.HIGH.length > 0) {
    markdown += '## HIGH Findings\n\n';
    markdown += '| File | Line | Pattern | Description | Remediation |\n';
    markdown += '|------|------|----------|-------------|-------------|\n';
    for (const finding of findingsBySeverity.HIGH) {
      markdown += `| ${finding.file} | ${finding.line} | ${finding.pattern} | ${finding.description} | ${finding.remediation} |\n`;
    }
    markdown += '\n';
  }

  if (findingsBySeverity.MEDIUM.length > 0) {
    markdown += '## MEDIUM Findings\n\n';
    markdown += '| File | Line | Pattern | Remediation |\n';
    markdown += '|------|------|----------|-------------|\n';
    for (const finding of findingsBySeverity.MEDIUM) {
      markdown += `| ${finding.file} | ${finding.line} | ${finding.pattern} | ${finding.remediation} |\n`;
    }
    markdown += '\n';
  }

  // Add detailed findings for critical/high
  const criticalFindings = [...findingsBySeverity.CRITICAL, ...findingsBySeverity.HIGH];
  if (criticalFindings.length > 0) {
    markdown += '## Detailed Findings (CRITICAL + HIGH)\n\n';
    for (const finding of criticalFindings) {
      markdown += `### ${finding.file}:${finding.line}\n\n`;
      markdown += `**Pattern**: ${finding.pattern}\n`;
      markdown += `**Severity**: ${finding.severity}\n`;
      markdown += `**Description**: ${finding.description}\n`;
      markdown += `**Remediation**: ${finding.remediation}\n\n`;
      if (finding.context) {
        markdown += '**Context:**\n';
        markdown += '```' + path.extname(finding.file).slice(1) + '\n';
        markdown += finding.context.snippet + '\n';
        markdown += '```\n\n';
      }
    }
  }

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_03_xss_findings.md');
  fs.writeFileSync(mdPath, markdown);




  if (scan.summary.by_severity.CRITICAL > 0) {
    process.exit(1);
  }
  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
