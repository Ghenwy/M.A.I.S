'use strict';

const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const CONTRACT = require('./studio-contract.json');

const PROJECT_ROOT = getProjectRoot();
const SKILL_DIR = path.join(PROJECT_ROOT, '.claude', 'skills', CONTRACT.skill_name);
const WORKSPACE_DIR = path.join(PROJECT_ROOT, '.claude', 'skills', CONTRACT.workspace_name);
const REPORTS_DIR = path.join(WORKSPACE_DIR, 'reports', 'agent-eval');
const AUTO_DEFENSE_TASKS_PATH = path.join(SKILL_DIR, CONTRACT.learning_loop.auto_defense_bank);

function getTierConfig(tier) {
  return CONTRACT.tiers[tier] || CONTRACT.tiers.emerald;
}

function getConfidenceBand(score) {
  const bands = CONTRACT.scoring.confidence.bands;
  if (score >= bands.high.min) return 'high';
  if (score >= bands.medium.min) return 'medium';
  if (score >= bands.guarded.min) return 'guarded';
  return 'low';
}

module.exports = {
  CONTRACT,
  PROJECT_ROOT,
  SKILL_DIR,
  WORKSPACE_DIR,
  REPORTS_DIR,
  AUTO_DEFENSE_TASKS_PATH,
  getTierConfig,
  getConfidenceBand
};
