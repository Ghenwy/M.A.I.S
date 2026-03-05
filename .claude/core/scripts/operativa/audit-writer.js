#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Audit Writer - MAIS+ Framework v2 Agent Hierarchy
 *
 * Writes immutable audit entries to mais-audit.jsonl.
 * Pattern: identical to preflight-escalate.js (JSONL append-only, list/stats, no auto-clean).
 *
 * Rules:
 *   - APPEND-ONLY: never modify or delete existing entries
 *   - Only Vicente (mais_cto / Challenger tier) writes critical entries
 *   - All tiers may read via --list / --stats
 *   - Irreversible changes: reversible:false + rollback_plan required
 *
 * Usage:
 *   node audit-writer.js <agent> <action> <domain> <priority> <rationale> [options]
 *   node audit-writer.js mais_cto "dispatch-diamond" "front" "P1" "Deploying front feature X"
 *   node audit-writer.js mais_cto "irreversible-deploy" "back" "P0" "DB migration v3" --irreversible --rollback "run migration-down.js"
 *   node audit-writer.js --list [--domain front] [--priority P0] [--limit 20]
 *   node audit-writer.js --stats
 *
 * @author MAIS+ Framework v2
 * @version 1.0.0
 */

'use strict';

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = process.cwd();
const AUDIT_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'logs');
const AUDIT_LOG = path.join(AUDIT_DIR, 'mais-audit.jsonl');

// Ensure audit directory exists
if (!fs.existsSync(AUDIT_DIR)) {
  fs.mkdirSync(AUDIT_DIR, { recursive: true });
}

// Valid priorities (DevFamily trio)
const VALID_PRIORITIES = ['P0', 'P1', 'P2', 'P3'];

// Valid domains (v2 hierarchy domains)
const VALID_DOMAINS = ['front', 'back', 'qa', 'security', 'ops_docs', 'styles', 'tech_excell', 'research', 'cross-domain', 'system'];

function generateAuditId() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `AUD-${timestamp}-${rand}`;
}

/**
 * @owner mais_ops_docs_one
 * Create an audit entry object.
 * @param {string} agent       - Agent identifier (e.g., mais_cto)
 * @param {string} action      - Action taken (e.g., dispatch-diamond, architecture-decision)
 * @param {string} domain      - Domain affected
 * @param {string} priority    - P0|P1|P2|P3
 * @param {string} rationale   - Human-readable justification
 * @param {object} opts        - { cost_estimate, human_required, reversible, rollback_plan }
 */
function createAuditEntry(agent, action, domain, priority, rationale, opts = {}) {
  const entry = {
    audit_id:       generateAuditId(),
    ts:             new Date().toISOString(),
    agent,
    action,
    domain,
    priority:       VALID_PRIORITIES.includes(priority) ? priority : 'P2',
    rationale,
    cost_estimate:  opts.cost_estimate  || null,
    human_required: opts.human_required || false,
    reversible:     opts.reversible !== undefined ? opts.reversible : true,
    rollback_plan:  opts.rollback_plan  || null,
    framework_version: 'v2.1'
  };

  // Enforce: irreversible entries MUST have rollback_plan
  if (entry.reversible === false && !entry.rollback_plan) {
    throw new Error('Irreversible entries require --rollback <plan>. Audit integrity enforced.');
  }

  return entry;
}

/**
 * @owner mais_ops_docs_one
 * Append entry to mais-audit.jsonl. APPEND-ONLY, never rewrite.
 */
function saveAuditEntry(entry) {
  const line = JSON.stringify(entry) + '\n';
  fs.appendFileSync(AUDIT_LOG, line, 'utf8');
  return entry.audit_id;
}

/**
 * @owner mais_ops_docs_one
 * Read all audit entries from log.
 */
function readEntries() {
  if (!fs.existsSync(AUDIT_LOG)) return [];
  const raw = fs.readFileSync(AUDIT_LOG, 'utf8').trim();
  if (!raw) return [];
  return raw.split('\n').map(line => {
    try { return JSON.parse(line); } catch { return null; }
  }).filter(Boolean);
}

/**
 * @owner mais_ops_docs_one
 * List entries with optional filters.
 */
function listEntries(opts = {}) {
  let entries = readEntries();

  if (opts.domain)   entries = entries.filter(e => e.domain === opts.domain);
  if (opts.priority) entries = entries.filter(e => e.priority === opts.priority);
  if (opts.agent)    entries = entries.filter(e => e.agent === opts.agent);
  if (opts.irreversible) entries = entries.filter(e => e.reversible === false);

  // Newest first
  entries.sort((a, b) => new Date(b.ts) - new Date(a.ts));

  if (opts.limit) entries = entries.slice(0, opts.limit);
  return entries;
}

/**
 * @owner mais_ops_docs_one
 * Aggregate stats across all audit entries.
 */
function getStats() {
  const entries = readEntries();
  const stats = {
    total: entries.length,
    byPriority: {},
    byDomain: {},
    byAgent: {},
    irreversible: 0,
    human_required: 0,
    last_24h: 0
  };
  const cutoff = Date.now() - 86400000;

  for (const e of entries) {
    stats.byPriority[e.priority] = (stats.byPriority[e.priority] || 0) + 1;
    stats.byDomain[e.domain]     = (stats.byDomain[e.domain]     || 0) + 1;
    stats.byAgent[e.agent]       = (stats.byAgent[e.agent]       || 0) + 1;
    if (e.reversible === false) stats.irreversible++;
    if (e.human_required)       stats.human_required++;
    if (new Date(e.ts).getTime() > cutoff) stats.last_24h++;
  }
  return stats;
}

function formatEntry(e) {
  const irrev = e.reversible === false ? '[IRREV]' : '       ';
  const human = e.human_required ? '[HUMAN]' : '       ';
  return `${irrev}${human} ${e.audit_id} | ${e.priority} | ${e.agent} | ${e.domain} | ${e.action} | ${e.ts}`;
}

// ============================================================================
// CLI
// ============================================================================

function printUsage() {
  console.log(`
Audit Writer - MAIS+ Framework v2 Agent Hierarchy
APPEND-ONLY audit log: .claude/Framework/logs/mais-audit.jsonl

Usage:
  node audit-writer.js <agent> <action> <domain> <priority> <rationale>   Write entry
  node audit-writer.js ... --irreversible --rollback "<plan>"              Mark irreversible
  node audit-writer.js ... --cost <estimate> --human                      Add cost/human flags
  node audit-writer.js --list [--domain X] [--priority P0] [--limit N]   Read entries
  node audit-writer.js --stats                                             Show statistics

Arguments:
  agent      Agent identifier (e.g., mais_cto, mais_front_master)
  action     Action label (e.g., dispatch-diamond, architecture-decision, deploy)
  domain     ${VALID_DOMAINS.join(' | ')}
  priority   ${VALID_PRIORITIES.join(' | ')}
  rationale  Human-readable justification (quoted string)

Flags:
  --irreversible       Mark change as non-reversible (requires --rollback)
  --rollback "<plan>"  Rollback procedure (mandatory if --irreversible)
  --cost <estimate>    Cost estimate string (e.g., "~2h Opus")
  --human              Flag as requiring human intervention

Examples:
  node audit-writer.js mais_cto "dispatch-front-master" "front" "P1" "Deploy feature X"
  node audit-writer.js mais_cto "db-migration-v3" "back" "P0" "Breaking schema change" --irreversible --rollback "node migration-down.js"
  node audit-writer.js --list --priority P0 --limit 10
  node audit-writer.js --stats
`);
}

function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    printUsage();
    process.exit(0);
  }

  // Stats mode
  if (args[0] === '--stats') {
    const stats = getStats();
    console.log('=== AUDIT STATS ===');
    console.log(`Total entries : ${stats.total}`);
    console.log(`Irreversible  : ${stats.irreversible}`);
    console.log(`Human-required: ${stats.human_required}`);
    console.log(`Last 24h      : ${stats.last_24h}`);
    console.log('\nBy Priority:');
    for (const [p, c] of Object.entries(stats.byPriority).sort()) {
      console.log(`  ${p}: ${c}`);
    }
    console.log('\nBy Domain:');
    for (const [d, c] of Object.entries(stats.byDomain).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${d}: ${c}`);
    }
    console.log('\nBy Agent:');
    for (const [a, c] of Object.entries(stats.byAgent).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${a}: ${c}`);
    }
    process.exit(0);
  }

  // List mode
  if (args[0] === '--list') {
    const opts = {
      domain:      args.includes('--domain')   ? args[args.indexOf('--domain')   + 1] : null,
      priority:    args.includes('--priority') ? args[args.indexOf('--priority') + 1] : null,
      agent:       args.includes('--agent')    ? args[args.indexOf('--agent')    + 1] : null,
      irreversible: args.includes('--irreversible'),
      limit:       args.includes('--limit')    ? parseInt(args[args.indexOf('--limit') + 1]) : 20
    };
    const entries = listEntries(opts);
    console.log('=== AUDIT LOG ===');
    if (entries.length === 0) {
      console.log('No entries found');
    } else {
      entries.forEach(e => console.log(formatEntry(e)));
    }
    process.exit(0);
  }

  // Write mode: <agent> <action> <domain> <priority> <rationale> [flags]
  const [agent, action, domain, priority, rationale] = args;

  if (!agent || !action || !domain || !priority || !rationale) {
    console.error('ERROR: Missing required arguments. See --help');
    process.exit(1);
  }

  const opts = {
    reversible:    !args.includes('--irreversible'),
    rollback_plan: args.includes('--rollback') ? args[args.indexOf('--rollback') + 1] : null,
    cost_estimate: args.includes('--cost')     ? args[args.indexOf('--cost')     + 1] : null,
    human_required: args.includes('--human')
  };

  try {
    const entry   = createAuditEntry(agent, action, domain, priority, rationale, opts);
    const auditId = saveAuditEntry(entry);

    console.log(`[AUDIT] ${auditId}`);
    console.log(`  Priority  : ${entry.priority}`);
    console.log(`  Agent     : ${entry.agent}`);
    console.log(`  Domain    : ${entry.domain}`);
    console.log(`  Action    : ${entry.action}`);
    console.log(`  Reversible: ${entry.reversible}`);
    if (entry.rollback_plan)  console.log(`  Rollback  : ${entry.rollback_plan}`);
    if (entry.cost_estimate)  console.log(`  Cost est. : ${entry.cost_estimate}`);
    if (entry.human_required) console.log(`  [HUMAN INTERVENTION REQUIRED]`);
    console.log(`  Log       : ${AUDIT_LOG}`);

    // Exit non-zero for P0 so callers can detect critical audit entries
    process.exit(entry.priority === 'P0' ? 2 : 0);

  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  }
}

// ============================================================================
// Exports (for programmatic use)
// ============================================================================

module.exports = { createAuditEntry, saveAuditEntry, readEntries, listEntries, getStats };

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error('[ERROR]', err.message);
    process.exit(1);
  }
}
