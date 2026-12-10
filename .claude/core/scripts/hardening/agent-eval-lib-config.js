'use strict';

// skills is optional: it preloads every listed skill in full into the subagent context.
const REQUIRED_FM_FIELDS = ['name', 'description', 'model', 'color', 'background', 'tools'];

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

// Agents dispatched only by a skill (mais-rag-*), never by the CTO/Master/Diamond chain.
// They live outside the tier hierarchy: no parent, no escalation path, no domain.
const SKILL_SCOPED_AGENT_PREFIXES = ['mais_rag_'];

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
const TOKEN_BUDGETS = {
  challenger: { min: 1300, max: 1500 },
  master:     { min: 1100, max: 1350 },
  diamond:    { min: 1100, max: 1300 },
  emerald:    { min: 950,  max: 1100 }
};
const TOKEN_SOFT_WARN = 0.10;
const TOKEN_HARD_BLOCK = {
  challenger: { min: 1300, max: 1550 },
  master:     { min: 1050, max: 1450 },
  diamond:    { min: 1050, max: 1400 },
  emerald:    { min: 850,  max: 1200 }
};
const LOC_BUDGETS = { challenger: 200, master: 180, diamond: 160, emerald: 130 };
const LOC_TOLERANCE = 0.10;
const SCORING_WEIGHTS = { sc: 0.30, cq: 0.25, td: 0.25, op: 0.20 };
const PHASE3_WEIGHTS = {
  emerald:    { BF: 0.25, SD: 0.25, TE: 0.15, TX: 0.10, OQ: 0.15, EH: 0.05, AP: 0.05, DQ: 0, RA: 0, CO: 0 },
  diamond:    { BF: 0.25, SD: 0.20, TE: 0.10, TX: 0,    OQ: 0.25, EH: 0.10, AP: 0.10, DQ: 0, RA: 0, CO: 0 },
  master:     { BF: 0.15, SD: 0.20, TE: 0.05, TX: 0,    OQ: 0.15, EH: 0.05, AP: 0.10, DQ: 0.25, RA: 0.05, CO: 0 },
  challenger: { BF: 0.10, SD: 0.15, TE: 0,    TX: 0,    OQ: 0.10, EH: 0.05, AP: 0.10, DQ: 0.20, RA: 0.15, CO: 0.15 }
};

const ALL_PHASE3_DIMENSIONS = ['BF', 'SD', 'TE', 'TX', 'OQ', 'EH', 'AP', 'DQ', 'RA', 'CO'];

const TIER_ACTIVE_DIMENSIONS = {
  emerald:    ['BF', 'SD', 'TE', 'TX', 'OQ', 'EH', 'AP'],
  diamond:    ['BF', 'SD', 'TE', 'OQ', 'EH', 'AP'],
  master:     ['BF', 'SD', 'TE', 'OQ', 'EH', 'AP', 'DQ', 'RA'],
  challenger: ['BF', 'SD', 'OQ', 'EH', 'AP', 'DQ', 'RA', 'CO']
};
const GRADE_THRESHOLDS = { 'S+': 95, S: 90, A: 85, B: 80, C: 75, D: 70 };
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

module.exports = {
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
};
