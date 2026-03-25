'use strict';
/**
 * Aplica mejoras seguras basadas en eval analysis
 * SOLO modifica tool descriptions en server.js (no adapters, no domain)
 */
const fs = require('fs');
const path = require('path');

const SERVER_PATH = path.join(__dirname, '../src/server/server.js');

/**
 * Safety predicate for improvement proposals.
 * Only accepts description-type proposals with short string values.
 *
 * @param {object} p - proposal object
 * @returns {boolean}
 */
function isSafeProposal(p) {
  return (
    p.type === 'description' &&
    typeof p.value === 'string' &&
    p.value.length < 100 &&
    p.tool &&
    typeof p.tool === 'string'
  );
}

/**
 * Apply improvement proposals.
 * Auto-edit is intentionally disabled -- proposals are written to a pending file for
 * human review. Backup of server.js is created regardless.
 *
 * @param {object[]} proposals - array of improvement proposals
 * @returns {{ applied: number, documented: number, path?: string }}
 */
function applyImprovements(proposals) {
  const safe = proposals.filter(isSafeProposal);

  if (safe.length === 0) {
    return { applied: 0, documented: 0 };
  }

  // Backup server.js before any changes
  const original = fs.readFileSync(SERVER_PATH, 'utf8');
  const backupPath = SERVER_PATH + '.eval-backup';
  fs.writeFileSync(backupPath, original);

  // Document proposals -- do not auto-edit descriptions in server.js
  const proposalPath = path.join(__dirname, 'pending-improvements.json');
  const proposalRecord = {
    timestamp: new Date().toISOString(),
    proposals: safe
  };
  fs.writeFileSync(proposalPath, JSON.stringify(proposalRecord, null, 2));

  return { applied: 0, documented: safe.length, path: proposalPath };
}

module.exports = { applyImprovements };
