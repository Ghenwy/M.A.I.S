#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * Mode Detector for MAIS+ Prompt Enhancer
 *
 * Detects whether a prompt should use Linear or ToT (Tree-of-Thought) mode.
 * Based on RESEARCH-03 specifications.
 *
 * @module mode-detector
 */

/**
 * @owner mais_tech_one
 * Mode Detection Configuration
 * Based on RESEARCH-03 Section 4.2
 */
const MODE_DETECTION = {
  // ToT MODE: Activate P-Paths + S-Selection
  tot_mode: {
    indicators: [
      'compare', 'versus', 'vs', 'alternative', 'option',
      'decide', 'choose', 'best approach', 'which',
      'architect', 'design', 'evaluate', 'trade-off',
      'research', 'investigate', 'explore',
      // Spanish equivalents
      'comparar', 'versus', 'alternativa', 'opcion',
      'decidir', 'elegir', 'mejor enfoque', 'cual',
      'arquitectura', 'disenar', 'evaluar', 'contrapartida',
      'investigar', 'explorar', 'mejor forma', 'que opcion',
      'que tecnologia', 'que framework', 'que patron'
    ],
    min_paths: 3,
    max_paths: 5,
    require_selection: true,
    components: ['M', 'A', 'I', 'S', 'P', 'R', 'O', 'M', 'P', 'T', 'S']
  },

  // LINEAR MODE: Skip P-Paths
  linear_mode: {
    indicators: [
      'implement', 'create', 'build', 'fix', 'debug',
      'write', 'add', 'update', 'remove', 'refactor',
      'test', 'document', 'explain',
      // Spanish equivalents
      'implementar', 'crear', 'construir', 'arreglar', 'depurar',
      'escribir', 'anadir', 'actualizar', 'eliminar', 'refactorizar',
      'probar', 'documentar', 'explicar', 'hacer', 'generar'
    ],
    min_paths: 0,
    max_paths: 0,
    require_selection: false,
    components: ['M', 'A', 'I', 'S', 'P', 'R', 'O', 'M', 'T']
  }
};

/**
 * @owner mais_tech_one
 * Task type indicators for better mode detection
 */
const TASK_TYPE_INDICATORS = {
  // Strong ToT indicators (weight: 2)
  strong_tot: [
    'vs', 'versus', 'compare', 'alternative', 'trade-off',
    'pros and cons', 'ventajas y desventajas', 'better option',
    'best approach', 'which technology', 'which framework',
    'which database', 'which', 'mejor forma', 'best way',
    'que opcion', 'que tecnologia', 'que framework', 'cual'
  ],

  // Weak ToT indicators (weight: 1)
  weak_tot: [
    'design', 'architect', 'evaluate', 'research', 'explore',
    'decide', 'choose', 'option', 'alternative',
    'disenar', 'evaluar', 'investigar', 'elegir',
    'option', 'opciones', 'mejor', 'comparar', 'alternativa'
  ],

  // Strong Linear indicators (weight: 2)
  strong_linear: [
    'implement', 'create', 'build', 'fix', 'debug',
    'write code', 'add feature', 'remove bug',
    'implementar', 'crear', 'construir', 'arreglar', 'escribir'
  ],

  // Weak Linear indicators (weight: 1)
  weak_linear: [
    'update', 'refactor', 'test', 'document', 'explain',
    'change', 'modify', 'adjust',
    'actualizar', 'cambiar', 'modificar', 'probar'
  ]
};

/**
 * @owner mais_tech_one
 * ModeDetector class
 */
class ModeDetector {
  constructor(config = {}) {
    this.config = {
      // Threshold for ToT mode (if totScore > threshold, use ToT)
      totThreshold: config.totThreshold || 0,
      // Minimum word count to consider ToT
      minWordsForTot: config.minWordsForTot || 5,
      ...config
    };
  }

  /**
   * Detect the appropriate mode for a prompt
   * @param {string} prompt - User prompt
   * @returns {Object} Detection result with mode, score, and reasoning
   */
  detect(prompt) {
    const normalizedPrompt = prompt.toLowerCase();
    const words = normalizedPrompt.split(/\s+/);

    // Calculate scores
    const totScore = this.calculateTotScore(normalizedPrompt);
    const linearScore = this.calculateLinearScore(normalizedPrompt);

    // Determine mode
    let mode;
    let reasoning;
    let suggestedPaths = [];

    if (totScore.total > linearScore.total && totScore.total > this.config.totThreshold) {
      mode = 'tot';
      reasoning = this.buildTotReasoning(totScore, linearScore);
      suggestedPaths = this.generateSuggestedPaths(prompt, totScore);
    } else if (linearScore.total > 0) {
      mode = 'linear';
      reasoning = this.buildLinearReasoning(totScore, linearScore);
    } else {
      // Default to linear for ambiguous cases
      mode = 'linear';
      reasoning = 'No strong mode indicators detected, defaulting to linear mode';
    }

    return {
      mode,
      totScore: totScore.total,
      linearScore: linearScore.total,
      reasoning,
      suggestedPaths,
      confidence: this.calculateConfidence(totScore, linearScore),
      details: {
        totIndicators: totScore.indicators,
        linearIndicators: linearScore.indicators
      }
    };
  }

  /**
   * Calculate ToT mode score
   */
  calculateTotScore(prompt) {
    const indicators = [];
    let score = 0;

    // Check strong indicators (weight: 2)
    for (const indicator of TASK_TYPE_INDICATORS.strong_tot) {
      if (prompt.includes(indicator.toLowerCase())) {
        score += 2;
        indicators.push({ indicator, weight: 2 });
      }
    }

    // Check weak indicators (weight: 1)
    for (const indicator of TASK_TYPE_INDICATORS.weak_tot) {
      if (prompt.includes(indicator.toLowerCase())) {
        score += 1;
        indicators.push({ indicator, weight: 1 });
      }
    }

    // Check for comparison patterns (regex)
    const comparisonPatterns = [
      /(\w+)\s+vs\.?\s+(\w+)/gi,
      /(\w+)\s+or\s+(\w+)/gi,
      /(\w+)\s+o\s+(\w+)/gi,
      /between\s+(\w+)\s+and\s+(\w+)/gi,
      /entre\s+(\w+)\s+y\s+(\w+)/gi
    ];

    for (const pattern of comparisonPatterns) {
      const matches = prompt.match(pattern);
      if (matches) {
        score += matches.length * 2;
        matches.forEach(m => indicators.push({ indicator: m, weight: 2, type: 'comparison_pattern' }));
      }
    }

    return { total: score, indicators };
  }

  /**
   * Calculate Linear mode score
   */
  calculateLinearScore(prompt) {
    const indicators = [];
    let score = 0;

    // Check strong indicators (weight: 2)
    for (const indicator of TASK_TYPE_INDICATORS.strong_linear) {
      if (prompt.includes(indicator.toLowerCase())) {
        score += 2;
        indicators.push({ indicator, weight: 2 });
      }
    }

    // Check weak indicators (weight: 1)
    for (const indicator of TASK_TYPE_INDICATORS.weak_linear) {
      if (prompt.includes(indicator.toLowerCase())) {
        score += 1;
        indicators.push({ indicator, weight: 1 });
      }
    }

    return { total: score, indicators };
  }

  /**
   * Generate suggested paths for ToT mode
   */
  generateSuggestedPaths(prompt, totScore) {
    const paths = [];

    // Extract comparison subjects
    const vsMatch = prompt.match(/(\w+)\s+vs\.?\s+(\w+)/i);
    if (vsMatch) {
      paths.push({
        id: 'path_a',
        approach: vsMatch[1],
        pros: [],
        cons: [],
        score: null
      });
      paths.push({
        id: 'path_b',
        approach: vsMatch[2],
        pros: [],
        cons: [],
        score: null
      });
    }

    // Add generic exploration paths if not enough
    if (paths.length < MODE_DETECTION.tot_mode.min_paths) {
      const additionalNeeded = MODE_DETECTION.tot_mode.min_paths - paths.length;
      for (let i = 0; i < additionalNeeded; i++) {
        paths.push({
          id: `path_${String.fromCharCode(97 + paths.length)}`,
          approach: `Alternative ${paths.length + 1}`,
          pros: [],
          cons: [],
          score: null,
          placeholder: true
        });
      }
    }

    return paths.slice(0, MODE_DETECTION.tot_mode.max_paths);
  }

  /**
   * Build reasoning for ToT mode selection
   */
  buildTotReasoning(totScore, linearScore) {
    const topIndicators = totScore.indicators
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3)
      .map(i => i.indicator);

    return `Detected ${totScore.total} ToT indicators (${topIndicators.join(', ')}) vs ${linearScore.total} linear indicators. Enabling Tree-of-Thought mode for exploration.`;
  }

  /**
   * Build reasoning for Linear mode selection
   */
  buildLinearReasoning(totScore, linearScore) {
    const topIndicators = linearScore.indicators
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3)
      .map(i => i.indicator);

    if (linearScore.total > 0) {
      return `Detected ${linearScore.total} linear indicators (${topIndicators.join(', ')}) vs ${totScore.total} ToT indicators. Using linear execution mode.`;
    }
    return `No strong execution indicators detected. Defaulting to linear mode.`;
  }

  /**
   * Calculate confidence in mode detection
   */
  calculateConfidence(totScore, linearScore) {
    const total = totScore.total + linearScore.total;
    if (total === 0) return 0.5; // No indicators, low confidence

    const winner = Math.max(totScore.total, linearScore.total);
    const confidence = winner / (total + 1); // +1 to avoid 100%

    return Math.round(confidence * 100) / 100;
  }

  /**
   * Get mode configuration
   */
  getModeConfig(mode) {
    return MODE_DETECTION[`${mode}_mode`] || MODE_DETECTION.linear_mode;
  }
}

module.exports = ModeDetector;
