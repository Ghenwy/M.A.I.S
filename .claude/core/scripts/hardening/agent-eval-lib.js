'use strict';
// @owner mais_back_one | @module agent-eval-lib | @domain hardening
// Pure functions for the static evaluation of .claude/agents/*.md. No I/O: callers pass
// file-existence predicates and name sets. ASCII 7-bit output only.
//
// What it checks is what breaks an agent in practice: frontmatter Claude Code accepts,
// a description short enough to live in every conversation, a prompt under a token
// ceiling, read-only claims backed by the tool list, and references (paths, agents,
// skills, mechanisms) that exist. It does not score section names or prompt length minimums.

const {
  REQUIRED_FM_FIELDS,
  SUPPORTED_FM_FIELDS,
  VALID_TOOLS,
  WRITE_TOOLS,
  MCP_TOOL_PREFIX,
  MODEL_ALIASES,
  MODEL_ID_PATTERN,
  VALID_COLORS,
  VALID_MEMORY_SCOPES,
  VALID_EFFORT_LEVELS,
  VALID_PERMISSION_MODES,
  DESCRIPTION_LIMITS,
  BODY_TOKEN_LIMITS,
  READ_ONLY_CLAIMS,
  PHANTOM_MECHANISMS,
  MAIS_MCP_TOOLS,
  SKILL_SCOPED_AGENT_PREFIXES,
  SCORING_WEIGHTS,
  GRADE_THRESHOLDS,
  CLASSIFICATION_THRESHOLDS,
  PHASE3_WEIGHTS,
  ALL_PHASE3_DIMENSIONS,
  TIER_ACTIVE_DIMENSIONS
} = require('./agent-eval-lib-config');
const {
  computeSpecComplianceScore,
  computeContentQualityScore,
  computeTechnicalDepthScore,
  computeDimensionScores,
  computeGrade,
  classifyAgent
} = require('./agent-eval-lib-scoring');

const LIST_FIELDS = ['tools', 'disallowedTools', 'skills'];
const BOOLEAN_FIELDS = ['background', 'omitClaudeMd'];
const DESCRIPTION_BOILERPLATE = /MUST BE USED|NEVER USE FOR|DELEGATE Always|Do NOT use for/;
const SHOUT_WORDS = /^(?:MUST|NEVER|ALWAYS|ONLY|MANDATORY|CRITICAL|NOT|DO)[:.,]?$/;
const CLAUDE_PATH_PATTERN = /\.claude\/[A-Za-z0-9_\-./]+/g;
const PLACEHOLDER_NEIGHBOURS = ['<', '{', '*', '['];
const AGENT_TOKEN_PATTERN = /\bmais_[a-z0-9_]+\b/g;

function isSkillScopedAgent(agentName) {
  if (!agentName || typeof agentName !== 'string') return false;
  return SKILL_SCOPED_AGENT_PREFIXES.some((prefix) => agentName.startsWith(prefix));
}

// Tier labels of the pre-consolidation hierarchy. Kept for the behavioural benchmark
// (agent-benchmark-runner.js), which picks its dimension weights by tier.
function detectTier(agentName) {
  if (!agentName || typeof agentName !== 'string') return 'emerald';
  if (agentName === 'mais_cto') return 'challenger';
  if (agentName === 'mais_tech_excell') return 'master';
  if (agentName.includes('_master')) return 'master';
  if (agentName.includes('_worker_')) return 'emerald';
  if (agentName.endsWith('_one') || agentName.endsWith('_two')) return 'diamond';
  if (agentName === 'mais_researcher') return 'diamond';
  return 'emerald';
}

function toList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter((item) => item.length > 0);
  }
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter((item) => item.length > 0);
  }
  return [];
}

function toBoolean(value) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
}

/**
 * Normalize parsed frontmatter: comma-separated lists become arrays, "true"/"false" become booleans.
 * `declared` keeps which list fields were present, because an omitted `tools` (inherit everything)
 * and an empty one mean different things.
 */
function normalizeFrontmatter(fm) {
  if (fm === null || fm === undefined) return null;
  const result = Object.assign({}, fm);
  const declared = {};
  for (const field of LIST_FIELDS) {
    declared[field] = fm[field] !== undefined && fm[field] !== null;
    result[field] = toList(fm[field]);
  }
  for (const field of BOOLEAN_FIELDS) {
    if (result[field] !== undefined) result[field] = toBoolean(result[field]);
  }
  Object.defineProperty(result, 'declared', { value: declared, enumerable: false });
  return result;
}

function countBodyTokens(content) {
  if (!content) return 0;
  return Math.round(content.length / 4);
}

function toolBaseName(tool) {
  const parenIndex = tool.indexOf('(');
  return parenIndex === -1 ? tool : tool.slice(0, parenIndex);
}

function isKnownTool(tool) {
  const base = toolBaseName(tool);
  return VALID_TOOLS.includes(base) || base.startsWith(MCP_TOOL_PREFIX);
}

function validateRequiredFields(fm, errors) {
  for (const field of REQUIRED_FM_FIELDS) {
    const value = fm[field];
    if (value === undefined || value === null || value === '') {
      errors.push(`Required field "${field}" is missing or empty`);
    }
  }
}

function validateSupportedFields(fm, errors) {
  for (const key of Object.keys(fm)) {
    if (!SUPPORTED_FM_FIELDS.includes(key)) {
      errors.push(`Unsupported frontmatter field "${key}" (Claude Code ignores it)`);
    }
  }
}

function validateNameField(fm, agentName, errors) {
  if (fm.name !== undefined && fm.name !== agentName) {
    errors.push(`name "${fm.name}" does not match file "${agentName}.md"`);
  }
}

function validateDescriptionField(fm, errors) {
  if (fm.description === undefined || fm.description === null || fm.description === '') {
    return;
  }
  if (typeof fm.description !== 'string') {
    errors.push('description must be a string');
    return;
  }
  const length = fm.description.length;
  if (length < DESCRIPTION_LIMITS.min || length > DESCRIPTION_LIMITS.max) {
    errors.push(`description length ${length} out of range [${DESCRIPTION_LIMITS.min},${DESCRIPTION_LIMITS.max}]`);
  }
}

function validateEnumField(fm, field, allowed, errors) {
  const value = fm[field];
  if (value === undefined) return;
  if (!allowed.includes(value)) {
    errors.push(`${field} "${value}" is not one of: ${allowed.join(', ')}`);
  }
}

function validateModelField(fm, errors) {
  if (fm.model === undefined) return;
  const model = String(fm.model);
  const known = MODEL_ALIASES.includes(model) || MODEL_ID_PATTERN.test(model);
  if (!known) {
    errors.push(`model "${model}" is not an alias (${MODEL_ALIASES.join(', ')}) or a claude-* model id`);
  }
}

function validateBooleanFields(fm, errors) {
  for (const field of BOOLEAN_FIELDS) {
    if (fm[field] !== undefined && typeof fm[field] !== 'boolean') {
      errors.push(`${field} must be boolean, got "${fm[field]}"`);
    }
  }
}

function validateMaxTurns(fm, errors) {
  if (fm.maxTurns === undefined) return;
  const turns = Number(fm.maxTurns);
  if (!Number.isInteger(turns) || turns <= 0) {
    errors.push(`maxTurns must be a positive integer, got "${fm.maxTurns}"`);
  }
}

function validateToolLists(fm, errors) {
  for (const field of ['tools', 'disallowedTools']) {
    for (const tool of fm[field] || []) {
      if (!isKnownTool(tool)) errors.push(`Invalid tool "${tool}" in ${field}`);
    }
  }
}

/**
 * Validate frontmatter against what Claude Code accepts for a subagent.
 * @param {Object|null} fm - output of normalizeFrontmatter
 * @param {string} agentName - file name without .md
 * @returns {{valid: boolean, errors: string[], warnings: string[]}}
 */
function validateFrontmatter(fm, agentName) {
  const errors = [];
  const warnings = [];
  if (!fm) return { valid: false, errors: ['Frontmatter missing or unparseable'], warnings };
  validateRequiredFields(fm, errors);
  validateSupportedFields(fm, errors);
  validateNameField(fm, agentName, errors);
  validateDescriptionField(fm, errors);
  validateModelField(fm, errors);
  validateEnumField(fm, 'color', VALID_COLORS, errors);
  validateEnumField(fm, 'memory', VALID_MEMORY_SCOPES, errors);
  validateEnumField(fm, 'effort', VALID_EFFORT_LEVELS, errors);
  validateEnumField(fm, 'permissionMode', VALID_PERMISSION_MODES, errors);
  validateBooleanFields(fm, errors);
  validateMaxTurns(fm, errors);
  validateToolLists(fm, errors);
  if ((fm.skills || []).length > 0) {
    warnings.push(`skills preloads ${fm.skills.length} skill(s) in full at every start`);
  }
  return { valid: errors.length === 0, errors, warnings };
}

function validateSkills(skills, skillsIndex) {
  const validIds = new Set();
  if (skillsIndex && Array.isArray(skillsIndex.skills)) {
    for (const skill of skillsIndex.skills) {
      if (skill.id) validIds.add(skill.id);
      if (skill.name) validIds.add(skill.name);
    }
  }
  const invalid = (skills || []).filter((skill) => !validIds.has(skill));
  return { valid: invalid.length === 0, invalid };
}

/** Prompt size against a ceiling. There is no minimum. */
function validateBodyBudget(body) {
  const actual = countBodyTokens(body);
  const valid = actual <= BODY_TOKEN_LIMITS.max;
  const blocked = actual > BODY_TOKEN_LIMITS.hardMax;
  return { valid, blocked, actual, max: BODY_TOKEN_LIMITS.max, hardMax: BODY_TOKEN_LIMITS.hardMax };
}

function listEffectiveWriteTools(fm) {
  const disallowed = new Set((fm.disallowedTools || []).map(toolBaseName));
  const inheritsAll = !(fm.declared && fm.declared.tools);
  const granted = inheritsAll ? WRITE_TOOLS : (fm.tools || []).map(toolBaseName);
  const writeTools = granted.filter((tool) => WRITE_TOOLS.includes(tool) && !disallowed.has(tool));
  return [...new Set(writeTools)];
}

/**
 * A description that promises a read-only agent must be backed by the tool list:
 * no Edit/Write granted (or inherited) unless disallowedTools removes them.
 * `memory` re-enables Read, Write and Edit, so it is reported too.
 */
function checkReadOnlyConsistency(fm) {
  if (!fm) return { claimsReadOnly: false, writeTools: [], memoryEnabled: false, consistent: true };
  const description = typeof fm.description === 'string' ? fm.description : '';
  const claimsReadOnly = READ_ONLY_CLAIMS.some((pattern) => pattern.test(description));
  if (!claimsReadOnly) return { claimsReadOnly, writeTools: [], memoryEnabled: false, consistent: true };
  const writeTools = listEffectiveWriteTools(fm);
  const memoryEnabled = Boolean(fm.memory);
  const consistent = writeTools.length === 0 && !memoryEnabled;
  return { claimsReadOnly, writeTools, memoryEnabled, consistent };
}

/** Mechanisms the prompt relies on that nothing in the framework implements. */
function checkPhantomMechanisms(body) {
  const text = body || '';
  const found = PHANTOM_MECHANISMS.filter((entry) => entry.pattern.test(text)).map((entry) => entry.id);
  return { clean: found.length === 0, found };
}

function isConcretePath(body, match) {
  const end = match.index + match[0].length;
  const next = body.charAt(end);
  return !PLACEHOLDER_NEIGHBOURS.includes(next);
}

function cleanPathReference(raw) {
  return raw.replace(/[.,;:)]+$/, '');
}

/**
 * `.claude/...` paths cited in the prompt must exist. Paths followed by a placeholder
 * (`<name>`, `{id}`, `*`) are templates and are skipped.
 * @param {string} body
 * @param {(relativePath: string) => boolean} pathExists
 */
function checkPathReferences(body, pathExists) {
  const text = body || '';
  const references = new Set();
  for (const match of text.matchAll(CLAUDE_PATH_PATTERN)) {
    if (isConcretePath(text, match)) references.add(cleanPathReference(match[0]));
  }
  const unique = [...references];
  const broken = unique.filter((reference) => !pathExists(reference));
  return { total: unique.length, valid: unique.length - broken.length, broken };
}

/**
 * `mais_*` names in the prompt must be something that exists: an agent, a skill,
 * a command or an MCP tool. `knownNames` is built by the caller.
 */
function checkAgentReferences(body, agentName, knownNames) {
  const text = body || '';
  const tokens = new Set(text.match(AGENT_TOKEN_PATTERN) || []);
  tokens.delete(agentName);
  const unique = [...tokens];
  const broken = unique.filter((token) => !knownNames.has(token));
  return { total: unique.length, valid: unique.length - broken.length, broken };
}

function computeShoutRatio(description) {
  const words = description.split(/\s+/).filter((word) => word.length > 0);
  if (words.length === 0) return 0;
  // Only emphasis words count: acronyms such as API or WCAG are ordinary vocabulary.
  const shouted = words.filter((word) => SHOUT_WORDS.test(word));
  return shouted.length / words.length;
}

/**
 * Description quality: says when to delegate, in a length that fits the always-loaded
 * agent list, without capitalised boilerplate.
 */
function scoreDescriptionQuality(description) {
  const text = typeof description === 'string' ? description : '';
  const length = text.length;
  const withinLimits = length >= DESCRIPTION_LIMITS.min && length <= DESCRIPTION_LIMITS.max;
  const boilerplate = DESCRIPTION_BOILERPLATE.test(text);
  const shoutRatio = computeShoutRatio(text);
  const calm = shoutRatio < 0.05;
  let score = 0;
  if (withinLimits) score += 50;
  if (!boilerplate && length > 0) score += 25;
  if (calm && length > 0) score += 25;
  return { score, length, withinLimits, boilerplate, calm };
}

function detectRegression(currentScores, baselineScores) {
  const baselineMap = {};
  for (const baseline of (baselineScores || [])) baselineMap[baseline.agent] = baseline.total;
  const regressions = [];
  const improvements = [];
  const stable = [];
  for (const current of (currentScores || [])) {
    const baseline = baselineMap[current.agent];
    if (baseline === undefined) {
      stable.push({ agent: current.agent, current: current.total, baseline: null, delta: null });
      continue;
    }
    const delta = current.total - baseline;
    const entry = { agent: current.agent, current: current.total, baseline, delta };
    if (delta < -10) regressions.push(entry);
    else if (delta > 5) improvements.push(entry);
    else stable.push(entry);
  }
  return { regressions, improvements, stable };
}

function averageGroups(groups) {
  const result = {};
  for (const [key, totals] of Object.entries(groups)) {
    const sum = totals.reduce((accumulator, total) => accumulator + total, 0);
    const avg = totals.length > 0 ? Math.round(sum / totals.length) : 0;
    result[key] = { avg, count: totals.length };
  }
  return result;
}

function aggregateBy(scores, keyOf) {
  const groups = {};
  for (const score of (scores || [])) {
    const key = keyOf(score) || 'unknown';
    if (!groups[key]) groups[key] = [];
    groups[key].push(score.total);
  }
  return averageGroups(groups);
}

function aggregateByTier(scores) {
  return aggregateBy(scores, (score) => score.tier);
}

function aggregateByDomain(scores, metadata) {
  const index = metadata || {};
  return aggregateBy(scores, (score) => (index[score.agent] ? index[score.agent].domain : null));
}

module.exports = {
  normalizeFrontmatter, countBodyTokens,
  validateFrontmatter, validateSkills, validateBodyBudget,
  checkReadOnlyConsistency, checkPhantomMechanisms, checkPathReferences, checkAgentReferences,
  scoreDescriptionQuality,
  computeSpecComplianceScore, computeContentQualityScore, computeTechnicalDepthScore,
  computeDimensionScores, computeGrade, classifyAgent,
  detectRegression, aggregateByTier, aggregateByDomain,
  detectTier, isSkillScopedAgent,
  REQUIRED_FM_FIELDS, SUPPORTED_FM_FIELDS, VALID_TOOLS, WRITE_TOOLS,
  DESCRIPTION_LIMITS, BODY_TOKEN_LIMITS, PHANTOM_MECHANISMS, MAIS_MCP_TOOLS,
  SCORING_WEIGHTS, GRADE_THRESHOLDS, CLASSIFICATION_THRESHOLDS,
  SKILL_SCOPED_AGENT_PREFIXES, PHASE3_WEIGHTS, ALL_PHASE3_DIMENSIONS, TIER_ACTIVE_DIMENSIONS
};
