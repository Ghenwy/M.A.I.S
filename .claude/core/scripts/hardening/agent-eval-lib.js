'use strict';
// @owner mais_back_one | @module agent-eval-lib | @domain hardening
// Pure functions library for MAIS+ Agent Evaluation. No I/O. ASCII 7-bit output only.

const {
  REQUIRED_FM_FIELDS,
  CONDITIONAL_FM_FIELDS,
  ALL_CANONICAL_FM_FIELDS,
  VALID_TOOLS,
  REQUIRED_SECTIONS,
  SECTION_OVERRIDES,
  SKILL_SCOPED_AGENT_PREFIXES,
  NEW_REQUIRED_SECTIONS,
  TIER_MODEL,
  TIER_COLOR,
  TIER_BACKGROUND,
  TOKEN_BUDGETS,
  TOKEN_SOFT_WARN,
  TOKEN_HARD_BLOCK,
  LOC_BUDGETS,
  LOC_TOLERANCE,
  SCORING_WEIGHTS,
  PHASE3_WEIGHTS,
  ALL_PHASE3_DIMENSIONS,
  TIER_ACTIVE_DIMENSIONS,
  GRADE_THRESHOLDS,
  CLASSIFICATION_THRESHOLDS,
  SPANISH_SECTION_NAMES,
  DOMAIN_AP_CODES,
  DOMAIN_KEYWORDS
} = require('./agent-eval-lib-config');
const {
  computeSpecComplianceScore,
  computeContentQualityScore,
  computeTechnicalDepthScore,
  computeOperationabilityScore,
  computeDimensionScores,
  computeGrade,
  classifyAgent
} = require('./agent-eval-lib-scoring');

function isSkillScopedAgent(agentName) {
  if (!agentName || typeof agentName !== 'string') return false;
  return SKILL_SCOPED_AGENT_PREFIXES.some((prefix) => agentName.startsWith(prefix));
}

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

function normalizeFrontmatter(fm) {
  if (fm === null || fm === undefined) return null;
  const result = Object.assign({}, fm);
  if (typeof result.tools === 'string') {
    result.tools = result.tools.split(',').map(s => s.trim()).filter(s => s.length > 0);
  } else if (!Array.isArray(result.tools)) {
    result.tools = [];
  }
  if (typeof result.skills === 'string') {
    result.skills = result.skills.split(',').map(s => s.trim()).filter(s => s.length > 0);
  } else if (!Array.isArray(result.skills)) {
    result.skills = [];
  }
  if (result.background === 'true') result.background = true;
  else if (result.background === 'false') result.background = false;
  return result;
}

function extractSections(body) {
  if (!body) return [];
  const regex = /# === SECTION: (\w+) ===/g;
  const sections = [];
  let match;
  while ((match = regex.exec(body)) !== null) sections.push(match[1]);
  return sections;
}

function countBodyLines(body) {
  if (!body) return 0;
  let count = 0;
  for (const line of body.split('\n')) {
    const t = line.trim();
    if (t.length > 0 && !/^# === SECTION: \w+ ===$/.test(t)) count++;
  }
  return count;
}

function detectFormat(body) {
  if (!body) return 'unknown';
  return /=== SECTION:/.test(body) ? 'legacy' : 'new';
}

function extractNewSections(body) {
  if (!body) return [];
  const sections = [];
  for (const line of body.split('\n')) {
    const m = line.match(/^##\s+(.+)$/);
    if (m) sections.push(m[1].trim());
  }
  if (!sections.includes('Goal') && /^Goal:\s+/m.test(body)) {
    sections.unshift('Goal');
  }
  if (!sections.includes('Memory Behavior') && /(?:^|\n)\s*(?:[-*]\s+)?Memory:\s+/m.test(body)) {
    sections.push('Memory Behavior');
  }
  return sections;
}

function countBodyTokens(content) {
  if (!content) return 0;
  return Math.round(content.length / 4);
}

function getSectionAliases(sectionName) {
  return {
    PREFLIGHT: ['PREFLIGHT', 'Task Flow'],
    HARDRULES: ['HARDRULES', 'Must'],
    GATES: ['GATES', 'Task Flow', 'Output Expectations'],
    MEMORY: ['Memory Behavior'],
    VERSION: ['Version'],
    ERROR_CLASS: ['Error Classification']
  }[sectionName] || [sectionName];
}

function readLegacySection(lines, sectionName) {
  const header = new RegExp(`^# === SECTION: ${sectionName} ===$`);
  const anySection = /^# === SECTION: \w+ ===/;
  let inSection = false;
  const content = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (header.test(trimmed)) {
      inSection = true;
      continue;
    }
    if (!inSection) {
      continue;
    }
    if (anySection.test(trimmed)) {
      break;
    }
    if (trimmed.length > 0) {
      content.push(trimmed);
    }
  }
  return content;
}

function readSkeletonSection(lines, aliases) {
  const anyNewSection = /^##\s+.+$/;
  for (const alias of aliases) {
    const header = new RegExp(`^##\\s+${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
    let inSection = false;
    const content = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (header.test(trimmed)) {
        inSection = true;
        continue;
      }
      if (!inSection) {
        continue;
      }
      if (anyNewSection.test(trimmed)) {
        break;
      }
      if (trimmed.length > 0) {
        content.push(trimmed);
      }
    }
    if (content.length > 0) {
      return content;
    }
  }
  return [];
}

function readInlineSection(lines, sectionName) {
  const pattern = sectionName === 'MEMORY'
    ? /^(?:[-*]\s+)?Memory:\s+/i
    : /^(?:[-*]\s+)?Version:\s+/i;
  return lines.map(line => line.trim()).filter(line => pattern.test(line));
}

function getSectionContent(body, sectionName) {
  if (!body) return [];
  const lines = body.split('\n');
  const legacyContent = readLegacySection(lines, sectionName);
  if (legacyContent.length > 0) {
    return legacyContent;
  }
  const skeletonContent = readSkeletonSection(lines, getSectionAliases(sectionName));
  if (skeletonContent.length > 0) {
    return skeletonContent;
  }
  if (sectionName === 'MEMORY' || sectionName === 'VERSION') {
    return readInlineSection(lines, sectionName);
  }
  return [];
}

function validateRequiredFrontmatter(fm, tier, errors) {
  for (const field of REQUIRED_FM_FIELDS) {
    if (fm[field] === undefined || fm[field] === null || fm[field] === '') {
      errors.push(`Required field "${field}" is missing or empty`);
    }
  }
  if (CONDITIONAL_FM_FIELDS.memory.required.includes(tier) && !fm.memory) {
    errors.push(`Field "memory" is required for tier "${tier}"`);
  }
}

function validateCanonicalFrontmatterKeys(fm, errors) {
  for (const key of Object.keys(fm)) {
    if (!ALL_CANONICAL_FM_FIELDS.includes(key)) {
      errors.push(`Extra non-canonical field "${key}" found`);
    }
  }
}

function validateNameField(fm, agentName, errors) {
  if (fm.name !== undefined && fm.name !== agentName) {
    errors.push(`name "${fm.name}" does not match agent "${agentName}"`);
  }
}

function validateDescriptionField(fm, errors) {
  if (fm.description === undefined) {
    return;
  }
  if (typeof fm.description !== 'string') {
    errors.push('description must be a string');
    return;
  }
  if (fm.description.length < 50 || fm.description.length > 2500) {
    errors.push(`description length ${fm.description.length} out of range [50,2500]`);
  }
}

function validateModelField(fm, tier, errors, warnings) {
  if (fm.model === undefined) {
    return;
  }
  const expected = TIER_MODEL[tier];
  if (!expected) {
    warnings.push(`Unknown tier "${tier}" - cannot validate model`);
    return;
  }
  if (fm.model !== expected) {
    errors.push(`model "${fm.model}" expected "${expected}" for tier "${tier}"`);
  }
}

function validateColorField(fm, tier, errors) {
  if (fm.color === undefined) {
    return;
  }
  const expected = TIER_COLOR[tier];
  if (expected && fm.color !== expected) {
    errors.push(`color "${fm.color}" expected "${expected}"`);
  }
}

function validateBackgroundField(fm, tier, errors) {
  if (fm.background === undefined) {
    return;
  }
  if (typeof fm.background !== 'boolean') {
    errors.push(`background must be boolean, got ${typeof fm.background}`);
    return;
  }
  const expected = TIER_BACKGROUND[tier];
  if (expected !== undefined && fm.background !== expected) {
    errors.push(`background ${fm.background} expected ${expected} for tier "${tier}"`);
  }
}

function validateTierAlignedFrontmatter(fm, tier, agentName, errors, warnings) {
  validateNameField(fm, agentName, errors);
  validateDescriptionField(fm, errors);
  validateModelField(fm, tier, errors, warnings);
  validateColorField(fm, tier, errors);
  validateBackgroundField(fm, tier, errors);
}

function validateToolsField(fm, errors) {
  if (fm.tools === undefined) {
    return;
  }
  if (!Array.isArray(fm.tools)) {
    errors.push('tools must be an array');
    return;
  }
  for (const tool of fm.tools) {
    if (!VALID_TOOLS.includes(tool)) {
      errors.push(`Invalid tool "${tool}"`);
    }
  }
}

function validateSkillsField(fm, errors, warnings) {
  if (fm.skills === undefined) {
    return;
  }
  if (!Array.isArray(fm.skills)) {
    errors.push('skills must be an array');
  } else if (fm.skills.length === 0) {
    warnings.push('skills array is empty');
  }
}

function validateFrontmatter(fm, tier, agentName) {
  const errors = [];
  const warnings = [];
  if (!fm) return { valid: false, errors: ['Frontmatter missing or unparseable'], warnings: [] };
  validateRequiredFrontmatter(fm, tier, errors);
  validateCanonicalFrontmatterKeys(fm, errors);
  validateTierAlignedFrontmatter(fm, tier, agentName, errors, warnings);
  validateToolsField(fm, errors);
  validateSkillsField(fm, errors, warnings);

  return { valid: errors.length === 0, errors, warnings };
}

function validateSections(body, tier, agentName) {
  const format = detectFormat(body);

  if (format === 'legacy') {
    const required = SECTION_OVERRIDES[agentName] || REQUIRED_SECTIONS[tier] || [];
    const found = extractSections(body);
    const counts = {};
    for (const s of found) counts[s] = (counts[s] || 0) + 1;
    const duplicates = Object.keys(counts).filter(s => counts[s] > 1);
    const foundSet = new Set(found);
    const missing = required.filter(s => !foundSet.has(s));
    const empty = found.filter(s => getSectionContent(body, s).length < 3);
    return { valid: missing.length === 0, found, missing, duplicates, empty, format };
  }

  // New skeleton format (mais-agent-studio template)
  const required = NEW_REQUIRED_SECTIONS[tier] || NEW_REQUIRED_SECTIONS.emerald;
  const found = extractNewSections(body);
  const foundSet = new Set(found);
  const missing = required.filter(s => !foundSet.has(s));
  return { valid: missing.length === 0, found, missing, duplicates: [], empty: [], format };
}

function validateTokenBudget(content, tier) {
  const actual = countBodyTokens(content);
  const budget  = TOKEN_BUDGETS[tier]    || TOKEN_BUDGETS.emerald;
  const hardLim = TOKEN_HARD_BLOCK[tier] || TOKEN_HARD_BLOCK.emerald;
  const blocked = actual < hardLim.min || actual > hardLim.max;
  const valid   = actual >= budget.min && actual <= budget.max;
  const softMin = Math.round(budget.min * (1 - TOKEN_SOFT_WARN));
  const softMax = Math.round(budget.max * (1 + TOKEN_SOFT_WARN));
  const withinTolerance = actual >= softMin && actual <= softMax;
  const delta   = actual - Math.round((budget.min + budget.max) / 2);
  const percent = Math.round((Math.abs(delta) / ((budget.max - budget.min) / 2)) * 100);
  return { valid, blocked, withinTolerance, actual, budgetMin: budget.min, budgetMax: budget.max, delta, percent };
}

function validateLOCBudget(actualLOC, tier) {
  const budget = LOC_BUDGETS[tier] || 160;
  const delta = actualLOC - budget;
  const percent = delta / budget;
  const withinTolerance = delta <= 0 || percent <= LOC_TOLERANCE;
  return { valid: delta <= 0, delta, percent: Math.round(percent * 100), withinTolerance, budget, actual: actualLOC };
}

function validateHierarchy(agentName, metadata) {
  const errors = [];
  const entry = metadata[agentName];
  if (!entry) return { parentOk: false, childrenOk: false, errors: [`Agent "${agentName}" not in metadata`] };

  let parentOk = false;
  if (agentName === 'mais_cto') {
    parentOk = entry.parent === 'null' || entry.parent === null;
    if (!parentOk) errors.push(`mais_cto parent should be "null", got "${entry.parent}"`);
  } else {
    const p = entry.parent;
    if (!p || !metadata[p]) errors.push(`Parent "${p}" not in metadata`);
    else parentOk = true;
  }

  let childrenOk = true;
  for (const child of (entry.children || [])) {
    if (!metadata[child]) { errors.push(`Child "${child}" not in metadata`); childrenOk = false; }
  }

  return { parentOk, childrenOk, errors };
}

function validateSkills(skills, skillsIndex) {
  const validIds = new Set();
  if (skillsIndex && Array.isArray(skillsIndex.skills)) {
    for (const s of skillsIndex.skills) {
      if (s.id) validIds.add(s.id);
      if (s.name) validIds.add(s.name);
    }
  }
  const invalid = (skills || []).filter(s => !validIds.has(s));
  return { valid: invalid.length === 0, invalid };
}

function validateCrossSourceConsistency(agentName, metadata, agentsIdx) {
  const meta = metadata[agentName];
  if (!meta) return { consistent: false, mismatches: [`Agent "${agentName}" not in metadata`] };
  const agentsList = (agentsIdx && Array.isArray(agentsIdx.agents)) ? agentsIdx.agents : [];
  const idx = agentsList.find(a => a.name === agentName);
  if (!idx) return { consistent: false, mismatches: [`Agent "${agentName}" not in agents.json`] };
  const mismatches = [];
  if (meta.tier !== idx.tier) mismatches.push(`tier: metadata="${meta.tier}" agents.json="${idx.tier}"`);
  if (meta.parent !== idx.parent) mismatches.push(`parent: metadata="${meta.parent}" agents.json="${idx.parent}"`);
  if (meta.domain !== idx.domain) mismatches.push(`domain: metadata="${meta.domain}" agents.json="${idx.domain}"`);
  return { consistent: mismatches.length === 0, mismatches };
}

function validateVersionSection(body, tier, agentName, metadata) {
  if (detectFormat(body) === 'new') return { valid: true, skipped: true };
  const normalizedTier = typeof tier === 'string' ? tier.toLowerCase() : detectTier(agentName);
  const content = getSectionContent(body, 'VERSION').join(' ').toLowerCase();
  const meta = metadata[agentName] || {};
  const codename = (meta.codename || '').toLowerCase();
  const model = (TIER_MODEL[normalizedTier] || '').toLowerCase();
  const hasVersionContent = content.length > 0;
  const hasTier = hasVersionContent && content.includes(normalizedTier);
  const hasCodename = codename ? content.includes(codename) : false;
  const hasModel = model ? content.includes(model) : false;
  const hasAgentName = hasVersionContent && content.includes(agentName.toLowerCase());
  const valid = hasVersionContent && hasTier && hasAgentName && hasModel;
  let reason = null;
  if (!hasVersionContent) reason = 'missing VERSION/Version content';
  else if (!hasTier) reason = 'tier missing';
  else if (!hasAgentName) reason = 'agent name missing';
  else if (!hasModel) reason = 'model missing';
  else if (codename && !hasCodename) reason = 'codename missing';
  return { valid, hasTier, hasCodename, hasModel, hasAgentName, reason };
}

function checkPreflightProtocol(body, tier) {
  const content = getSectionContent(body, 'PREFLIGHT').join('\n');
  const isFullTier = tier === 'challenger' || tier === 'master';
  const stepsRequired = isFullTier ? 6 : (tier === 'diamond' ? 5 : 3);
  const level = isFullTier ? 'FULL' : (tier === 'diamond' ? 'STANDARD' : 'MINIMAL');

  const stepMatches = new Set((content.match(/STEP-\d+/g) || []));
  let stepsFound;
  if (stepMatches.size > 0) {
    stepsFound = stepMatches.size;
  } else {
    const dotNumberMatches = (content.match(/^\d+\./gm) || []).map(s => s.slice(0, -1));
    const parenNumberMatches = (content.match(/\(\d+\)/g) || []).map(s => s.slice(1, -1));
    const uniqueNumbers = new Set([...dotNumberMatches, ...parenNumberMatches]);
    stepsFound = uniqueNumbers.size;
  }

  return { level, stepsFound, stepsRequired, complete: stepsFound >= stepsRequired };
}

function checkOutputFormatContract(body, tier) {
  const map = { challenger: ['session_id'], master: ['domain-health'], diamond: ['gate_results', 'gates'], emerald: ['error_type'] };
  const keywords = map[tier] || [];
  const bodyLower = (body || '').toLowerCase();
  const found = keywords.filter(k => bodyLower.includes(k.toLowerCase()));
  const missing = keywords.filter(k => !bodyLower.includes(k.toLowerCase()));
  const present = tier === 'diamond' ? found.length > 0 : (missing.length === 0 && keywords.length > 0);
  return { present, fields: found, missing };
}

function checkMemorySaveProtocol(body, tier) {
  const content = [
    ...getSectionContent(body, 'MEMORY'),
    ...getSectionContent(body, 'Context Discipline')
  ].join('\n').toLowerCase();
  const patterns = {
    challenger: ['agent-heartbeat.jsonl', 'memory-bank-writer'],
    master:     ['agent-heartbeat.jsonl', 'memory-bank-writer'],
    diamond:    ['agent-heartbeat.jsonl'],
    emerald:    ['agent-heartbeat.jsonl']
  }[tier] || ['agent-heartbeat.jsonl'];
  const found = patterns.filter(p => content.includes(p));
  const missing = patterns.filter(p => !content.includes(p));
  return { present: content.length > 0 && found.length > 0, tierFields: found, missing };
}

function checkErrorClassification(body, tier) {
  if (tier !== 'emerald') return { required: false, present: false, types: [] };
  const content = getSectionContent(body, 'ERROR_CLASS').join('\n');
  const types = ['SYNTAX', 'LOGIC', 'SCOPE', 'AMBIGUITY', 'UNKNOWN'].filter(t => content.includes(t));
  return { required: true, present: types.length === 5, types };
}

function checkDiamondGates(body, tier) {
  if (tier !== 'diamond') return { required: false, present: false, stages: [] };
  const content = getSectionContent(body, 'GATES').join('\n').toLowerCase();
  const stagePatterns = ['pre-impl', 'post-impl', 'pre-report', 'gate-1', 'gate-2', 'gate-3',
    'pre-research', 'post-research', 'go/no-go', 'pre-', 'post-'];
  const stages = stagePatterns.filter(p => content.includes(p));
  const hasPrePhase = content.includes('pre-');
  const hasPostPhase = content.includes('post-') || content.includes('gate-');
  return { required: true, present: stages.length >= 2 && (hasPrePhase || hasPostPhase), stages };
}

function checkHardRulesDomain(body, domain, antiPatterns) {
  const content = getSectionContent(body, 'HARDRULES').join('\n');
  const codes = antiPatterns || DOMAIN_AP_CODES[domain] || [];
  const referenced = codes.filter(c => content.includes(c));
  const missing = codes.filter(c => !content.includes(c));
  return { referenced, missing };
}

function checkHeartbeatFormat(body, agentName) {
  const content = [
    ...getSectionContent(body, 'MEMORY'),
    ...getSectionContent(body, 'Context Discipline')
  ].join('\n');
  const present = /heartbeat|echo.*\{|agent-heartbeat/i.test(content);
  if (!present) return { present: false, validJson: false, hasRequiredFields: false };
  const m = content.match(/\{[^}]+\}/);
  let validJson = false;
  let hasRequiredFields = content.includes('"agent"') && content.includes('"timestamp"');
  if (m) {
    try { const p = JSON.parse(m[0]); validJson = true; hasRequiredFields = p.agent !== undefined || p.timestamp !== undefined; }
    catch (e) { validJson = false; }
  }
  return { present: true, validJson, hasRequiredFields };
}

function checkLintGatePresence(body, tier) {
  const required = tier === 'diamond' || tier === 'emerald';
  const b = (body || '').toLowerCase();
  const present = b.includes('lint gate') || b.includes('eslint') || b.includes('lint:') || b.includes('lint clean');
  return { required, present };
}

function checkPeerReviewRole(body, agentName) {
  const isReviewer = agentName.includes('worker_two');
  if (!isReviewer) return { isReviewer: false, mentionsTarget: false, correct: true };
  const b = (body || '').toLowerCase();
  const mentionsTarget = b.includes('worker_one') || (b.includes('peer review') || (b.includes('review') && b.includes('worker')));
  return { isReviewer, mentionsTarget, correct: mentionsTarget };
}

function checkEscalationTarget(body, agentName, metadata) {
  const entry = metadata[agentName];
  if (!entry) return { mentions: false, targetCorrect: false, errors: [`Agent "${agentName}" not in metadata`] };
  const parent = entry.parent;
  if (!parent || parent === 'null') return { mentions: true, targetCorrect: true, errors: [] };
  const mentions = (body || '').toLowerCase().includes(parent.toLowerCase());
  return { mentions, targetCorrect: mentions, errors: [] };
}

function scoreDescriptionQuality(description) {
  const desc = description || '';
  const triggers = /MUST BE USED/i.test(desc);
  const doNotUse = /Do NOT use for/i.test(desc);
  const hasCaps = /CAPABILITIES/i.test(desc);
  const delegate = /DELEGATE Always/i.test(desc);
  const words = desc.split(/\s+/);
  const capsWords = words.filter(w => /^[A-Z]{2,}$/.test(w) && !['MUST', 'NOT', 'CAPABILITIES', 'DELEGATE', 'ALWAYS', 'USE', 'DO', 'BE', 'USED', 'FOR', 'ONLY', 'WHEN', 'IF', 'AND', 'OR'].includes(w));
  const caps = words.length > 0 ? (capsWords.length / words.length) < 0.30 : true;
  let score = 0;
  if (triggers) score += 20;
  if (doNotUse) score += 20;
  if (hasCaps) score += 20;
  if (delegate) score += 20;
  if (caps) score += 10;
  if (desc.length >= 150 && desc.length <= 2500) score += 10;
  return { score: Math.min(100, score), triggers, doNotUse, caps, delegate };
}

function scoreSpecializationDepth(body, domain) {
  const keywords = DOMAIN_KEYWORDS[domain] || DOMAIN_KEYWORDS['back'];
  const b = (body || '').toLowerCase();
  let found = 0;
  for (const kw of keywords) if (b.includes(kw.toLowerCase())) found++;
  const minRequired = Math.min(5, keywords.length);
  const score = Math.min(100, Math.round((found / minRequired) * 100));
  return { score, keywordsFound: found, density: Math.round(keywords.length > 0 ? found / keywords.length * 100 : 0) / 100 };
}

function checkCrossReferences(body, agentsDir) {
  if (!body) return { total: 0, valid: 0, broken: [] };
  const fs = require('fs');
  const path = require('path');
  const unique = [...new Set(body.match(/mais_\w+/g) || [])];
  const broken = unique.filter(ref => !fs.existsSync(path.join(agentsDir, `${ref}.md`)));
  return { total: unique.length, valid: unique.length - broken.length, broken };
}

function scoreAntiPatternCoverage(body, domain) {
  const codes = DOMAIN_AP_CODES[domain] || [];
  if (codes.length === 0) return { score: 50, found: [], missing: [] };
  const found = codes.filter(c => body && body.includes(c));
  const missing = codes.filter(c => !body || !body.includes(c));
  return { score: Math.round((found.length / codes.length) * 100), found, missing };
}

function checkSpanishSectionRegression(body) {
  const found = SPANISH_SECTION_NAMES.filter(n => body && new RegExp(`# === SECTION: ${n} ===`).test(body));
  return { clean: found.length === 0, found };
}

function validateCodenameConsistency(body, metadata, agentName) {
  const meta = metadata[agentName] || {};
  const metaCodename = meta.codename || null;
  const vContent = getSectionContent(body, 'VERSION').join(' ');
  const bodyCodename = (metaCodename && vContent.toLowerCase().includes(metaCodename.toLowerCase())) ? metaCodename : null;
  return { match: metaCodename !== null && bodyCodename !== null, bodyCodename, metaCodename };
}

function detectRegression(currentScores, baselineScores) {
  const baselineMap = {};
  for (const b of (baselineScores || [])) baselineMap[b.agent] = b.total;
  const regressions = [], improvements = [], stable = [];
  for (const cur of (currentScores || [])) {
    const baseline = baselineMap[cur.agent];
    if (baseline === undefined) { stable.push({ agent: cur.agent, current: cur.total, baseline: null, delta: null }); continue; }
    const delta = cur.total - baseline;
    const entry = { agent: cur.agent, current: cur.total, baseline, delta };
    if (delta < -10) regressions.push(entry);
    else if (delta > 5) improvements.push(entry);
    else stable.push(entry);
  }
  return { regressions, improvements, stable };
}

function aggregateByTier(scores, metadata) {
  const groups = { challenger: [], master: [], diamond: [], emerald: [] };
  for (const s of (scores || [])) {
    const tier = metadata[s.agent] ? metadata[s.agent].tier : null;
    if (tier && groups[tier]) groups[tier].push(s.total);
  }
  const result = {};
  for (const [tier, totals] of Object.entries(groups)) {
    const avg = totals.length > 0 ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0;
    result[tier] = { avg, count: totals.length };
  }
  return result;
}

function aggregateByDomain(scores, metadata) {
  const groups = {};
  for (const s of (scores || [])) {
    const domain = metadata[s.agent] ? metadata[s.agent].domain : 'unknown';
    if (!groups[domain]) groups[domain] = [];
    groups[domain].push(s.total);
  }
  const result = {};
  for (const [domain, totals] of Object.entries(groups)) {
    const avg = totals.length > 0 ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0;
    result[domain] = { avg, count: totals.length };
  }
  return result;
}

module.exports = {
  normalizeFrontmatter, extractSections, extractNewSections, countBodyLines, countBodyTokens,
  getSectionContent,
  detectFormat,
  validateFrontmatter, validateSections, validateTokenBudget, validateLOCBudget,
  validateHierarchy, validateSkills, validateCrossSourceConsistency,
  validateVersionSection,
  checkPreflightProtocol, checkOutputFormatContract, checkMemorySaveProtocol,
  checkErrorClassification, checkDiamondGates, checkHardRulesDomain,
  checkHeartbeatFormat, checkLintGatePresence, checkPeerReviewRole,
  checkEscalationTarget,
  scoreDescriptionQuality, scoreSpecializationDepth, checkCrossReferences,
  scoreAntiPatternCoverage, checkSpanishSectionRegression, validateCodenameConsistency,
  computeDimensionScores, computeGrade, classifyAgent, detectRegression, aggregateByTier, aggregateByDomain,
  REQUIRED_FM_FIELDS, ALL_CANONICAL_FM_FIELDS, VALID_TOOLS, REQUIRED_SECTIONS, NEW_REQUIRED_SECTIONS,
  SECTION_OVERRIDES, TIER_MODEL, TIER_COLOR, TIER_BACKGROUND,
  TOKEN_BUDGETS, TOKEN_SOFT_WARN, TOKEN_HARD_BLOCK,
  LOC_BUDGETS, SCORING_WEIGHTS, GRADE_THRESHOLDS,
  CLASSIFICATION_THRESHOLDS, SPANISH_SECTION_NAMES, CONDITIONAL_FM_FIELDS,
  detectTier, isSkillScopedAgent, SKILL_SCOPED_AGENT_PREFIXES, PHASE3_WEIGHTS, ALL_PHASE3_DIMENSIONS, TIER_ACTIVE_DIMENSIONS
};
