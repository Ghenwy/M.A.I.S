#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * Enhancement Matrix for MAIS+ Prompt Enhancer
 *
 * Decides whether to AUTO, SUGGEST, or SKIP enhancement.
 * Based on RESEARCH-03 Section 4.3 Auto-Enhancement Decision Matrix
 *
 * @module enhancement-matrix
 */

/**
 * @owner mais_tech_one
 * Enhancement Decision Matrix Configuration
 * Based on RESEARCH-03 Section 4.3
 */
const ENHANCEMENT_MATRIX = {
  // AUTO: Always enhance (no user confirmation needed)
  auto: {
    triggers: {
      wordCount: { op: '<', value: 15, weight: 0.3 },
      hasContext: { op: '===', value: false, weight: 0.25 },
      hasObjective: { op: '===', value: false, weight: 0.25 },
      hasFormat: { op: '===', value: false, weight: 0.2 }
    },
    threshold: 0.5,
    action: 'enhance_silent',
    components: ['Mission', 'Architecture', 'Output'],
    message: null
  },

  // SUGGEST: Prompt user for confirmation
  suggest: {
    triggers: {
      complexityScore: { op: '>', value: 0.6, weight: 0.4 },
      isToTMode: { op: '===', value: true, weight: 0.3 },
      hasConstraints: { op: '===', value: false, weight: 0.3 }
    },
    threshold: 0.4,
    action: 'enhance_with_confirmation',
    message: 'This task could benefit from structured enhancement. Apply MAIS-PROMPTS?'
  },

  // SKIP: Prompt is adequate
  skip: {
    triggers: {
      wordCount: { op: '>=', value: 30, weight: 0.2 },
      hasContext: { op: '===', value: true, weight: 0.3 },
      hasObjective: { op: '===', value: true, weight: 0.3 },
      hasFormat: { op: '===', value: true, weight: 0.2 }
    },
    threshold: 0.7,
    action: 'skip',
    message: 'Prompt appears well-structured. Proceeding without enhancement.'
  }
};

/**
 * @owner mais_tech_one
 * Action Types
 */
const ACTIONS = {
  AUTO: 'auto',
  SUGGEST: 'suggest',
  SKIP: 'skip',
  ERROR: 'error'
};

/**
 * @owner mais_tech_one
 * EnhancementMatrix class
 */
class EnhancementMatrix {
  constructor(config = {}) {
    this.config = {
      // Override thresholds if provided
      autoThreshold: config.autoThreshold || ENHANCEMENT_MATRIX.auto.threshold,
      suggestThreshold: config.suggestThreshold || ENHANCEMENT_MATRIX.suggest.threshold,
      skipThreshold: config.skipThreshold || ENHANCEMENT_MATRIX.skip.threshold,
      // Enable/disable modes
      autoEnabled: config.autoEnabled !== false,
      suggestEnabled: config.suggestEnabled !== false,
      // Default action if no clear winner
      defaultAction: config.defaultAction || 'suggest',
      ...config
    };

    // Statistics
    this.stats = {
      auto: 0,
      suggest: 0,
      skip: 0,
      total: 0
    };
  }

  /**
   * Decide enhancement action based on prompt analysis
   * @param {string} prompt - User prompt
   * @param {Object} analysis - Prompt analysis
   * @param {Object} modeResult - Mode detection result
   * @returns {Object} Decision with action, score, and message
   */
  decide(prompt, analysis, modeResult) {
    this.stats.total++;

    // Calculate scores for each action category
    const scores = {
      auto: this.evaluateCategory(analysis, modeResult, 'auto'),
      suggest: this.evaluateCategory(analysis, modeResult, 'suggest'),
      skip: this.evaluateCategory(analysis, modeResult, 'skip')
    };

    // Decision logic with priority: skip > suggest > auto
    let decision;

    if (scores.skip.total >= this.config.skipThreshold) {
      decision = {
        action: ACTIONS.SKIP,
        score: scores.skip.total,
        message: ENHANCEMENT_MATRIX.skip.message,
        components: []
      };
      this.stats.skip++;
    } else if (scores.suggest.total >= this.config.suggestThreshold || modeResult.mode === 'tot') {
      // ToT mode always requires confirmation (complex decision making)
      decision = {
        action: ACTIONS.SUGGEST,
        score: scores.suggest.total,
        message: ENHANCEMENT_MATRIX.suggest.message,
        components: ENHANCEMENT_MATRIX.suggest.components || ['Mission', 'Architecture', 'Output', 'Paths', 'Selection']
      };
      this.stats.suggest++;
    } else if (scores.auto.total >= this.config.autoThreshold && this.config.autoEnabled) {
      decision = {
        action: ACTIONS.AUTO,
        score: scores.auto.total,
        message: null, // Silent enhancement
        components: ENHANCEMENT_MATRIX.auto.components
      };
      this.stats.auto++;
    } else {
      // Default fallback
      decision = {
        action: this.config.defaultAction,
        score: 0.5,
        message: 'Default enhancement suggestion',
        components: ['Mission', 'Architecture', 'Output']
      };
      if (this.config.defaultAction === 'suggest') {
        this.stats.suggest++;
      } else if (this.config.defaultAction === 'auto') {
        this.stats.auto++;
      }
    }

    return {
      ...decision,
      scores,
      analysis: {
        wordCount: analysis.wordCount,
        completeness: analysis.completeness,
        complexity: analysis.complexity,
        mode: modeResult.mode
      }
    };
  }

  /**
   * Evaluate a category of triggers
   */
  evaluateCategory(analysis, modeResult, category) {
    const config = ENHANCEMENT_MATRIX[category];
    if (!config) {
      return { total: 0, triggers: {} };
    }

    const triggers = {};
    let totalWeight = 0;
    let matchedWeight = 0;

    for (const [triggerName, triggerConfig] of Object.entries(config.triggers)) {
      const value = this.getTriggerValue(triggerName, analysis, modeResult);
      const matched = this.evaluateTrigger(value, triggerConfig);

      triggers[triggerName] = {
        value,
        matched,
        weight: triggerConfig.weight
      };

      totalWeight += triggerConfig.weight;
      if (matched) {
        matchedWeight += triggerConfig.weight;
      }
    }

    // Calculate normalized score
    const total = totalWeight > 0 ? matchedWeight / totalWeight : 0;

    return {
      total: Math.round(total * 100) / 100,
      matchedWeight,
      totalWeight,
      triggers
    };
  }

  /**
   * Get trigger value from analysis or mode result
   */
  getTriggerValue(triggerName, analysis, modeResult) {
    switch (triggerName) {
      case 'wordCount':
        return analysis.wordCount;
      case 'hasContext':
        return analysis.hasContext;
      case 'hasObjective':
        return analysis.hasObjective;
      case 'hasFormat':
        return analysis.hasFormat;
      case 'hasConstraints':
        return analysis.hasConstraints;
      case 'complexityScore':
        return analysis.complexity;
      case 'isToTMode':
        return modeResult.mode === 'tot';
      default:
        return false;
    }
  }

  /**
   * Evaluate a single trigger
   */
  evaluateTrigger(value, config) {
    const { op, value: target } = config;

    switch (op) {
      case '<':
        return value < target;
      case '<=':
        return value <= target;
      case '>':
        return value > target;
      case '>=':
        return value >= target;
      case '===':
        return value === target;
      case '!==':
        return value !== target;
      default:
        return false;
    }
  }

  /**
   * Quick decision for simple cases
   */
  quickDecide(prompt) {
    const wordCount = prompt.split(/\s+/).length;

    // Very short prompts always get auto-enhanced
    if (wordCount < 10) {
      return {
        action: ACTIONS.AUTO,
        score: 0.8,
        message: null,
        components: ['Mission', 'Architecture', 'Output']
      };
    }

    // Very long, structured prompts might skip
    if (wordCount >= 50 && this.hasStructure(prompt)) {
      return {
        action: ACTIONS.SKIP,
        score: 0.75,
        message: ENHANCEMENT_MATRIX.skip.message,
        components: []
      };
    }

    // Default to suggest for everything else
    return {
      action: ACTIONS.SUGGEST,
      score: 0.5,
      message: ENHANCEMENT_MATRIX.suggest.message,
      components: ['Mission', 'Architecture', 'Output']
    };
  }

  /**
   * Check if prompt has clear structure
   */
  hasStructure(prompt) {
    // Check for multiple sentences
    const sentences = (prompt.match(/[.!?]+/g) || []).length;
    // Check for numbered/bulleted lists
    const lists = (prompt.match(/^[\d\-\*]\s/gm) || []).length;

    return sentences >= 3 || lists >= 2;
  }

  /**
   * Get decision statistics
   */
  getStats() {
    return {
      ...this.stats,
      distribution: {
        auto: this.stats.total > 0 ? (this.stats.auto / this.stats.total * 100).toFixed(1) + '%' : '0%',
        suggest: this.stats.total > 0 ? (this.stats.suggest / this.stats.total * 100).toFixed(1) + '%' : '0%',
        skip: this.stats.total > 0 ? (this.stats.skip / this.stats.total * 100).toFixed(1) + '%' : '0%'
      }
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      auto: 0,
      suggest: 0,
      skip: 0,
      total: 0
    };
  }

  /**
   * Get matrix configuration
   */
  getMatrixConfig() {
    return ENHANCEMENT_MATRIX;
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
  }
}

module.exports = EnhancementMatrix;

// Export constants for external use
module.exports.ENHANCEMENT_MATRIX = ENHANCEMENT_MATRIX;
module.exports.ACTIONS = ACTIONS;
