#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * Task Classifier for MAIS+ Prompt Enhancer
 *
 * Classifies the type of task to select appropriate components.
 * Based on RESEARCH-03 Section 4.4
 *
 * @module task-classifier
 */

/**
 * @owner mais_tech_one
 * Task Type Definitions
 * Based on RESEARCH-03 Section 4.4 Component Activation
 */
const TASK_TYPES = {
  code_generation: {
    name: 'Code Generation',
    description: 'Creating new code, features, or functionality',
    priority: 1,
    components: ['M1', 'A', 'I', 'S1', 'O', 'T'],
    keywords: [
      'implement', 'create', 'build', 'develop', 'write',
      'add', 'new feature', 'make', 'generate',
      // Spanish
      'implementar', 'crear', 'construir', 'desarrollar', 'escribir',
      'anadir', 'nueva funcionalidad', 'hacer', 'generar'
    ],
    patterns: [
      /implement (a |an )?(\w+)/i,
      /create (a |an )?(\w+)/i,
      /build (a |an )?(\w+)/i,
      /add (\w+) (to|for)/i,
      /crear (un |una )?(\w+)/i,
      /implementar (un |una )?(\w+)/i
    ]
  },

  architecture_decision: {
    name: 'Architecture Decision',
    description: 'Evaluating options, making design decisions',
    priority: 2,
    components: ['M1', 'A', 'P2', 'S2', 'R'],
    keywords: [
      'architect', 'design', 'structure', 'pattern', 'approach',
      'decide', 'choose', 'select', 'evaluate',
      // Spanish
      'arquitectura', 'disenar', 'estructura', 'patron', 'enfoque',
      'decidir', 'elegir', 'seleccionar', 'evaluar'
    ],
    patterns: [
      /design (the |a )?(\w+)/i,
      /architect (the |a )?(\w+)/i,
      /which (\w+) (should|to) use/i,
      /best approach for/i,
      /disenar (el |la |un |una )?(\w+)/i,
      /que (\w+) usar/i
    ]
  },

  debugging: {
    name: 'Debugging',
    description: 'Finding and fixing bugs or errors',
    priority: 3,
    components: ['M1', 'I', 'O', 'T'],
    keywords: [
      'fix', 'debug', 'error', 'bug', 'issue', 'problem',
      'not working', 'crash', 'exception', 'fail',
      // Spanish
      'arreglar', 'depurar', 'error', 'fallo', 'problema',
      'no funciona', 'cuelgue', 'excepcion', 'fallar'
    ],
    patterns: [
      /fix (the |a )?(\w+)/i,
      /debug (the |a )?(\w+)/i,
      /(\w+) (is not working|doesn'?t work|fails)/i,
      /error (in|with|when)/i,
      /arreglar (el |la |un |una )?(\w+)/i,
      /depurar/i
    ]
  },

  refactoring: {
    name: 'Refactoring',
    description: 'Improving code structure without changing behavior',
    priority: 4,
    components: ['A', 'S1', 'P2', 'T'],
    keywords: [
      'refactor', 'improve', 'clean', 'restructure', 'optimize',
      'reorganize', 'simplify',
      // Spanish
      'refactorizar', 'mejorar', 'limpiar', 'reestructurar', 'optimizar',
      'reorganizar', 'simplificar'
    ],
    patterns: [
      /refactor (the |a )?(\w+)/i,
      /improve (the |a )?(\w+)/i,
      /clean up/i,
      /optimize (the |a )?(\w+)/i,
      /refactorizar/i,
      /mejorar/i
    ]
  },

  documentation: {
    name: 'Documentation',
    description: 'Creating or updating documentation',
    priority: 5,
    components: ['M1', 'P1', 'O'],
    keywords: [
      'document', 'docs', 'readme', 'comment', 'explain',
      'guide', 'tutorial', 'instructions',
      // Spanish
      'documentar', 'documentos', 'comentar', 'explicar',
      'guia', 'tutorial', 'instrucciones'
    ],
    patterns: [
      /document (the |a )?(\w+)/i,
      /write (a |the )?(readme|docs|documentation)/i,
      /add (comments|documentation)/i,
      /explain (how|what|why)/i,
      /documentar/i,
      /escribir (documentacion|readme)/i
    ]
  },

  research: {
    name: 'Research',
    description: 'Investigating, comparing, or exploring options',
    priority: 6,
    components: ['M1', 'P2', 'S2'],
    keywords: [
      'research', 'investigate', 'compare', 'explore', 'analyze',
      'study', 'evaluate', 'vs', 'versus',
      // Spanish
      'investigar', 'comparar', 'explorar', 'analizar',
      'estudiar', 'evaluar'
    ],
    patterns: [
      /research (on|about)?/i,
      /compare (\w+) (and|vs|versus) (\w+)/i,
      /investigate/i,
      /explore (options|alternatives)/i,
      /investigar/i,
      /comparar/i
    ]
  },

  testing: {
    name: 'Testing',
    description: 'Creating or running tests',
    priority: 7,
    components: ['M1', 'I', 'T', 'O'],
    keywords: [
      'test', 'spec', 'coverage', 'unit', 'integration', 'e2e',
      'assert', 'expect', 'verify',
      // Spanish
      'prueba', 'pruebas', 'cobertura', 'especificacion'
    ],
    patterns: [
      /test (the |a )?(\w+)/i,
      /write (tests|specs)/i,
      /add (unit |integration |e2e )?tests/i,
      /probar/i,
      /escribir pruebas/i
    ]
  },

  code_review: {
    name: 'Code Review',
    description: 'Reviewing code for quality, security, or performance',
    priority: 8,
    components: ['M1', 'S1', 'P1', 'O'],
    keywords: [
      'review', 'check', 'audit', 'analyze', 'assess',
      'security', 'quality', 'performance',
      // Spanish
      'revisar', 'verificar', 'auditar', 'analizar', 'evaluar',
      'seguridad', 'calidad', 'rendimiento'
    ],
    patterns: [
      /review (the |this )?(\w+)/i,
      /check (the |for )?(\w+)/i,
      /audit/i,
      /analyze (the |for )?(\w+)/i,
      /revisar/i,
      /verificar/i
    ]
  }
};

/**
 * @owner mais_tech_one
 * TaskClassifier class
 */
class TaskClassifier {
  constructor(config = {}) {
    this.config = {
      defaultTask: config.defaultTask || 'code_generation',
      minConfidence: config.minConfidence || 0.3,
      ...config
    };
  }

  /**
   * Classify a prompt into a task type
   * @param {string} prompt - User prompt
   * @param {Object} analysis - Prompt analysis from PromptEnhancerHook
   * @returns {string} Task type key
   */
  classify(prompt, analysis = {}) {
    const normalizedPrompt = prompt.toLowerCase();
    const scores = {};

    // Calculate score for each task type
    for (const [taskKey, taskConfig] of Object.entries(TASK_TYPES)) {
      scores[taskKey] = this.calculateTaskScore(normalizedPrompt, taskConfig);
    }

    // Sort by score
    const sorted = Object.entries(scores)
      .sort((a, b) => b[1].total - a[1].total);

    const [topTask, topScore] = sorted[0];

    // Check confidence threshold
    if (topScore.total < this.config.minConfidence) {
      return this.config.defaultTask;
    }

    return topTask;
  }

  /**
   * Calculate score for a specific task type
   */
  calculateTaskScore(prompt, taskConfig) {
    let keywordScore = 0;
    let patternScore = 0;
    const matchedKeywords = [];
    const matchedPatterns = [];

    // Check keywords
    for (const keyword of taskConfig.keywords) {
      if (prompt.includes(keyword.toLowerCase())) {
        keywordScore += 1;
        matchedKeywords.push(keyword);
      }
    }

    // Check patterns
    for (const pattern of taskConfig.patterns) {
      if (pattern.test(prompt)) {
        patternScore += 2; // Patterns are weighted higher
        matchedPatterns.push(pattern.source);
      }
    }

    return {
      total: keywordScore + patternScore,
      keywordScore,
      patternScore,
      matchedKeywords,
      matchedPatterns
    };
  }

  /**
   * Get task configuration
   */
  getTaskConfig(taskType) {
    return TASK_TYPES[taskType] || TASK_TYPES[this.config.defaultTask];
  }

  /**
   * Get all task types
   */
  getAllTaskTypes() {
    return Object.keys(TASK_TYPES);
  }

  /**
   * Get components for a task type
   */
  getComponentsForTask(taskType) {
    const config = this.getTaskConfig(taskType);
    return config?.components || [];
  }

  /**
   * Get detailed classification result
   */
  classifyDetailed(prompt, analysis = {}) {
    const normalizedPrompt = prompt.toLowerCase();
    const scores = {};

    for (const [taskKey, taskConfig] of Object.entries(TASK_TYPES)) {
      scores[taskKey] = {
        ...this.calculateTaskScore(normalizedPrompt, taskConfig),
        config: taskConfig
      };
    }

    const sorted = Object.entries(scores)
      .sort((a, b) => b[1].total - a[1].total);

    return {
      primary: sorted[0][0],
      primaryScore: sorted[0][1].total,
      secondary: sorted[1]?.[0],
      secondaryScore: sorted[1]?.[1]?.total || 0,
      allScores: Object.fromEntries(sorted.map(([k, v]) => [k, v.total])),
      details: scores
    };
  }
}

module.exports = TaskClassifier;

// Export task types for external use
module.exports.TASK_TYPES = TASK_TYPES;
