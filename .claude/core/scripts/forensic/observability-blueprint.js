#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_master
 * MAIS+ Forensic Audit - Phase 8: Observability Foundation
 *
 * Logging patterns, event bus, metrics, health endpoints, OTEL blueprint.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');
const { getFrameworkVersion } = require('../shared/framework-version');

const PROJECT_ROOT = getProjectRoot();

function runObservabilityAudit() {



  const audit = {
    timestamp: new Date().toISOString(),
    framework_version: getFrameworkVersion(PROJECT_ROOT),
    summary: {
      console_logs: 0,
      structured_logging: 0,
      event_bus_usage: 0,
      metrics_collection: 0,
      health_endpoints: 0
    },
    recommendations: []
  };

  // Analyze logging patterns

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

  // Scan for logging patterns
  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf8');

      // Console logs
      const consoleMatches = content.match(/console\.(log|error|warn|info|debug)\(/g);
      if (consoleMatches) {
        audit.summary.console_logs += consoleMatches.length;
      }

      // Structured logging (JSON format)
      if (content.includes('JSON.stringify') && /console\.(log|error|warn)/.test(content)) {
        audit.summary.structured_logging++;
      }

      // Event bus usage
      if (content.includes('emit(') || content.includes('on(') || content.includes('EventBus')) {
        audit.summary.event_bus_usage++;
      }

      // Metrics collection
      if (content.includes('metric') || content.includes('counter') || content.includes('gauge') || content.includes('histogram')) {
        audit.summary.metrics_collection++;
      }

      // Health endpoints
      if (content.includes('/health') || content.includes('/ready') || content.includes('/live')) {
        audit.summary.health_endpoints++;
      }
    } catch (e) {
      // Skip files that can't be read
    }
  }

  // Generate recommendations
  if (audit.summary.console_logs > 1000) {
    audit.recommendations.push({
      severity: 'MEDIUM',
      finding: 'Excessive console.log usage detected',
      recommendation: 'Implement structured logging with log levels'
    });
  }

  if (audit.summary.structured_logging === 0) {
    audit.recommendations.push({
      severity: 'LOW',
      finding: 'No structured logging detected',
      recommendation: 'Implement JSON-based structured logging'
    });
  }

  if (audit.summary.metrics_collection === 0) {
    audit.recommendations.push({
      severity: 'MEDIUM',
      finding: 'No metrics collection detected',
      recommendation: 'Implement OpenTelemetry metrics collection'
    });
  }

  if (audit.summary.health_endpoints === 0) {
    audit.recommendations.push({
      severity: 'HIGH',
      finding: 'No health endpoints detected',
      recommendation: 'Implement /health, /ready, and /live endpoints'
    });
  }

  return audit;
}

// Run audit
try {
  const audit = runObservabilityAudit();












  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-20260309-142110';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_08_observability_blueprint.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(audit, null, 2));

  // Write Markdown
  let markdown = '# MAIS+ Observability Blueprint\n\n';
  markdown += `**Generated**: ${audit.timestamp}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Console Logs**: ${audit.summary.console_logs}\n`;
  markdown += `- **Structured Logging**: ${audit.summary.structured_logging}\n`;
  markdown += `- **Event Bus Usage**: ${audit.summary.event_bus_usage}\n`;
  markdown += `- **Metrics Collection**: ${audit.summary.metrics_collection}\n`;
  markdown += `- **Health Endpoints**: ${audit.summary.health_endpoints}\n\n`;

  if (audit.recommendations.length > 0) {
    markdown += '## Recommendations\n\n';
    markdown += '| Severity | Finding | Recommendation |\n';
    markdown += '|----------|---------|----------------|\n';
    for (const rec of audit.recommendations) {
      markdown += `| ${rec.severity} | ${rec.finding} | ${rec.recommendation} |\n`;
    }
  }

  markdown += '\n## OpenTelemetry Implementation Blueprint\n\n';
  markdown += '```javascript\n';
  markdown += '// Recommended OTEL setup\n';
  markdown += 'import { trace, context } from \'@opentelemetry/api\';\n';
  markdown += 'import { NodeTracerProvider } from \'@opentelemetry/sdk-trace-node\';\n\n';
  markdown += '// Initialize tracing\n';
  markdown += 'const provider = new NodeTracerProvider();\n';
  markdown += 'provider.register();\n\n';
  markdown += '// Add metrics\n';
  markdown += 'import { MeterProvider } from \'@opentelemetry/sdk-metrics-base\';\n';
  markdown += 'const meter = new MeterProvider().getMeter(\'mais-framework\');\n';
  markdown += '```\n';

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_08_observability_blueprint.md');
  fs.writeFileSync(mdPath, markdown);




  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
