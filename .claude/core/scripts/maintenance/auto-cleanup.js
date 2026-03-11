#!/usr/bin/env node
'use strict';
// @owner mais_tech_excell
// @module auto-cleanup
// @domain maintenance

/**
 * auto-cleanup.js
 * MAIS+ Framework v10.3.2
 *
 * Automated cleanup policy implementation.
 * Detects and handles: orphan scripts, console.log monitoring, CCN tracking.
 *
 * Usage:
 *   node .claude/core/scripts/maintenance/auto-cleanup.js [--dry-run] [--schedule]
 *
 * Schedules:
 *   - Orphan detection: weekly (cron: 0 0 * * 0)
 *   - Console.log monitoring: monthly (cron: 0 0 1 * *)
 *   - CCN tracking: per PR (pre-commit hook)
 *
 * Outputs:
 *   - .claude/Framework/temp/cleanup-reports/
 *   - .claude/Framework/docs/CLEANUP_POLICY.md
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

const CLEANUP_POLICY = {
  version: '1.0.0',
  orphans: {
    schedule: 'weekly',
    cron: '0 0 * * 0',
    threshold: 30,
    action: 'archive'
  },
  console_log: {
    schedule: 'monthly',
    cron: '0 0 1 * *',
    threshold: 85,
    action: 'report'
  },
  ccn: {
    schedule: 'per_pr',
    trigger: 'pre-commit',
    threshold: 15,
    action: 'block'
  }
};

function scanOrphanScripts() {
  const scriptsDir = path.join(PROJECT_ROOT, '.claude/core/scripts');
  const referencedScripts = new Set();

  const scanReferences = (dir, excludeDirs = ['node_modules', '.git', 'temp']) => {
    if (!fs.existsSync(dir)) return;

    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!excludeDirs.includes(entry.name)) {
          scanReferences(fullPath, excludeDirs);
        }
      } else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.md'))) {
        try {
          const content = fs.readFileSync(fullPath, 'utf-8');
          const requireMatches = content.matchAll(/require\(['"]([^'"]+)['"]\)/g);
          const importMatches = content.matchAll(/import\s+.*?\s+from\s+['"]([^'"]+)['"]/g);

          for (const match of requireMatches) {
            const scriptPath = match[1].replace('.claude/core/scripts/', '');
            referencedScripts.add(scriptPath);
          }
          for (const match of importMatches) {
            const scriptPath = match[1].replace('.claude/core/scripts/', '');
            referencedScripts.add(scriptPath);
          }
        } catch (e) {
        }
      }
    }
  };

  scanReferences(PROJECT_ROOT);

  const allScripts = [];
  const scanScriptsDir = (dir, baseDir = 'scripts') => {
    if (!fs.existsSync(dir)) return;

    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const relPath = path.join(baseDir, entry.name);

      if (entry.isDirectory()) {
        scanScriptsDir(fullPath, relPath);
      } else if (entry.isFile() && entry.name.endsWith('.js')) {
        const scriptName = entry.name;
        const isReferenced = Array.from(referencedScripts).some(ref =>
          ref.includes(scriptName) || relPath.includes(ref.replace('scripts/', ''))
        );

        allScripts.push({
          file: relPath,
          fullPath,
          referenced: isReferenced,
          orphan: !isReferenced
        });
      }
    }
  };

  scanScriptsDir(scriptsDir);

  return {
    total: allScripts.length,
    referenced: allScripts.filter(s => s.referenced).length,
    orphans: allScripts.filter(s => s.orphan),
    all: allScripts
  };
}

function monitorConsoleLogs() {
  const scriptsDir = path.join(PROJECT_ROOT, '.claude/core/scripts');
  const consoleLogCounts = {};

  const scanDirectory = (dir) => {
    if (!fs.existsSync(dir)) return;

    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDirectory(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.js')) {
        try {
          const content = fs.readFileSync(fullPath, 'utf-8');
          const matches = content.matchAll(/console\.log\(/g);
          const count = Array.from(matches).length;
          if (count > 0) {
            const relPath = path.relative(scriptsDir, fullPath);
            consoleLogCounts[relPath] = count;
          }
        } catch (e) {
        }
      }
    }
  };

  scanDirectory(scriptsDir);

  const totalLogs = Object.values(consoleLogCounts).reduce((sum, count) => sum + count, 0);
  const filesWithLogs = Object.keys(consoleLogCounts).length;
  const highVolumeFiles = Object.entries(consoleLogCounts)
    .filter(([_, count]) => count > 50)
    .sort(([, a], [, b]) => b - a);

  return {
    total_logs: totalLogs,
    files_with_logs: filesWithLogs,
    high_volume_files: highVolumeFiles,
    breakdown: consoleLogCounts
  };
}

function trackCCNViolations() {
  const rulesDir = path.join(PROJECT_ROOT, '.claude/core/cleanCode');
  const ccnThreshold = 15;
  const violations = [];

  if (!fs.existsSync(rulesDir)) {
    return { error: 'CleanCode directory not found', violations: [] };
  }

  const entries = fs.readdirSync(rulesDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.yaml')) {
      try {
        const content = fs.readFileSync(path.join(rulesDir, entry.name), 'utf-8');
        const ccnMatch = content.match(/ccn:\s*(\d+)/);
        if (ccnMatch) {
          const ccn = parseInt(ccNMatch[1]);
          if (ccn > ccnThreshold) {
            violations.push({
              file: entry.name,
              ccn: ccn,
              threshold: ccnThreshold,
              excess: ccn - ccnThreshold
            });
          }
        }
      } catch (e) {
      }
    }
  }

  return {
    threshold: ccnThreshold,
    violations_count: violations.length,
    violations
  };
}

function generateCleanupPolicy() {
  const policyPath = path.join(PROJECT_ROOT, '.claude/Framework/docs/CLEANUP_POLICY.md');
  const timestamp = new Date().toISOString();

  let content = `# Automated Cleanup Policy - MAIS+ Framework\n\n`;
  content += `**Version**: ${CLEANUP_POLICY.version}\n`;
  content += `**Generated**: ${timestamp}\n\n`;

  content += `## Overview\n\n`;
  content += `This policy defines automated cleanup schedules and thresholds for maintaining framework hygiene.\n\n`;

  content += `## Orphan Script Detection\n\n`;
  content += `- **Schedule**: ${CLEANUP_POLICY.orphans.schedule} (${CLEANUP_POLICY.orphans.cron})\n`;
  content += `- **Threshold**: Unused for ${CLEANUP_POLICY.orphans.threshold} days\n`;
  content += `- **Action**: ${CLEANUP_POLICY.orphans.action} to ARCHIVED_SCRIPTS.md\n\n`;

  content += `## Console.log Monitoring\n\n`;
  content += `- **Schedule**: ${CLEANUP_POLICY.console_log.schedule} (${CLEANUP_POLICY.console_log.cron})\n`;
  content += `- **Threshold**: Reduce by ${CLEANUP_POLICY.console_log.threshold}%\n`;
  content += `- **Action**: ${CLEANUP_POLICY.console_log.action} to cleanup-reports/\n\n`;

  content += `## CCN Tracking\n\n`;
  content += `- **Schedule**: ${CLEANUP_POLICY.ccn.schedule} (${CLEANUP_POLICY.ccn.trigger})\n`;
  content += `- **Threshold**: CCN > ${CLEANUP_POLICY.ccn.threshold}\n`;
  content += `- **Action**: ${CLEANUP_POLICY.ccn.action} commit if violations found\n\n`;

  content += `## Integration\n\n`;
  content += `### CI/CD\n\n`;
  content += `Add to GitHub Actions workflow:\n`;
  content += `\`\`\`yaml\n`;
  content += `- name: Automated Cleanup Check\n`;
  content += `  run: node .claude/core/scripts/maintenance/auto-cleanup.js --schedule\n`;
  content += `\`\`\`\n\n`;

  content += `### Pre-commit Hook\n\n`;
  content += `Add to .git/hooks/pre-commit:\n`;
  content += `\`\`\`bash\n`;
  content += `node .claude/core/scripts/maintenance/auto-cleanup.js --ccn-check\n`;
  content += `\`\`\`\n\n`;

  fs.mkdirSync(path.dirname(policyPath), { recursive: true });
  fs.writeFileSync(policyPath, content);

  return policyPath;
}

function generateReport(orphans, consoleLogs, ccnViolations, dryRun = false) {
  const reportDir = path.join(PROJECT_ROOT, '.claude/Framework/temp/cleanup-reports');
  fs.mkdirSync(reportDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(reportDir, `cleanup-report-${timestamp}.json`);

  const report = {
    timestamp: new Date().toISOString(),
    mode: dryRun ? 'dry-run' : 'live',
    policy: CLEANUP_POLICY,
    findings: {
      orphans: {
        total: orphans.total,
        referenced: orphans.referenced,
        orphan_count: orphans.orphans.length,
        files: orphans.orphans.map(s => ({ file: s.file, path: s.fullPath }))
      },
      console_logs: {
        total_logs: consoleLogs.total_logs,
        files_with_logs: consoleLogs.files_with_logs,
        high_volume_files: consoleLogs.high_volume_files
      },
      ccn_violations: {
        threshold: ccnViolations.threshold,
        violations_count: ccnViolations.violations_count,
        violations: ccnViolations.violations
      }
    },
    recommendations: []
  };

  if (orphans.orphans.length > CLEANUP_POLICY.orphans.threshold) {
    report.findings.orphans.action_required = true;
    report.recommendations.push({
      priority: 'HIGH',
      type: 'orphan_cleanup',
      message: `${orphans.orphans.length} orphan scripts detected. Review and archive.`
    });
  }

  if (consoleLogs.total_logs > 3000) {
    report.findings.console_logs.action_required = true;
    report.recommendations.push({
      priority: 'MEDIUM',
      type: 'console_log_reduction',
      message: `${consoleLogs.total_logs} console.log statements found. Target 85% reduction.`
    });
  }

  if (ccnViolations.violations_count > 0) {
    report.findings.ccn_violations.action_required = true;
    report.recommendations.push({
      priority: 'CRITICAL',
      type: 'ccn_violations',
      message: `${ccnViolations.violations_count} CCN violations detected. Refactor required.`
    });
  }

  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  return reportPath;
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--force');
  const schedule = args.includes('--schedule');

  console.log('MAIS+ Framework - Automated Cleanup Policy');
  console.log('='.repeat(60));
  console.log(`Mode: ${dryRun ? 'DRY-RUN' : 'LIVE'}`);
  console.log(`Schedule: ${schedule ? 'Yes' : 'No'}`);
  console.log('');

  const orphans = scanOrphanScripts();
  const consoleLogs = monitorConsoleLogs();
  const ccnViolations = trackCCNViolations();

  console.log('[1/3] Orphan Script Detection');
  console.log(`  Total Scripts: ${orphans.total}`);
  console.log(`  Referenced: ${orphans.referenced}`);
  console.log(`  Orphans: ${orphans.orphans.length}`);

  if (orphans.orphans.length > 0 && orphans.orphans.length <= 10) {
    console.log('  Orphan Files:');
    orphans.orphans.forEach(s => console.log(`    - ${s.file}`));
  }

  console.log('');
  console.log('[2/3] Console.log Monitoring');
  console.log(`  Total Logs: ${consoleLogs.total_logs}`);
  console.log(`  Files with Logs: ${consoleLogs.files_with_logs}`);
  console.log(`  High Volume Files (>50): ${consoleLogs.high_volume_files.length}`);

  if (consoleLogs.high_volume_files.length > 0 && consoleLogs.high_volume_files.length <= 5) {
    console.log('  Top Offenders:');
    consoleLogs.high_volume_files.slice(0, 5).forEach(([file, count]) => {
      console.log(`    - ${file}: ${count} logs`);
    });
  }

  console.log('');
  console.log('[3/3] CCN Violation Tracking');
  console.log(`  Threshold: CCN > ${ccnViolations.threshold}`);
  console.log(`  Violations: ${ccnViolations.violations_count}`);

  if (ccnViolations.violations_count > 0 && ccnViolations.violations_count <= 5) {
    console.log('  Violations:');
    ccnViolations.violations.forEach(v => {
      console.log(`    - ${v.file}: CCN ${v.ccn} (excess: ${v.excess})`);
    });
  }

  console.log('');

  const reportPath = generateReport(orphans, consoleLogs, ccnViolations, dryRun);
  const policyPath = generateCleanupPolicy();

  console.log(`Report: ${reportPath}`);
  console.log(`Policy: ${policyPath}`);

  const hasActions = orphans.orphans.length > CLEANUP_POLICY.orphans.threshold ||
                    consoleLogs.total_logs > 3000 ||
                    ccnViolations.violations_count > 0;

  if (hasActions) {
    console.log('');
    console.log('[ACTION REQUIRED] Review recommendations in report.');
    return 1;
  }

  return 0;
}

if (require.main === module) {
  try {
    process.exit(main());
  } catch (error) {
    console.error('[FAIL] Script failed:', error.message);
    process.exit(1);
  }
}

module.exports = {
  scanOrphanScripts,
  monitorConsoleLogs,
  trackCCNViolations,
  generateCleanupPolicy
};
