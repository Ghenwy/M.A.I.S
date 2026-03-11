'use strict';
// @owner mais_back_one | @module agent-eval-lib | @domain hardening
// Pure functions library for MAIS+ Agent Evaluation. No I/O. ASCII 7-bit output only.

const REQUIRED_FM_FIELDS = ['name', 'description', 'model', 'color', 'background', 'tools', 'skills'];

const CONDITIONAL_FM_FIELDS = {
  memory: { required: ['challenger', 'master'], optional: ['diamond', 'emerald'] }
};

const ALL_CANONICAL_FM_FIELDS = ['name', 'description', 'model', 'color', 'memory', 'background', 'tools', 'skills'];

const VALID_TOOLS = ['Read', 'Edit', 'Write', 'Grep', 'Glob', 'Bash', 'WebFetch', 'WebSearch'];

const REQUIRED_SECTIONS = {
  challenger: ['ROLE', 'PREFLIGHT', 'HARDRULES', 'ROUTES', 'ORCHESTRATION', 'SPECIALIZATION',
    'VALIDATION', 'DOD', 'MEMORY', 'CONTEXT_BUDGET', 'AUDIT_TRAIL', 'VERSION'],
  master: ['ROLE', 'PREFLIGHT', 'HARDRULES', 'ROUTES', 'ORCHESTRATION', 'SPECIALIZATION',
    'VALIDATION', 'ANTIPATTERNS', 'DOD', 'MEMORY', 'VERSION'],
  diamond: ['ROLE', 'PREFLIGHT', 'HARDRULES', 'ROUTES', 'ORCHESTRATION', 'EXECUTION', 'GATES',
    'VALIDATION', 'DOD', 'MEMORY', 'VERSION'],
  emerald: ['ROLE', 'PREFLIGHT', 'HARDRULES', 'ROUTES', 'EXECUTION', 'VALIDATION', 'DOD',
    'QUALITY_GATES', 'ERROR_CLASS', 'MEMORY', 'VERSION']
};

const SECTION_OVERRIDES = {
  mais_researcher: ['ROLE', 'PREFLIGHT', 'HARDRULES', 'ROUTES', 'EXECUTION', 'GATES',
    'VALIDATION', 'DOD', 'MEMORY', 'VERSION']
};

// New skeleton-format sections (mais-agent-studio template). Source: skeleton.md
const NEW_REQUIRED_SECTIONS = {
  challenger: ['Goal', 'Priorities', 'Operating Principles', 'Must', 'Must Not', 'Task Flow',
    'Definition of Done', 'Escalation', 'Output Expectations', 'Context Discipline',
    'Execution Modes', 'Delegation Rules', 'Risk Framework', 'Memory Behavior'],
  master: ['Goal', 'Priorities', 'Operating Principles', 'Must', 'Must Not', 'Task Flow',
    'Definition of Done', 'Escalation', 'Output Expectations', 'Context Discipline',
    'Execution Modes', 'Delegation Rules', 'Risk Framework', 'Memory Behavior'],
  diamond: ['Goal', 'Priorities', 'Operating Principles', 'Must', 'Must Not', 'Task Flow',
    'Definition of Done', 'Escalation', 'Output Expectations', 'Context Discipline'],
  emerald: ['Goal', 'Priorities', 'Must', 'Must Not', 'Task Flow',
    'Definition of Done', 'Escalation', 'Output Expectations', 'Context Discipline']
};

const TIER_MODEL = { challenger: 'opus', master: 'opus', diamond: 'sonnet', emerald: 'haiku' };
const TIER_COLOR = { challenger: 'red', master: 'purple', diamond: 'blue', emerald: 'green' };
const TIER_BACKGROUND = { challenger: false, master: false, diamond: false, emerald: true };
// TOKEN_BUDGETS: estimated tokens = Math.round(chars / 4). Source: decision-matrix.md
const TOKEN_BUDGETS = {
  challenger: { min: 1300, max: 1500 },
  master:     { min: 1100, max: 1350 },
  diamond:    { min: 1100, max: 1300 },
  emerald:    { min: 950,  max: 1100 }
};
const TOKEN_SOFT_WARN = 0.10; // +/- 10% of range triggers soft warn
const TOKEN_HARD_BLOCK = {    // absolute hard limits -- block write beyond these
  challenger: { min: 1300, max: 1550 },
  master:     { min: 1050, max: 1450 },
  diamond:    { min: 1050, max: 1400 },
  emerald:    { min: 850,  max: 1200 }
};
// Deprecated: kept for backward compatibility. Use TOKEN_BUDGETS.
const LOC_BUDGETS   = { challenger: 200, master: 180, diamond: 160, emerald: 130 };
const LOC_TOLERANCE = 0.10;
const SCORING_WEIGHTS = { sc: 0.30, cq: 0.25, td: 0.25, op: 0.20 };
const PHASE3_WEIGHTS = {
  emerald:    { BF: 0.25, SD: 0.25, TE: 0.15, TX: 0.10, OQ: 0.15, EH: 0.05, AP: 0.05, DQ: 0, RA: 0, CO: 0 },
  diamond:    { BF: 0.25, SD: 0.20, TE: 0.10, TX: 0,    OQ: 0.25, EH: 0.10, AP: 0.10, DQ: 0, RA: 0, CO: 0 },
  master:     { BF: 0.15, SD: 0.20, TE: 0.05, TX: 0,    OQ: 0.15, EH: 0.05, AP: 0.10, DQ: 0.25, RA: 0.05, CO: 0 },
  challenger: { BF: 0.10, SD: 0.15, TE: 0,    TX: 0,    OQ: 0.10, EH: 0.05, AP: 0.10, DQ: 0.20, RA: 0.15, CO: 0.15 }
};

const ALL_PHASE3_DIMENSIONS = ['BF','SD','TE','TX','OQ','EH','AP','DQ','RA','CO'];

const TIER_ACTIVE_DIMENSIONS = {
  emerald:    ['BF','SD','TE','TX','OQ','EH','AP'],
  diamond:    ['BF','SD','TE','OQ','EH','AP'],
  master:     ['BF','SD','TE','OQ','EH','AP','DQ','RA'],
  challenger: ['BF','SD','OQ','EH','AP','DQ','RA','CO']
};
// Anti-inflation thresholds — aligned with mais-agent-studio grading-system.md
const GRADE_THRESHOLDS = { 'S+': 95, S: 88, A: 78, B: 65, C: 50, D: 0 };
const CLASSIFICATION_THRESHOLDS = { ENTERPRISE: 90, PROFESSIONAL: 75 };
const SPANISH_SECTION_NAMES = ['ROL', 'RUTAS', 'ORQUESTACION', 'EJECUCION', 'ESPECIALIZACION', 'VALIDACION', 'ANTIPATRONES'];

const DOMAIN_AP_CODES = {
  back: ['AP-BACK-001', 'AP-BACK-002', 'AP-BACK-003', 'AP-BACK-004'],
  front: ['AP-FRONT-001', 'AP-FRONT-002', 'AP-FRONT-003'],
  qa: ['AP-QA-001', 'AP-QA-002', 'AP-QA-003'],
  security: ['AP-SEC-001', 'AP-SEC-002']
};

const DOMAIN_KEYWORDS = {
  back: ['endpoint', 'middleware', 'ORM', 'query', 'API', 'database', 'migration', 'JWT', 'auth'],
  front: ['React', 'component', 'hook', 'state', 'render', 'DOM', 'CSS', 'bundle', 'SSR'],
  qa: ['test', 'coverage', 'E2E', 'Playwright', 'assertion', 'mock', 'flaky', 'BDD', 'ATDD'],
  security: ['OWASP', 'CVE', 'injection', 'XSS', 'CSRF', 'secrets', 'audit', 'pentest'],
  ops_docs: ['runbook', 'SLO', 'SLI', 'deployment', 'incident', 'rollback', 'changelog'],
  styles: ['token', 'brandbook', 'WCAG', 'contrast', 'Tailwind', 'CSS', 'dark mode'],
  tech_excell: ['CCN', 'LOC', 'complexity', 'ADR', 'TypeScript', 'any', 'refactor', 'debt'],
  research: ['research', 'citation', 'source', 'evidence', 'confidence', 'analysis'],
  'cross-domain': ['orchestration', 'dispatch', 'coordination', 'cross-domain', 'authority']
};

// --- TIER DETECTION ---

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

// --- FRONTMATTER NORMALIZATION ---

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

// --- BODY PARSING HELPERS ---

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

// Returns 'legacy' if body contains === SECTION: markers, otherwise 'new' (skeleton format).
function detectFormat(body) {
  if (!body) return 'unknown';
  return /=== SECTION:/.test(body) ? 'legacy' : 'new';
}

// Extract ## heading names from skeleton-format agent body.
function extractNewSections(body) {
  if (!body) return [];
  const sections = [];
  for (const line of body.split('\n')) {
    const m = line.match(/^##\s+(.+)$/);
    if (m) sections.push(m[1].trim());
  }
  return sections;
}

// Estimate token count from full file content. Formula: chars / 4.
function countBodyTokens(content) {
  if (!content) return 0;
  return Math.round(content.length / 4);
}

function getSectionContent(body, sectionName) {
  if (!body) return [];
  const lines = body.split('\n');
  const header = new RegExp(`^# === SECTION: ${sectionName} ===$`);
  const anySection = /^# === SECTION: \w+ ===/;
  let inSection = false;
  const content = [];
  for (const line of lines) {
    const t = line.trim();
    if (header.test(t)) { inSection = true; continue; }
    if (inSection) {
      if (anySection.test(t)) break;
      if (t.length > 0) content.push(t);
    }
  }
  return content;
}

// --- VALIDATION ---

function validateFrontmatter(fm, tier, agentName) {
  const errors = [];
  const warnings = [];
  if (!fm) return { valid: false, errors: ['Frontmatter missing or unparseable'], warnings: [] };

  for (const field of REQUIRED_FM_FIELDS) {
    if (fm[field] === undefined || fm[field] === null || fm[field] === '') {
      errors.push(`Required field "${field}" is missing or empty`);
    }
  }

  if (CONDITIONAL_FM_FIELDS.memory.required.includes(tier) && !fm.memory) {
    errors.push(`Field "memory" is required for tier "${tier}"`);
  }

  for (const key of Object.keys(fm)) {
    if (!ALL_CANONICAL_FM_FIELDS.includes(key)) errors.push(`Extra non-canonical field "${key}" found`);
  }

  if (fm.name !== undefined && fm.name !== agentName) {
    errors.push(`name "${fm.name}" does not match agent "${agentName}"`);
  }

  if (fm.description !== undefined) {
    if (typeof fm.description !== 'string') errors.push('description must be a string');
    else if (fm.description.length < 50 || fm.description.length > 2500) {
      errors.push(`description length ${fm.description.length} out of range [50,2500]`);
    }
  }

  if (fm.model !== undefined) {
    const expected = TIER_MODEL[tier];
    if (!expected) warnings.push(`Unknown tier "${tier}" - cannot validate model`);
    else if (fm.model !== expected) errors.push(`model "${fm.model}" expected "${expected}" for tier "${tier}"`);
  }

  if (fm.color !== undefined) {
    const expected = TIER_COLOR[tier];
    if (expected && fm.color !== expected) errors.push(`color "${fm.color}" expected "${expected}"`);
  }

  if (fm.background !== undefined) {
    if (typeof fm.background !== 'boolean') errors.push(`background must be boolean, got ${typeof fm.background}`);
    else {
      const expected = TIER_BACKGROUND[tier];
      if (expected !== undefined && fm.background !== expected) {
        errors.push(`background ${fm.background} expected ${expected} for tier "${tier}"`);
      }
    }
  }

  if (fm.tools !== undefined) {
    if (!Array.isArray(fm.tools)) errors.push('tools must be an array');
    else for (const t of fm.tools) if (!VALID_TOOLS.includes(t)) errors.push(`Invalid tool "${t}"`);
  }

  if (fm.skills !== undefined) {
    if (!Array.isArray(fm.skills)) errors.push('skills must be an array');
    else if (fm.skills.length === 0) warnings.push('skills array is empty');
  }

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

// Token-based budget validation. content = full file text (frontmatter + body).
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

// Deprecated: use validateTokenBudget. Kept for backward compatibility.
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
  const content = getSectionContent(body, 'VERSION').join(' ').toLowerCase();
  const meta = metadata[agentName] || {};
  const codename = (meta.codename || '').toLowerCase();
  const model = (TIER_MODEL[tier] || '').toLowerCase();
  const hasTier = content.includes(tier.toLowerCase());
  const hasCodename = codename ? content.includes(codename) : false;
  const hasModel = model ? content.includes(model) : false;
  const hasAgentName = content.includes(agentName.toLowerCase());
  return { valid: hasTier && hasAgentName, hasTier, hasCodename, hasModel, hasAgentName };
}

// --- CONTRACT COMPLIANCE ---

function checkPreflightProtocol(body, tier) {
  const content = getSectionContent(body, 'PREFLIGHT').join('\n');
  const isFullTier = tier === 'challenger' || tier === 'master';
  const stepsRequired = isFullTier ? 6 : (tier === 'diamond' ? 5 : 3);
  const level = isFullTier ? 'FULL' : (tier === 'diamond' ? 'STANDARD' : 'MINIMAL');

  // challenger/master/diamond use STEP-N notation
  const stepMatches = new Set((content.match(/STEP-\d+/g) || []));
  let stepsFound;
  if (stepMatches.size > 0) {
    stepsFound = stepMatches.size;
  } else {
    // emerald: MINIMAL protocol uses (N) numbered items — count unique numbers
    const numberedMatches = (content.match(/\(\d+\)/g) || []);
    const uniqueNumbers = new Set(numberedMatches.map(s => s.slice(1, -1)));
    stepsFound = uniqueNumbers.size;
  }

  return { level, stepsFound, stepsRequired, complete: stepsFound >= stepsRequired };
}

function checkOutputFormatContract(body, tier) {
  // masters use 'domain-health' (with dash) in their MEMORY section
  const map = { challenger: ['session_id'], master: ['domain-health'], diamond: ['gate_results', 'gates'], emerald: ['error_type'] };
  const keywords = map[tier] || [];
  const bodyLower = (body || '').toLowerCase();
  const found = keywords.filter(k => bodyLower.includes(k.toLowerCase()));
  const missing = keywords.filter(k => !bodyLower.includes(k.toLowerCase()));
  const present = tier === 'diamond' ? found.length > 0 : (missing.length === 0 && keywords.length > 0);
  return { present, fields: found, missing };
}

function checkMemorySaveProtocol(body, tier) {
  const content = getSectionContent(body, 'MEMORY').join('\n').toLowerCase();
  // All agents write a heartbeat to agent-heartbeat.jsonl; masters also call memory-bank-writer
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
  // Accept standard stage names and also domain-specific variants (pre-research, post-research, etc.)
  const stagePatterns = ['pre-impl', 'post-impl', 'pre-report', 'gate-1', 'gate-2', 'gate-3',
    'pre-research', 'post-research', 'go/no-go', 'pre-', 'post-'];
  const stages = stagePatterns.filter(p => content.includes(p));
  // Require at least 2 distinct phase references (pre- + post- OR 2 named gates)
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
  const content = getSectionContent(body, 'MEMORY').join('\n');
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

// --- QUALITY SCORING ---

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

// --- DIMENSION SCORING ---

function computeDimensionScores(staticResult, contractResult, qualityResult) {
  const fm = staticResult.fm || {};
  const sections = staticResult.sections || {};
  const loc = staticResult.loc || {};
  const hierarchy = staticResult.hierarchy || {};
  const version = staticResult.version || {};
  const skills = staticResult.skills || {};
  const preflight = contractResult.preflight || {};
  const outputFormat = contractResult.outputFormat || {};
  const memoryProtocol = contractResult.memoryProtocol || {};
  const diamondGates = contractResult.diamondGates || {};
  const hardRules = contractResult.hardRules || {};
  const heartbeat = contractResult.heartbeat || {};
  const escalation = contractResult.escalation || {};
  const description = qualityResult.description || {};
  const specialization = qualityResult.specialization || {};
  const crossrefs = qualityResult.crossrefs || {};
  const antipatterns = qualityResult.antipatterns || {};

  // SC: Spec Compliance
  let sc = 0;
  sc += fm.valid ? 20 : Math.max(0, 20 - (fm.errors || []).length * 3);
  sc += sections.valid ? 25 : Math.max(0, 25 - (sections.missing || []).length * 2);
  sc += loc.valid ? 20 : (loc.withinTolerance ? 10 : 0);
  if (loc.blocked) sc = Math.max(0, sc - 20); // hard-block penalty
  // Format compliance: legacy format penalized -20 pts (migrate to skeleton format)
  if (sections.format === 'legacy') sc = Math.max(0, sc - 20);
  if (hierarchy.parentOk && hierarchy.childrenOk) sc += 15;
  if (preflight.complete) sc += 10;
  if (outputFormat.present) sc += 5;
  if (memoryProtocol.present) sc += 5;
  sc = Math.min(100, Math.max(0, sc));

  // CQ: Content Quality
  let cq = 0;
  cq += (description.score || 0) * 0.30;
  cq += (specialization.score || 0) * 0.30;
  cq += crossrefs.total === 0 ? 20 : ((crossrefs.valid / crossrefs.total) * 20);
  cq += (antipatterns.score || 0) * 0.20;
  cq = Math.min(100, Math.max(0, cq));

  // TD: Technical Depth
  let td = 0;
  td += preflight.complete ? 25 : (preflight.stepsRequired > 0 ? Math.round(((preflight.stepsFound || 0) / preflight.stepsRequired) * 25) : 0);
  td += diamondGates.required ? (diamondGates.present ? 20 : 0) : 10;
  td += Math.min(25, (hardRules.referenced || []).length * 5);
  if (heartbeat.present) td += 15;
  td += escalation.targetCorrect ? 15 : (escalation.mentions ? 7 : 0);
  td = Math.min(100, Math.max(0, td));

  // OP: Operationability
  let op = 0;
  if (version.valid) op += 10;
  op += Math.max(0, 15 - (fm.errors || []).filter(e => e.startsWith('Invalid tool')).length * 3);
  op += skills.valid ? 15 : Math.max(0, 15 - (skills.invalid || []).length * 3);
  if (memoryProtocol.present) op += 20;
  op += escalation.targetCorrect ? 20 : (escalation.mentions ? 10 : 0);
  op += heartbeat.hasRequiredFields ? 20 : (heartbeat.present ? 10 : 0);
  op = Math.min(100, Math.max(0, op));

  const total = Math.round(sc * SCORING_WEIGHTS.sc + cq * SCORING_WEIGHTS.cq + td * SCORING_WEIGHTS.td + op * SCORING_WEIGHTS.op);
  return { sc: Math.round(sc), cq: Math.round(cq), td: Math.round(td), op: Math.round(op), total };
}

function computeGrade(score) {
  if (score >= GRADE_THRESHOLDS['S+']) return 'S+';
  if (score >= GRADE_THRESHOLDS.S) return 'S';
  if (score >= GRADE_THRESHOLDS.A) return 'A';
  if (score >= GRADE_THRESHOLDS.B) return 'B';
  if (score >= GRADE_THRESHOLDS.C) return 'C';
  if (score >= GRADE_THRESHOLDS.D) return 'D';
  return 'CR';
}

function classifyAgent(score) {
  if (score >= CLASSIFICATION_THRESHOLDS.ENTERPRISE) return 'ENTERPRISE';
  if (score >= CLASSIFICATION_THRESHOLDS.PROFESSIONAL) return 'PROFESSIONAL';
  if (score >= 70) return 'AMATEUR';
  return 'CRITICAL';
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
  detectTier, PHASE3_WEIGHTS, ALL_PHASE3_DIMENSIONS, TIER_ACTIVE_DIMENSIONS
};
