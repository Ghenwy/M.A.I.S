#!/usr/bin/env node
/**
 * MAIS+ Agent Eval - Iteration 1: Static Analysis
 *
 * Frontmatter against what Claude Code accepts for a subagent, preloaded skills
 * that exist, and prompt size against a ceiling. Fixtures only: the result does
 * not depend on which agents the repository ships.
 *
 * Globals: pass / fail (injected by test-helpers.js)
 *
 * @suite agent-eval-static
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

const VALID_DESCRIPTION = 'Backend specialist: endpoints, persistence and service boundaries. Use for API or database work.';

function buildFrontmatter(overrides) {
  const base = { name: 'mais_backend', description: VALID_DESCRIPTION, model: 'sonnet', tools: 'Read, Edit, Bash' };
  const merged = Object.assign({}, base, overrides);
  return lib.normalizeFrontmatter(merged);
}

function errorsOf(overrides, agentName) {
  const fm = buildFrontmatter(overrides);
  return lib.validateFrontmatter(fm, agentName || 'mais_backend').errors;
}

// --- normalizeFrontmatter ---
const normalized = lib.normalizeFrontmatter({ name: 'x', tools: 'Read, Grep', background: 'true' });
check(Array.isArray(normalized.tools) && normalized.tools.length === 2, 'comma-separated tools become a list');
check(normalized.background === true, '"true" becomes boolean true');
check(normalized.declared.tools === true, 'declared.tools is true when tools is present');
check(normalized.declared.disallowedTools === false, 'declared.disallowedTools is false when absent');
check(lib.normalizeFrontmatter(null) === null, 'null frontmatter stays null');

// --- validateFrontmatter: accepts ---
const minimal = lib.normalizeFrontmatter({ name: 'mais_backend', description: VALID_DESCRIPTION });
const minimalResult = lib.validateFrontmatter(minimal, 'mais_backend');
check(minimalResult.valid, 'name and description alone are valid', minimalResult.errors.join('; '));

const fullOverrides = {
  disallowedTools: 'Write', permissionMode: 'acceptEdits', maxTurns: 20, memory: 'project',
  background: false, omitClaudeMd: true, effort: 'low', color: 'cyan', model: 'claude-sonnet-5-5'
};
const fullErrors = errorsOf(fullOverrides);
check(fullErrors.length === 0, 'every documented optional field is accepted', fullErrors.join('; '));

const toolSpecErrors = errorsOf({ tools: 'Read, Bash(git log *), Agent(mais_qa), mcp__mais__mais_rag_query' });
check(toolSpecErrors.length === 0, 'tool specifiers, Agent and MCP tools are accepted', toolSpecErrors.join('; '));

// --- validateFrontmatter: rejects ---
const missingResult = lib.validateFrontmatter(null, 'mais_backend');
check(!missingResult.valid, 'missing frontmatter is invalid');

const noDescription = errorsOf({ description: '' });
check(noDescription.some(e => e.includes('"description"')), 'empty description is reported');

const unsupported = errorsOf({ tier: 'diamond' });
check(unsupported.some(e => e.includes('Unsupported frontmatter field "tier"')), 'unknown field is reported');

const wrongName = errorsOf({}, 'mais_frontend');
check(wrongName.some(e => e.includes('does not match file')), 'name different from the file name is reported');

const longDescription = errorsOf({ description: 'x'.repeat(lib.DESCRIPTION_LIMITS.max + 1) });
check(longDescription.some(e => e.includes('description length')), 'description over the limit is reported');

const shortDescription = errorsOf({ description: 'Too short.' });
check(shortDescription.some(e => e.includes('description length')), 'description under the minimum is reported');

check(errorsOf({ model: 'gpt-4' }).some(e => e.includes('model')), 'unknown model is reported');
check(errorsOf({ color: 'magenta' }).some(e => e.includes('color')), 'unknown color is reported');
check(errorsOf({ memory: 'global' }).some(e => e.includes('memory')), 'unknown memory scope is reported');
check(errorsOf({ effort: 'extreme' }).some(e => e.includes('effort')), 'unknown effort level is reported');
check(errorsOf({ permissionMode: 'yolo' }).some(e => e.includes('permissionMode')), 'unknown permission mode is reported');
check(errorsOf({ maxTurns: 0 }).some(e => e.includes('maxTurns')), 'maxTurns 0 is reported');
check(errorsOf({ background: 'maybe' }).some(e => e.includes('background')), 'non-boolean background is reported');
check(errorsOf({ tools: 'Read, Teleport' }).some(e => e.includes('Invalid tool "Teleport"')), 'unknown tool is reported');
check(errorsOf({ disallowedTools: 'Shred' }).some(e => e.includes('disallowedTools')), 'unknown disallowed tool is reported');

const skillsWarning = lib.validateFrontmatter(buildFrontmatter({ skills: 'changelog' }), 'mais_backend');
check(skillsWarning.valid && skillsWarning.warnings.length === 1, 'preloaded skills are a warning, not an error');

// --- validateSkills ---
const skillsIndex = { skills: [{ id: 'changelog', name: 'changelog' }, { id: 'mais-docs' }] };
check(lib.validateSkills(['changelog', 'mais-docs'], skillsIndex).valid, 'indexed skills are valid');
const ghostSkill = lib.validateSkills(['mais-ghost'], skillsIndex);
check(!ghostSkill.valid && ghostSkill.invalid[0] === 'mais-ghost', 'a skill missing from the index is reported');
check(lib.validateSkills([], skillsIndex).valid, 'no skills is valid');

// --- validateBodyBudget: ceiling only ---
const tinyBudget = lib.validateBodyBudget('Do the task. Return the result.');
check(tinyBudget.valid && !tinyBudget.blocked, 'a very short prompt is valid: there is no minimum');
const overMax = lib.validateBodyBudget('x'.repeat((lib.BODY_TOKEN_LIMITS.max + 10) * 4));
check(!overMax.valid && !overMax.blocked, 'a prompt over the ceiling is invalid but not blocked');
const overHard = lib.validateBodyBudget('x'.repeat((lib.BODY_TOKEN_LIMITS.hardMax + 10) * 4));
check(!overHard.valid && overHard.blocked, 'a prompt over the hard ceiling is blocked');
check(lib.validateBodyBudget('').actual === 0, 'empty body counts 0 tokens');

process.exit(failCount > 0 ? 1 : 0);
