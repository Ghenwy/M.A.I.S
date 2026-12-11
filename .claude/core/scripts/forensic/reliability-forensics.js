#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_master
 * MAIS+ Forensic Audit - Phase 7: Reliability Engineering
 *
 * Circuit breaker status, graceful degradation, health checks, error handling.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');
const { getFrameworkVersion } = require('../shared/framework-version');

const PROJECT_ROOT = getProjectRoot();

function runReliabilityForensics() {



  const audit = {
    timestamp: new Date().toISOString(),
    framework_version: getFrameworkVersion(PROJECT_ROOT),
    project_root: PROJECT_ROOT,
    summary: {
      health_endpoints: 0,
      circuit_breakers: 0,
      error_handling_patterns: 0,
      graceful_degradation: 0,
      retry_logic: 0
    },
    findings: []
  };

  // Search for health endpoints

  const healthPatterns = [
    /health|healthcheck|ready|live|status/gi
  ];

  // Search for circuit breakers

  const circuitPatterns = [
    /circuit[-_]?breaker|breaker|fuse|timeout/gi
  ];

  // Search for error handling

  const errorPatterns = [
    /try\s*{|catch\s*\(|throw\s+new|Error\(/gi
  ];

  // Search for retry logic

  const retryPatterns = [
    /retry|reconnect|backoff|exponential/gi
  ];

  // Search for graceful degradation

  const degradationPatterns = [
    /fallback|default|degrad|graceful/gi
  ];

  // Scan all JS/TS files
  const files = [];
  const extensions = ['.js', '.ts', '.tsx'];
  const searchDirs = ['.claude/core/scripts', 'webos/src'];

  for (const dir of searchDirs) {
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
          stack.push(full);
        } else if (entry.isFile() && extensions.includes(path.extname(entry.name))) {
          files.push(full);
        }
      }
    }
  }

  // Analyze files
  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      for (const pattern of healthPatterns) {
        if (pattern.test(content)) {
          audit.summary.health_endpoints++;
          break;
        }
      }

      for (const pattern of circuitPatterns) {
        if (pattern.test(content)) {
          audit.summary.circuit_breakers++;
          audit.findings.push({
            category: 'Circuit Breaker',
            file: relativePath,
            pattern: pattern.source
          });
          break;
        }
      }

      for (const pattern of errorPatterns) {
        const matches = content.match(pattern);
        if (matches) {
          audit.summary.error_handling_patterns += matches.length;
        }
      }

      for (const pattern of retryPatterns) {
        if (pattern.test(content)) {
          audit.summary.retry_logic++;
          audit.findings.push({
            category: 'Retry Logic',
            file: relativePath,
            pattern: pattern.source
          });
          break;
        }
      }

      for (const pattern of degradationPatterns) {
        if (pattern.test(content)) {
          audit.summary.graceful_degradation++;
          audit.findings.push({
            category: 'Graceful Degradation',
            file: relativePath,
            pattern: pattern.source
          });
          break;
        }
      }
    } catch (e) {
      // Skip files that can't be read
    }
  }

  return audit;
}

// Run audit
try {
  const audit = runReliabilityForensics();











  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-20260309-142110';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_07_reliability_matrix.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(audit, null, 2));

  // Write Markdown
  let markdown = '# MAIS+ Reliability Engineering Matrix\n\n';
  markdown += `**Generated**: ${audit.timestamp}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Health Endpoints**: ${audit.summary.health_endpoints}\n`;
  markdown += `- **Circuit Breakers**: ${audit.summary.circuit_breakers}\n`;
  markdown += `- **Error Handling Patterns**: ${audit.summary.error_handling_patterns}\n`;
  markdown += `- **Retry Logic**: ${audit.summary.retry_logic}\n`;
  markdown += `- **Graceful Degradation**: ${audit.summary.graceful_degradation}\n\n`;

  if (audit.findings.length > 0) {
    markdown += '## Reliability Patterns Found\n\n';
    markdown += '| Category | File | Pattern |\n';
    markdown += '|----------|------|---------|\n';
    for (const finding of audit.findings.slice(0, 30)) {
      markdown += `| ${finding.category} | ${finding.file} | ${finding.pattern} |\n`;
    }
  }

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_07_reliability_matrix.md');
  fs.writeFileSync(mdPath, markdown);




  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
