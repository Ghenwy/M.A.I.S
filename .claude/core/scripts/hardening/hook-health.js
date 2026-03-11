#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Hook Health
 *
 * Validates configured hooks, command targets, and registry drift.
 */

const fs = require('fs');
const path = require('path');
const {
  PROJECT_ROOT,
  parseCommonArgs,
  resolveRepoPath,
  repoRelative,
  writeReport,
  nowIso,
  readJson
} = require('./hardening-utils');

const DEFAULT_SETTINGS = '.claude/settings.template.json';
const HOOK_REGISTRY_PATH = '.claude/core/contracts/hook-registry.json';

function printUsage() {
  console.log(`
MAIS+ Hook Health

Usage:
  node .claude/core/scripts/hardening/hook-health.js --settings .claude/settings.template.json --output json

Options:
  --settings <path>    Settings JSON to validate (default: .claude/settings.template.json)
  --output json|text   Output format (default: json)
  --strict             Exit non-zero if any CRITICAL/HIGH issue exists
  --help, -h           Show this help
`);
}

function parseArgs(argv) {
  const common = parseCommonArgs(argv);
  const args = {
    ...common,
    settings: DEFAULT_SETTINGS
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--settings') args.settings = argv[++i] || DEFAULT_SETTINGS;
  }

  return args;
}

function parseNodeCommandTarget(commandText) {
  if (!commandText || typeof commandText !== 'string') return null;
  const match = commandText.match(/^node\s+([^\s]+)\b/);
  if (!match) return null;
  return match[1];
}

function detectHookIssues(settings, hookRegistry) {
  const issues = [];
  const hooks = settings.hooks || {};
  const expectedEvents = new Set((hookRegistry.events || []).map(e => e.name));
  const allowedCommands = new Set((hookRegistry.allowed_commands || []));
  const seenSignatures = new Set();

  for (const [event, entries] of Object.entries(hooks)) {
    if (!expectedEvents.has(event)) {
      issues.push({
        severity: 'MEDIUM',
        code: 'HOOK-EVENT-NOT-REGISTERED',
        event,
        message: `Event "${event}" is configured but not present in hook registry`
      });
    }

    for (const entry of entries || []) {
      const matcher = typeof entry.matcher === 'string' ? entry.matcher : '';
      const eventHooks = Array.isArray(entry.hooks) ? entry.hooks : [];

      for (const hook of eventHooks) {
        if (hook.type !== 'command') continue;

        const command = hook.command || '';
        const signature = `${event}|${matcher}|${command}`;
        if (seenSignatures.has(signature)) {
          issues.push({
            severity: 'HIGH',
            code: 'HOOK-DUPLICATE',
            event,
            matcher,
            command,
            message: 'Duplicate hook command definition detected'
          });
        }
        seenSignatures.add(signature);

        const target = parseNodeCommandTarget(command);
        if (target) {
          const fullTarget = resolveRepoPath(target);
          if (!fs.existsSync(fullTarget)) {
            issues.push({
              severity: 'CRITICAL',
              code: 'HOOK-COMMAND-NOT-FOUND',
              event,
              command,
              target,
              message: `Hook command target not found: ${target}`
            });
          }
        }

        if (allowedCommands.size > 0 && !allowedCommands.has(command)) {
          issues.push({
            severity: 'LOW',
            code: 'HOOK-COMMAND-NOT-IN-REGISTRY',
            event,
            command,
            message: 'Hook command is active but not listed in allowed_commands registry'
          });
        }

        if (matcher && /\s{2,}/.test(matcher)) {
          issues.push({
            severity: 'LOW',
            code: 'HOOK-MATCHER-SUSPICIOUS',
            event,
            matcher,
            command,
            message: 'Matcher contains suspicious spacing, verify activation semantics'
          });
        }
      }
    }
  }

  return issues;
}

function buildReport(settingsPath) {
  const fullSettingsPath = resolveRepoPath(settingsPath);
  if (!fs.existsSync(fullSettingsPath)) {
    return {
      success: false,
      error: 'SETTINGS-NOT-FOUND',
      message: `Settings file not found: ${settingsPath}`
    };
  }

  const settings = readJson(fullSettingsPath, null);
  if (!settings) {
    return {
      success: false,
      error: 'SETTINGS-INVALID',
      message: `Cannot parse settings file: ${settingsPath}`
    };
  }

  const hookRegistry = readJson(resolveRepoPath(HOOK_REGISTRY_PATH), {
    events: [],
    allowed_commands: []
  });

  const issues = detectHookIssues(settings, hookRegistry);
  const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const issue of issues) {
    counts[issue.severity] = (counts[issue.severity] || 0) + 1;
  }

  const hookEvents = Object.keys(settings.hooks || {});
  const totalHooks = hookEvents.reduce((acc, ev) => {
    const entries = settings.hooks[ev] || [];
    return acc + entries.reduce((sum, item) => sum + ((item.hooks || []).length || 0), 0);
  }, 0);

  const criticalLike = counts.CRITICAL + counts.HIGH;
  const integrity = totalHooks === 0 ? 100 : Math.max(0, Math.round(((totalHooks - criticalLike) / totalHooks) * 100));

  return {
    success: true,
    metadata: {
      generated_at: nowIso(),
      project_root: PROJECT_ROOT.replace(/\\/g, '/'),
      settings_path: repoRelative(fullSettingsPath)
    },
    summary: {
      total_events: hookEvents.length,
      total_hook_entries: totalHooks,
      integrity_percent: integrity,
      issues_by_severity: counts
    },
    issues
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const report = buildReport(args.settings);
  if (!report.success) {
    if (args.output === 'json') {
      console.log(JSON.stringify(report));
    } else {
      console.log(`Error: ${report.error} - ${report.message}`);
    }
    process.exit(1);
  }

  writeReport('.claude/Framework/reports/hardening/latest/hook_health_report.json', report);

  if (args.output === 'text') {
    console.log(`
Hook Health Report
==================
Settings: ${report.metadata.settings_path}
Total Events: ${report.summary.total_events}
Total Hooks: ${report.summary.total_hook_entries}
Integrity: ${report.summary.integrity_percent}%
Issues by Severity: CRITICAL=${report.summary.issues_by_severity.CRITICAL} HIGH=${report.summary.issues_by_severity.HIGH} MEDIUM=${report.summary.issues_by_severity.MEDIUM} LOW=${report.summary.issues_by_severity.LOW}

Generated: ${report.metadata.generated_at}
`);
  } else {
    console.log(JSON.stringify(report));
  }

  const blocking = report.summary.issues_by_severity.CRITICAL + report.summary.issues_by_severity.HIGH;
  if (args.strict && blocking > 0) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  buildReport,
  detectHookIssues
};
