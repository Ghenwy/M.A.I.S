#!/usr/bin/env node
'use strict';
/**
 * github-agents.js -- Phase 4 autonomous agent CLI.
 * Separate from github-actions.js (which is at LOC limit).
 *
 * Kill switch: MAIS_GITHUB_AGENTS_DISABLED=1 disables ALL autonomous actions.
 * Usage: MAIS_GITHUB_AGENTS_DISABLED=1 node github-agents.js ... (disables all autonomous actions)
 *
 * SEC-TOKEN-001: no token values printed or logged.
 * AP-BACK-004: no empty catch blocks.
 */

const fs = require('fs');
const path = require('path');

const { isKillSwitchActive } = require('./safety-guard');
const { triageCIRun, autoHeal } = require('./ci-intelligence');

const AUDIT_PATH = path.resolve(
  __dirname, '..', '..', '..', '..', '.claude', 'Framework', 'temp', 'github-audit.jsonl'
);

// ============================================
// DEFAULTS
// ============================================

const DEFAULT_OWNER = 'Ghenwy';
const DEFAULT_REPO = 'M.A.I.S';
const AUDIT_TAIL_DEFAULT = 20;

// ============================================
// HELPERS
// ============================================

/**
 * Parse --flag or --flag=value style CLI args into a plain object.
 *
 * @param {string[]} argv - process.argv slice
 * @returns {object}
 */
function parseArgs(argv) {
  const result = {};
  for (const arg of argv) {
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        result[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
      } else {
        result[arg.slice(2)] = true;
      }
    }
  }
  return result;
}

/**
 * Print usage text to stdout.
 */
function printUsage() {
  console.log([
    '',
    'github-agents.js -- MAIS+ Phase 4 Autonomous Agent CLI',
    '',
    'KILL SWITCH: Set MAIS_GITHUB_AGENTS_DISABLED=1 to disable all autonomous actions.',
    '',
    'Commands:',
    '  ci-triage <run-id> [--dry-run] [--issue <number>]',
    '    Triage a CI run: fetch logs, match failure pattern, optionally comment on issue.',
    '',
    '  ci-heal <run-id> [--dry-run]',
    '    Auto-heal a CI run (reruns dependency failures with confidence >= 90%).',
    '',
    '  audit-log [--tail <N>]',
    '    Print last N lines of the audit trail (default: 20).',
    '',
    'Options:',
    '  --dry-run            Skip write operations, log [DRY-RUN] prefix.',
    '  --issue <number>     Issue number for ci-triage comment.',
    '  --tail <N>           Number of lines to show (audit-log only).',
    '',
    'Examples:',
    '  node github-agents.js ci-triage 1234567890',
    '  node github-agents.js ci-triage 1234567890 --dry-run --issue 42',
    '  node github-agents.js ci-heal 1234567890 --dry-run',
    '  node github-agents.js audit-log --tail 50',
    '  MAIS_GITHUB_AGENTS_DISABLED=1 node github-agents.js ci-triage 123 --dry-run',
    ''
  ].join('\n'));
}

// ============================================
// COMMAND HANDLERS
// ============================================

/**
 * Handle: ci-triage <run-id> [--dry-run] [--issue <number>]
 *
 * @param {string[]} positional - Remaining positional args after command
 * @param {object} flags - Parsed flag map
 */
async function cmdCiTriage(positional, flags) {
  const runId = positional[0];
  if (!runId) {
    console.error('[ERROR] ci-triage requires a <run-id> argument.');
    process.exit(1);
  }

  const opts = {
    dryRun: flags['dry-run'] === true || flags['dryRun'] === true,
    issueNumber: flags.issue || null
  };

  const result = await triageCIRun(DEFAULT_OWNER, DEFAULT_REPO, runId, opts);
  console.log(JSON.stringify(result, null, 2));
}

/**
 * Handle: ci-heal <run-id> [--dry-run]
 *
 * @param {string[]} positional - Remaining positional args after command
 * @param {object} flags - Parsed flag map
 */
async function cmdCiHeal(positional, flags) {
  const runId = positional[0];
  if (!runId) {
    console.error('[ERROR] ci-heal requires a <run-id> argument.');
    process.exit(1);
  }

  const opts = {
    dryRun: flags['dry-run'] === true || flags['dryRun'] === true
  };

  const result = await autoHeal(DEFAULT_OWNER, DEFAULT_REPO, runId, opts);
  console.log(JSON.stringify(result, null, 2));
}

/**
 * Handle: audit-log [--tail N]
 *
 * @param {object} flags - Parsed flag map
 */
function cmdAuditLog(flags) {
  const tailN = parseInt(flags.tail || AUDIT_TAIL_DEFAULT, 10);

  if (!fs.existsSync(AUDIT_PATH)) {
    console.log('[INFO] No audit log found at:', AUDIT_PATH);
    return;
  }

  let raw;
  try {
    raw = fs.readFileSync(AUDIT_PATH, 'utf8');
  } catch (e) {
    console.error('[ERROR] Failed to read audit log:', e.message);
    process.exit(1);
  }

  const lines = raw.split('\n').filter(l => l.trim() !== '');
  const tail = lines.slice(-tailN);

  console.log(`[audit-log] Showing last ${tail.length} of ${lines.length} entries:`);
  tail.forEach(line => {
    try {
      const entry = JSON.parse(line);
      console.log(JSON.stringify(entry, null, 2));
    } catch (_) {
      console.log(line);
    }
  });
}

// ============================================
// MAIN ENTRY POINT
// ============================================

async function main() {
  // Kill switch check at CLI level
  if (isKillSwitchActive()) {
    console.log('[BLOCKED] MAIS_GITHUB_AGENTS_DISABLED=1 is set. All autonomous actions disabled.');
    process.exit(0);
  }

  const argv = process.argv.slice(2);
  const command = argv[0];

  if (!command || command === '--help' || command === '-h') {
    printUsage();
    process.exit(0);
  }

  // Separate positional args from flags
  const positional = argv.slice(1).filter(a => !a.startsWith('--'));
  const flagArgs = argv.slice(1).filter(a => a.startsWith('--'));
  const flags = parseArgs(flagArgs);

  // Resolve --issue <number> (space-separated form)
  const issueIdx = argv.indexOf('--issue');
  if (issueIdx !== -1 && argv[issueIdx + 1] && !argv[issueIdx + 1].startsWith('--')) {
    flags.issue = argv[issueIdx + 1];
  }

  switch (command) {
    case 'ci-triage':
      await cmdCiTriage(positional, flags);
      break;

    case 'ci-heal':
      await cmdCiHeal(positional, flags);
      break;

    case 'audit-log':
      cmdAuditLog(flags);
      break;

    default:
      console.error(`[ERROR] Unknown command: ${command}`);
      printUsage();
      process.exit(1);
  }
}

main().catch(err => {
  console.error('[FATAL]', err.message);
  process.exit(1);
});
