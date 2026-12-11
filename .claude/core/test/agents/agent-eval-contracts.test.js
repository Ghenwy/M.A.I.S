#!/usr/bin/env node
/**
 * MAIS+ Agent Eval - Iteration 2: Consistency
 *
 * What the agent says about itself must hold: a read-only claim needs a tool list
 * that cannot write, and the prompt must not depend on mechanisms that do not exist.
 * Fixtures only.
 *
 * Globals: pass / fail (injected by test-helpers.js)
 *
 * @suite agent-eval-contracts
 */

'use strict';

const path = require('path');

const LIB_PATH = path.join(__dirname, '..', '..', 'scripts', 'hardening', 'agent-eval-lib');
const lib = require(LIB_PATH);

let failCount = 0;
function check(condition, message, detail) {
  if (condition) {
    pass(message);
    return;
  }
  failCount++;
  fail(detail ? `${message} -- ${detail}` : message);
}

const READ_ONLY_DESCRIPTION = 'Read-only review of a diff: returns findings and a verdict. Never edits code.';
const WRITER_DESCRIPTION = 'Implements backend changes. Reads migrations for read-only validation before editing.';

function readOnlyCheck(overrides) {
  const base = { name: 'mais_reviewer', description: READ_ONLY_DESCRIPTION };
  const fm = lib.normalizeFrontmatter(Object.assign({}, base, overrides));
  return lib.checkReadOnlyConsistency(fm);
}

// --- checkReadOnlyConsistency ---
const safeTools = readOnlyCheck({ tools: 'Read, Grep, Glob, Bash' });
check(safeTools.claimsReadOnly && safeTools.consistent, 'read-only claim with no write tools is consistent');

const withEdit = readOnlyCheck({ tools: 'Read, Edit, Write' });
check(!withEdit.consistent && withEdit.writeTools.length === 2, 'read-only claim with Edit and Write is inconsistent');

const inherited = readOnlyCheck({});
check(!inherited.consistent, 'read-only claim with inherited tools is inconsistent', JSON.stringify(inherited));

const inheritedDenied = readOnlyCheck({ disallowedTools: 'Write, Edit, NotebookEdit' });
check(inheritedDenied.consistent, 'inherited tools with write tools disallowed is consistent', JSON.stringify(inheritedDenied));

const partlyDenied = readOnlyCheck({ tools: 'Read, Edit, Write', disallowedTools: 'Write' });
check(!partlyDenied.consistent && partlyDenied.writeTools[0] === 'Edit', 'only the tools left after disallowedTools count');

const withMemory = readOnlyCheck({ tools: 'Read, Grep', memory: 'project' });
check(!withMemory.consistent && withMemory.memoryEnabled, 'memory re-enables Write and Edit: inconsistent');

const writer = readOnlyCheck({ description: WRITER_DESCRIPTION, tools: 'Read, Edit, Write' });
check(!writer.claimsReadOnly && writer.consistent, '"read-only validation" of something else is not a claim about the agent');

check(lib.checkReadOnlyConsistency(null).consistent, 'missing frontmatter is not a read-only violation');

// --- checkPhantomMechanisms ---
const cleanBody = 'Run the project tests. Return BLOCKED with the reason to whoever called you.';
check(lib.checkPhantomMechanisms(cleanBody).clean, 'a prompt without phantom mechanisms is clean');

const heartbeat = lib.checkPhantomMechanisms('Append a line to .claude/agents/agent-heartbeat.jsonl when done.');
check(!heartbeat.clean && heartbeat.found.includes('heartbeat'), 'heartbeat file is reported');

const several = lib.checkPhantomMechanisms('Update domain-health.json, read domain-contracts/back/ and COORDINATE with peers.');
check(several.found.length === 3, 'each phantom mechanism is reported once', several.found.join(','));

check(lib.checkPhantomMechanisms('coordinate with the caller').clean, 'lowercase "coordinate" is ordinary prose');
check(lib.checkPhantomMechanisms(null).clean, 'null body is clean');

const knownIds = lib.PHANTOM_MECHANISMS.map(entry => entry.id);
check(knownIds.includes('heartbeat') && knownIds.includes('audit-writer'), 'catalog lists heartbeat and audit-writer');

process.exit(failCount > 0 ? 1 : 0);
