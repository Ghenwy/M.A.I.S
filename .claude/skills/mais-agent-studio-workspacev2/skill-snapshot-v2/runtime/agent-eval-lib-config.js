'use strict';

const { CONTRACT } = require('./studio-contract');

const REQUIRED_FM_FIELDS = CONTRACT.frontmatter.required;
const CONDITIONAL_FM_FIELDS = CONTRACT.frontmatter.conditional;
const ALL_CANONICAL_FM_FIELDS = CONTRACT.frontmatter.all_canonical;
const VALID_TOOLS = CONTRACT.frontmatter.valid_tools;

const REQUIRED_SECTIONS = CONTRACT.sections.legacy_required;
const SECTION_OVERRIDES = CONTRACT.sections.section_overrides;
const NEW_REQUIRED_SECTIONS = CONTRACT.sections.new_required;
const SPANISH_SECTION_NAMES = CONTRACT.sections.spanish_regression;

const TIER_MODEL = Object.fromEntries(
  Object.entries(CONTRACT.tiers).map(([tier, cfg]) => [tier, cfg.models])
);
const TIER_COLOR = Object.fromEntries(
  Object.entries(CONTRACT.tiers).map(([tier, cfg]) => [tier, cfg.color])
);
const TIER_BACKGROUND = Object.fromEntries(
  Object.entries(CONTRACT.tiers).map(([tier, cfg]) => [tier, cfg.background])
);
const TOKEN_BUDGETS = Object.fromEntries(
  Object.entries(CONTRACT.tiers).map(([tier, cfg]) => [tier, cfg.token_budget])
);
const TOKEN_HARD_BLOCK = Object.fromEntries(
  Object.entries(CONTRACT.tiers).map(([tier, cfg]) => [tier, cfg.token_hard_block])
);
const LOC_BUDGETS = Object.fromEntries(
  Object.entries(CONTRACT.tiers).map(([tier, cfg]) => [tier, cfg.loc_budget])
);
const PHASE3_WEIGHTS = Object.fromEntries(
  Object.entries(CONTRACT.tiers).map(([tier, cfg]) => [tier, cfg.phase3_weights])
);
const TIER_ACTIVE_DIMENSIONS = Object.fromEntries(
  Object.entries(CONTRACT.tiers).map(([tier, cfg]) => [tier, cfg.active_dimensions])
);

const ALL_PHASE3_DIMENSIONS = ['BF', 'SD', 'TE', 'TX', 'OQ', 'EH', 'AP', 'DQ', 'RA', 'CO'];
const TOKEN_SOFT_WARN = CONTRACT.scoring.token_soft_warn;
const LOC_TOLERANCE = CONTRACT.scoring.loc_tolerance;
const SCORING_WEIGHTS = CONTRACT.scoring.weights;
const GRADE_THRESHOLDS = CONTRACT.scoring.grade_thresholds;
const CLASSIFICATION_THRESHOLDS = CONTRACT.scoring.classification_thresholds;
const DOMAIN_AP_CODES = CONTRACT.domain_ap_codes;
const DOMAIN_KEYWORDS = CONTRACT.domain_keywords;

module.exports = {
  REQUIRED_FM_FIELDS,
  CONDITIONAL_FM_FIELDS,
  ALL_CANONICAL_FM_FIELDS,
  VALID_TOOLS,
  REQUIRED_SECTIONS,
  SECTION_OVERRIDES,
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
