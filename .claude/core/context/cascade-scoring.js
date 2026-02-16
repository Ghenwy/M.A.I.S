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

// Keyword to module boost mapping
const KEYWORD_MAP = {
  'frontend': { skills: 10, agents: 5 },
  'ui': { skills: 10, agents: 5 },
  'ux': { skills: 10, agents: 5 },
  'backend': { skills: 10, agents: 5 },
  'api': { skills: 10, agents: 5 },
  'test': { skills: 10, agents: 10 },
  'testing': { skills: 10, agents: 10 },
  'security': { skills: 10, agents: 10 },
  'architecture': { skills: 5, agents: 10 },
  'debug': { core: 10, framework: 10 },
  'debugging': { core: 10, framework: 10 },
  'error': { core: 10, framework: 10 },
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
  'executor': { commands: 10 },
  'quality': { skills: 10, agents: 10 },
  'qa': { skills: 10, agents: 10 },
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
  'cd': { core: 10, skills: 5 }
};

/**
 * Calcula relevancia considerando keywords + sesiones pasadas
 */
function calculateRelevanceWithMemory(query) {
  const scores = {
    rules: 0, sot: 0, agents: 0, commands: 0,
    skills: 0, memory: 0, core: 0, framework: 0
  };

  // 1. Keyword matching
  const query_lower = query.toLowerCase();

  for (const [keyword, boosts] of Object.entries(KEYWORD_MAP)) {
    if (query_lower.includes(keyword)) {
      for (const [module, score] of Object.entries(boosts)) {
        scores[module] = (scores[module] || 0) + score;
      }
    }
  }

  // 2. Learning desde agentMemory
  const memoryBonus = getBonusFromSimilarSessions(query);
  for (const [module, bonus] of Object.entries(memoryBonus)) {
    scores[module] = (scores[module] || 0) + bonus;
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
    const agentMemory = JSON.parse(fs.readFileSync(memoryPath, 'utf8'));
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
 * Extract module references from notes
 */
function extractModulesFromNotes(notes) {
  const modules = [];
  const notes_lower = notes.toLowerCase();

  const modulePatterns = [
    { pattern: 'agents', module: 'agents' },
    { pattern: 'commands', module: 'commands' },
    { pattern: 'skills', module: 'skills' },
    { pattern: 'memory', module: 'memory' },
    { pattern: 'core', module: 'core' },
    { pattern: 'rules', module: 'rules' },
    { pattern: 'framework', module: 'framework' }
  ];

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
  const ranking = rankModules(scores);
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
  extractModulesFromNotes,
  rankModules,
  getRecommendedModules,
  getKeywordMap,
  addKeywordMapping
};
