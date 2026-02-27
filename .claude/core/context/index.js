/**
 * Cascade v2.0 - Main Entry Point
 *
 * Centralized exports for all Cascade components.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0.0
 */

// Core components
const { CASCADE_CONFIG } = require('./cascade-config.js');
const {
  generateCascadePrompt,
  detectScenario,
  getModulesForScenario
} = require('./cascade-hook.js');

// Level 2 components
const cache = require('./cascade-cache.js');
const {
  calculateRelevanceWithMemory,
  getRecommendedModules,
  rankModules
} = require('./cascade-scoring.js');
const {
  getSmartContext,
  getSmartPrompt,
  getCacheStats,
  clearCache
} = require('./smart-cascade-provider.js');

// Bridge layer (v2.1)
const cascadeBridge = require('./cascade-bridge.js');

// Utilities
const { CascadeTester } = require('./cascade-test.js');
const { validateConfig, validateAndReport } = require('./cascade-validate.js');
const { CascadeVersioning } = require('./cascade-versioning.js');
const {
  searchModules,
  getModuleInfo,
  listModules
} = require('./cascade-search.js');
const {
  cleanupStaleCache,
  getCacheStats: getCleanupStats,
  pruneCache
} = require('./cascade-cache-cleanup.js');

module.exports = {
  // Version
  version: '2.1.0',

  // Core
  CASCADE_CONFIG,

  // Bridge layer (v2.1)
  cascadeBridge,
  generateCascadePrompt,
  detectScenario,
  getModulesForScenario,

  // Level 2 - Cache
  cache,
  getSmartContext,
  getSmartPrompt,
  getCacheStats,
  clearCache,

  // Level 2 - Scoring
  calculateRelevanceWithMemory,
  getRecommendedModules,
  rankModules,

  // Utilities
  CascadeTester,
  validateConfig,
  validateAndReport,
  CascadeVersioning,
  searchModules,
  getModuleInfo,
  listModules,
  cleanupStaleCache,
  pruneCache
};
