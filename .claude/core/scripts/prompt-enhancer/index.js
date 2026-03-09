#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Prompt Enhancer - Entry Point
 *
 * Main entry point for the MAIS+ Prompt Enhancement system.
 * Based on RESEARCH-03: MAIS-PROMPTS Framework
 *
 * @module mais-prompt-enhancer
 * @version 1.0.0
 */

const {
  PromptEnhancerHook,
  MAIS_PROMPTS_COMPONENTS
} = require('./mais-prompt-enhancer');

const ModeDetector = require('./mode-detector');
const TaskClassifier = require('./task-classifier');
const ComponentTemplates = require('./component-templates');
const EnhancementMatrix = require('./enhancement-matrix');
const IntentFilter = require('./intent-filter');

/**
 * @owner mais_tech_one
 * Factory function to create a configured enhancer
 * @param {Object} config - Configuration options
 * @returns {PromptEnhancerHook} Configured enhancer instance
 */
function createEnhancer(config = {}) {
  return new PromptEnhancerHook(config);
}

/**
 * @owner mais_tech_one
 * Quick enhance function for one-off enhancements
 * @param {string} prompt - User prompt to enhance
 * @param {Object} options - Enhancement options
 * @returns {Promise<Object>} Enhancement result
 */
async function enhance(prompt, options = {}) {
  try {
    const enhancer = createEnhancer(options);
    return enhancer.preProcess(prompt, options);
  } catch (err) {
    throw new Error(`enhance failed: ${err.message}`);
  }
}

/**
 * @owner mais_tech_one
 * Enhance and return only the enhanced prompt text
 * @param {string} prompt - User prompt
 * @param {Object} options - Options
 * @returns {Promise<string>} Enhanced prompt or original if skipped
 */
async function enhanceText(prompt, options = {}) {
  try {
    const result = await enhance(prompt, { ...options, forceEnhance: true });
    return result.enhanced;
  } catch (err) {
    throw new Error(`enhanceText failed: ${err.message}`);
  }
}

/**
 * @owner mais_tech_one
 * Analyze a prompt without enhancing
 * @param {string} prompt - User prompt
 * @returns {Object} Analysis result
 */
function analyze(prompt) {
  const enhancer = createEnhancer();
  const analysis = enhancer.analyzePrompt(prompt);
  const modeDetector = new ModeDetector();
  const mode = modeDetector.detect(prompt);
  const taskClassifier = new TaskClassifier();
  const taskType = taskClassifier.classify(prompt, analysis);

  return {
    analysis,
    mode,
    taskType,
    components: enhancer.selectComponents(taskType, mode.mode)
  };
}

// Export all modules
module.exports = {
  // Main class
  PromptEnhancerHook,

  // Components
  ModeDetector,
  TaskClassifier,
  ComponentTemplates,
  EnhancementMatrix,
  IntentFilter,

  // Intent filter functions (convenience)
  shouldEvaluateForEnhancement: IntentFilter.shouldEvaluateForEnhancement,
  hasTechnicalIntent: IntentFilter.hasTechnicalIntent,
  isSimpleTechnicalTask: IntentFilter.isSimpleTechnicalTask,

  // Factory functions
  createEnhancer,
  enhance,
  enhanceText,
  analyze,

  // Constants
  MAIS_PROMPTS_COMPONENTS,

  // Version
  version: '1.0.0',

  // Framework info
  framework: 'MAIS-PROMPTS',
  frameworkDescription: 'M-A-I-S | P-R-O-M | P-T-S'
};
