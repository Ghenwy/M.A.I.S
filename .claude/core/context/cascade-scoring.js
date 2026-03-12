/**
 * Cascade v2.0 - Relevance Scoring with Learning
 *
 * Calcula relevancia de modulos considerando:
 * 1. Keyword matching basico
 * 2. Learning desde sesiones pasadas (agentMemory)
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0
 */

const fs = require('fs');
const path = require('path');
const logger = require('./cascade-logger.js');
const { CASCADE_CONFIG } = require('./cascade-config.js');
const { getAllModulePaths } = require('./cascade-bridge.js');
const { readVersionedJsonFile } = require('../scripts/shared/versioned-persistence.js');
const {
  normalizeAgentMemory,
  normalizeMaisMemory
} = require('../scripts/shared/memory-normalizers.js');

// Load keyword map from external JSON config
const KEYWORD_MAP = loadKeywordMap();

/**
 * Load keyword map from external JSON config
 */
function loadKeywordMap() {
  const configPath = path.join(__dirname, 'cascade-keywords.json');

  if (!fs.existsSync(configPath)) {
    logger.warn('cascade-keywords.json not found, using hardcoded fallback');
    return {
      'frontend': { skills: 10, agents: 5 },
      'ui': { skills: 10, agents: 5 },
      'ux': { skills: 10, agents: 5 },
      'backend': { skills: 10, agents: 5 },
      'api': { skills: 10, agents: 5 },
      'test': { skills: 10, agents: 10 },
      'testing': { skills: 10, agents: 10 },
      'quality': { skills: 10, agents: 10 },
      'qa': { skills: 10, agents: 10 },
      'security': { skills: 10, agents: 10 },
      'architecture': { skills: 5, agents: 10 },
      'debug': { core: 10, framework: 10 },
      'debugging': { core: 10, framework: 10 },
      'error': { core: 10, framework: 10, templates: 5 },
      'agent': { agents: 15, memory: 5 },
      'agents': { agents: 15, memory: 5 },
      'command': { commands: 15, core: 5 },
      'commands': { commands: 15, core: 5 },
      'skill': { skills: 15 },
      'skills': { skills: 15 },
      'memory': { memory: 15 },
      'rules': { rules: 15 },
      'plan': { commands: 10, core: 5 },
      'prd': { commands: 10 },
      'executor': { commands: 10, templates: 5 },
      'mobile': { skills: 10, agents: 5 },
      'react': { skills: 10, agents: 3 },
      'vue': { skills: 10, agents: 3 },
      'typescript': { skills: 8 },
      'python': { skills: 8 },
      'java': { skills: 8 },
      'node': { skills: 8 },
      'database': { skills: 10, agents: 5 },
      'deploy': { core: 10, skills: 5 },
      'ci': { core: 10, skills: 5 },
      'cd': { core: 10, skills: 5 },
      'templates': { templates: 15 },
      'template': { templates: 15 },
      'prompts': { templates: 10, skills: 3 },
      'prompt': { templates: 10, skills: 3 },
      'schema': { templates: 8, core: 3 },
      'pipeline': { templates: 8, commands: 5 }
    };
  }

  try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    logger.info(`Loaded ${Object.keys(config.keyword_boosts || {}).length} keywords from cascade-keywords.json`);
    return config.keyword_boosts || {};
  } catch (e) {
    logger.error(`Failed to load cascade-keywords.json: ${e.message}`);
    return {};
  }
}

/**
 * Calcula relevancia considerando keywords + sesiones pasadas + patrones negativos
 */
function calculateRelevanceWithMemory(query) {
  // Initialize scores dynamically from the tree via bridge
  let scores;
  try {
    const modulePaths = getAllModulePaths();
    scores = {};
    for (const key of Object.keys(modulePaths)) {
      scores[key] = 0;
    }
  } catch (e) {
    logger.warn(`cascade-scoring: bridge failed, using fallback scores: ${e.message}`);
    // Fallback: 12-module list (CA-03 fix guarantees coverage)
    scores = {
      rules: 0, sot: 0, agents: 0, commands: 0,
      skills: 0, memory: 0, core: 0, framework: 0,
      maisMemory: 0, frameworkMemory: 0, agentMemory: 0, templates: 0
    };
  }

  // 1. Keyword matching
  const query_lower = query.toLowerCase();

  for (const [keyword, boosts] of Object.entries(KEYWORD_MAP)) {
    if (query_lower.includes(keyword)) {
      for (const [module, score] of Object.entries(boosts)) {
        scores[module] = (scores[module] || 0) + score;
      }
    }
  }

  // 2. Learning desde agentMemory (positive)
  const memoryBonus = getBonusFromSimilarSessions(query);
  for (const [module, bonus] of Object.entries(memoryBonus)) {
    scores[module] = (scores[module] || 0) + bonus;
  }

  // 3. Negative learning desde maisMemory
  const negativePenalties = getNegativePenalties(query);
  for (const [module, penalty] of Object.entries(negativePenalties)) {
    scores[module] = (scores[module] || 0) + penalty;

    // Log if penalty reduces score significantly
    if (penalty < -2) {
      logger.debug(`Applied negative penalty to ${module}: ${penalty}`);
    }
  }

  return scores;
}

/**
 * Busca sesiones similares y retorna bonus de modulos que funcionaron
 */
function getBonusFromSimilarSessions(query) {
  const bonus = {};
  const memoryPath = '.claude/Memory/agentMemory.json';

  if (!fs.existsSync(memoryPath)) return bonus;

  try {
    const agentMemory = normalizeAgentMemory(readVersionedJsonFile(memoryPath, null));
    if (!agentMemory.memory_bank?.entries) return bonus;

    const query_words = query.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3);

    // Limit to recent entries (last 50)
    const recentEntries = agentMemory.memory_bank.entries.slice(-50);

    for (const entry of recentEntries) {
      // Similaridad por scope
      const scope_words = (entry.scope || '').toLowerCase().split(/[^a-z0-9]+/);
      const intersection = query_words.filter(w => scope_words.includes(w));

      if (intersection.length >= 2 && entry.metrics?.status === 'ok') {
        // Esta sesion fue exitosa con scope similar
        // Extraer modulos usados de notes
        const usedModules = extractModulesFromNotes(entry.notes || '');
        for (const mod of usedModules) {
          bonus[mod] = (bonus[mod] || 0) + 5; // Bonus por exito previo
        }
      }
    }
  } catch (e) {
    // Silent fail - no bloquear por errores de lectura
  }

  return bonus;
}

/**
 * Get negative penalties from maisMemory
 * Reads negative patterns and applies penalties to modules that failed
 */
function getNegativePenalties(query) {
  const penalties = {};
  const maisMemoryPath = '.claude/Memory/maisMemory.json';

  if (!fs.existsSync(maisMemoryPath)) return penalties;

  try {
    const maisMemory = normalizeMaisMemory(readVersionedJsonFile(maisMemoryPath, null));
    const behaviors = maisMemory.behaviors || {};

    // Collect all negative patterns across sections
    const negativePatterns = [];

    for (const [section, data] of Object.entries(behaviors)) {
      if (data.negative && Array.isArray(data.negative)) {
        negativePatterns.push(...data.negative);
      }
    }

    if (negativePatterns.length === 0) return penalties;

    // Match query against negative patterns
    const queryWords = query.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3);

    for (const pattern of negativePatterns) {
      const patternText = (pattern.pattern || pattern.description || '').toLowerCase();
      const patternWords = patternText.split(/[^a-z0-9]+/);

      // Calculate overlap
      const intersection = queryWords.filter(w => patternWords.includes(w));

      if (intersection.length >= 2) {
        // Extract module mentions from pattern
        const modulesMentioned = extractModulesFromNotes(patternText);

        // Load penalty config from cascade-keywords.json
        const configPath = path.join(__dirname, 'cascade-keywords.json');
        let penalty = -3; // default

        if (fs.existsSync(configPath)) {
          try {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            penalty = config.memory_config?.negative_penalty || -3;
          } catch (e) {
            // Use default
          }
        }

        for (const mod of modulesMentioned) {
          penalties[mod] = (penalties[mod] || 0) + penalty;

          logger.debug(`Negative penalty for ${mod}: ${penalty} (from pattern: ${pattern.id || 'unknown'})`);
        }
      }
    }
  } catch (e) {
    logger.warn(`Failed to load negative patterns from maisMemory: ${e.message}`);
  }

  return penalties;
}

/**
 * Extract module references from notes
 * Reads patterns from cascade-keywords.json; falls back to expanded hardcoded list.
 */
function extractModulesFromNotes(notes) {
  const modules = [];
  const notes_lower = notes.toLowerCase();

  // Try to read patterns from cascade-keywords.json (single source of truth)
  const configPath = path.join(__dirname, 'cascade-keywords.json');
  let modulePatterns;

  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      modulePatterns = config.module_patterns || [];
    } catch (e) {
      modulePatterns = [];
    }
  }

  // Fallback: expanded 12-module hardcoded list
  if (!modulePatterns || modulePatterns.length === 0) {
    modulePatterns = [
      { pattern: 'agents', module: 'agents' },
      { pattern: 'commands', module: 'commands' },
      { pattern: 'skills', module: 'skills' },
      { pattern: 'memory', module: 'memory' },
      { pattern: 'core', module: 'core' },
      { pattern: 'rules', module: 'rules' },
      { pattern: 'framework', module: 'framework' },
      { pattern: 'templates', module: 'templates' },
      { pattern: 'sot', module: 'sot' },
      { pattern: 'maismemory', module: 'maisMemory' },
      { pattern: 'frameworkmemory', module: 'frameworkMemory' },
      { pattern: 'agentmemory', module: 'agentMemory' }
    ];
  }

  for (const { pattern, module } of modulePatterns) {
    if (notes_lower.includes(pattern)) {
      modules.push(module);
    }
  }

  return modules;
}

/**
 * Rank modules by score
 */
function rankModules(scores) {
  return Object.entries(scores)
    .filter(([_, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([module, score]) => ({ module, score }));
}

/**
 * Get recommended modules for a query
 */
function getRecommendedModules(query, limit = 3) {
  const scores = calculateRelevanceWithMemory(query);
  let ranking = rankModules(scores);

  // Filter out modules with missing paths
  ranking = ranking.filter(({ module }) => {
    const moduleConfig = CASCADE_CONFIG.modules[module];
    if (!moduleConfig || !moduleConfig.path) {
      logger.warn(`Module ${module} has no path configured`);
      return false;
    }

    const fullPath = path.resolve(moduleConfig.path);
    const exists = fs.existsSync(fullPath);

    if (!exists) {
      logger.warn(`Module ${module} file not found: ${moduleConfig.path}`);
    }

    return exists;
  });

  return ranking.slice(0, limit);
}

/**
 * Get keyword map (for external inspection)
 */
function getKeywordMap() {
  return { ...KEYWORD_MAP };
}

/**
 * Add custom keyword mapping
 */
function addKeywordMapping(keyword, moduleBoosts) {
  KEYWORD_MAP[keyword.toLowerCase()] = moduleBoosts;
}

module.exports = {
  calculateRelevanceWithMemory,
  getBonusFromSimilarSessions,
  getNegativePenalties,
  extractModulesFromNotes,
  rankModules,
  getRecommendedModules,
  getKeywordMap,
  addKeywordMapping
};
