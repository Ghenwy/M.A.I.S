#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Prompt Enhancer v1.0
 *
 * Automatic prompt enhancement system using MAIS-PROMPTS framework.
 * Supports Linear and ToT (Tree-of-Thought) modes for software development tasks.
 *
 * @module mais-prompt-enhancer
 * @see RESEARCH-03-Prompt-Enhancer.md
 */

const ModeDetector = require('./mode-detector');
const TaskClassifier = require('./task-classifier');
const ComponentTemplates = require('./component-templates');
const EnhancementMatrix = require('./enhancement-matrix');

/**
 * @owner mais_tech_one
 * MAIS-PROMPTS Framework Components
 */
const MAIS_PROMPTS_COMPONENTS = {
  M1: { key: 'M1', code: 'Mission', name: 'Mission', required: true, order: 1 },
  A: { key: 'A', code: 'Architecture', name: 'Architecture', required: true, order: 2 },
  I: { key: 'I', code: 'Instructions', name: 'Instructions', required: false, order: 3 },
  S1: { key: 'S1', code: 'Standards', name: 'Standards', required: false, order: 4 },
  P1: { key: 'P1', code: 'Persona', name: 'Persona', required: false, order: 5 },
  R: { key: 'R', code: 'Requirements', name: 'Requirements', required: false, order: 6 },
  O: { key: 'O', code: 'Output', name: 'Output', required: true, order: 7 },
  M2: { key: 'M2', code: 'Metrics', name: 'Metrics', required: false, order: 8 },
  P2: { key: 'P2', code: 'Paths', name: 'Paths', required: false, order: 9 }, // ToT only
  T: { key: 'T', code: 'Tests', name: 'Tests', required: false, order: 10 },
  S2: { key: 'S2', code: 'Selection', name: 'Selection', required: false, order: 11 } // ToT only
};

/**
 * @owner mais_tech_one
 * PromptEnhancerHook - Main class for automatic prompt enhancement
 */
class PromptEnhancerHook {
  /**
   * @param {Object} config - Configuration options
   * @param {string} config.mode - 'auto' | 'suggest' | 'disabled'
   * @param {number} config.maxOverheadMs - Maximum allowed overhead in ms (default: 50)
   * @param {number} config.minPromptLength - Minimum words to consider skipping (default: 15)
   * @param {Object} config.context - Project context (stack, conventions, etc.)
   */
  constructor(config = {}) {
    this.config = {
      mode: config.mode || 'suggest',
      maxOverheadMs: config.maxOverheadMs || 50,
      minPromptLength: config.minPromptLength || 15,
      context: config.context || {}
    };

    this.modeDetector = new ModeDetector();
    this.taskClassifier = new TaskClassifier();
    this.templates = new ComponentTemplates(this.config.context);
    this.enhancementMatrix = new EnhancementMatrix();

    // Metrics collection
    this.metrics = {
      totalProcessed: 0,
      autoEnhanced: 0,
      suggested: 0,
      skipped: 0,
      errors: 0,
      avgOverhead: 0
    };
  }

  /**
   * Pre-process and potentially enhance a user prompt
   * @param {string} userPrompt - Original user prompt
   * @param {Object} context - Additional context for enhancement
   * @returns {Promise<Object>} Enhancement result
   */
  async preProcess(userPrompt, context = {}) {
    const startTime = Date.now();

    // Validate input
    if (!userPrompt || userPrompt.trim().length === 0) {
      return {
        original: userPrompt || '',
        enhanced: null,
        action: 'skip',
        mode: 'linear',
        taskType: 'unknown',
        confidence: 0,
        needsConfirmation: false,
        overhead: 0,
        error: 'Empty prompt - nothing to enhance'
      };
    }

    try {
      // Step 1: Analyze prompt structure
      const analysis = this.analyzePrompt(userPrompt);

      // Step 2: Detect mode (Linear vs ToT) - allow override
      let modeResult = this.modeDetector.detect(userPrompt);

      // Override mode if forced via CLI flag
      if (context.forceMode === 'tot' || context.forceMode === 'linear') {
        modeResult = {
          ...modeResult,
          mode: context.forceMode,
          confidence: 1.0,
          reasoning: `Mode forced to ${context.forceMode.toUpperCase()} via CLI flag`
        };
      }

      // Step 3: Classify task type
      const taskType = this.taskClassifier.classify(userPrompt, analysis);

      // Step 4: Decide enhancement action (AUTO/SUGGEST/SKIP)
      const enhancementDecision = this.enhancementMatrix.decide(userPrompt, analysis, modeResult);

      // Step 5: Build enhanced prompt based on decision
      let enhancedPrompt = null;
      let action = enhancementDecision.action;

      if (action === 'auto' || (action === 'suggest' && context.forceEnhance)) {
        enhancedPrompt = this.buildEnhancedPrompt(userPrompt, {
          mode: modeResult.mode,
          taskType,
          components: this.selectComponents(taskType, modeResult.mode),
          analysis,
          paths: modeResult.suggestedPaths || []
        });

        if (action === 'auto') {
          this.metrics.autoEnhanced++;
        } else {
          this.metrics.suggested++;
        }
      } else if (action === 'skip') {
        enhancedPrompt = userPrompt;
        this.metrics.skipped++;
      }

      // Step 6: Calculate overhead
      const overhead = Date.now() - startTime;
      this.updateMetrics(overhead);

      // Performance warning
      if (overhead > this.config.maxOverheadMs) {
        console.warn(`[PromptEnhancer] Overhead ${overhead}ms exceeds limit ${this.config.maxOverheadMs}ms`);
      }

      this.metrics.totalProcessed++;

      return {
        original: userPrompt,
        enhanced: enhancedPrompt,
        action,
        mode: modeResult.mode,
        taskType,
        components: this.selectComponents(taskType, modeResult.mode),
        overhead,
        confidence: analysis.confidence,
        reasoning: modeResult.reasoning,
        needsConfirmation: action === 'suggest' && !context.forceEnhance,
        metadata: {
          framework: 'MAIS-PROMPTS',
          version: '1.0.0',
          timestamp: new Date().toISOString()
        }
      };
    } catch (error) {
      this.metrics.errors++;
      return {
        original: userPrompt,
        enhanced: userPrompt,
        action: 'error',
        error: error.message,
        overhead: Date.now() - startTime
      };
    }
  }

  /**
   * Analyze prompt structure and quality
   * @param {string} prompt - User prompt
   * @returns {Object} Analysis result
   */
  analyzePrompt(prompt) {
    const words = prompt.split(/\s+/).filter(w => w.length > 0);

    const analysis = {
      wordCount: words.length,
      hasContext: /\b(context|project|using|with|in|for|from)\b/i.test(prompt),
      hasObjective: /\b(create|implement|build|fix|design|add|update|remove|refactor)\b/i.test(prompt),
      hasFormat: /\b(as|format|output|provide|return|generate|produce)\b/i.test(prompt),
      hasConstraints: /\b(must|should|need|require|without|using only|ensure|avoid)\b/i.test(prompt),
      hasCodeContext: /\b(function|class|method|module|component|api|endpoint|database)\b/i.test(prompt),
      hasTests: /\b(test|spec|coverage|unit|integration|e2e)\b/i.test(prompt),
      questionType: this.detectQuestionType(prompt)
    };

    // Calculate completeness score (0-1)
    analysis.completeness = this.calculateCompleteness(analysis);

    // Calculate complexity score (0-1)
    analysis.complexity = this.calculateComplexity(prompt);

    // Calculate confidence score (0-1), clamped to prevent > 1.0
    analysis.confidence = Math.min(1, (analysis.completeness * 0.6 + (1 - analysis.complexity * 0.4)));

    return analysis;
  }

  /**
   * Detect question type
   */
  detectQuestionType(prompt) {
    if (/\?/.test(prompt)) {
      if (/\b(how|como)\b/i.test(prompt)) return 'how';
      if (/\b(what|que|cual)\b/i.test(prompt)) return 'what';
      if (/\b(why|por que)\b/i.test(prompt)) return 'why';
      if (/\b(which|cual)\b/i.test(prompt)) return 'which';
      if (/\b(vs|versus|compare|comparar)\b/i.test(prompt)) return 'comparison';
    }
    return 'imperative';
  }

  /**
   * Calculate prompt completeness score
   */
  calculateCompleteness(analysis) {
    let score = 0;
    const weights = {
      wordCount: { check: (a) => a.wordCount >= 15, weight: 0.15 },
      hasContext: { check: (a) => a.hasContext, weight: 0.2 },
      hasObjective: { check: (a) => a.hasObjective, weight: 0.25 },
      hasFormat: { check: (a) => a.hasFormat, weight: 0.15 },
      hasConstraints: { check: (a) => a.hasConstraints, weight: 0.15 },
      hasCodeContext: { check: (a) => a.hasCodeContext, weight: 0.1 }
    };

    for (const [key, config] of Object.entries(weights)) {
      if (config.check(analysis)) {
        score += config.weight;
      }
    }

    return Math.min(1, score);
  }

  /**
   * Calculate prompt complexity score
   */
  calculateComplexity(prompt) {
    let score = 0;

    // Length factor
    const words = prompt.split(/\s+/).length;
    if (words > 50) score += 0.2;
    else if (words > 30) score += 0.1;

    // Multiple tasks
    const taskCount = (prompt.match(/\b(and|y|also|ademas|then|luego)\b/gi) || []).length;
    score += Math.min(0.2, taskCount * 0.05);

    // Technical terms
    const techTerms = (prompt.match(/\b(api|database|auth|security|performance|scalability|architecture)\b/gi) || []).length;
    score += Math.min(0.3, techTerms * 0.05);

    // Decision/choice keywords
    const decisionTerms = (prompt.match(/\b(vs|versus|compare|choose|decide|best|optimal|alternative)\b/gi) || []).length;
    score += Math.min(0.3, decisionTerms * 0.1);

    return Math.min(1, score);
  }

  /**
   * Select active components based on task type and mode
   */
  selectComponents(taskType, mode) {
    const componentMap = {
      code_generation: ['M1', 'A', 'I', 'S1', 'O', 'T'],
      architecture_decision: ['M1', 'A', 'P2', 'S2', 'R'],
      debugging: ['M1', 'I', 'O', 'T'],
      refactoring: ['A', 'S1', 'P2', 'T'],
      documentation: ['M1', 'P1', 'O'],
      research: ['M1', 'P2', 'S2'],
      testing: ['M1', 'I', 'T', 'O'],
      default: ['M1', 'A', 'O']
    };

    let components = componentMap[taskType] || componentMap.default;

    // Add ToT components if in tot mode
    if (mode === 'tot' && !components.includes('P2')) {
      components = [...components, 'P2', 'S2'];
    }

    return components;
  }

  /**
   * Build the enhanced prompt using MAIS-PROMPTS framework
   */
  buildEnhancedPrompt(original, options) {
    const { mode, taskType, components, analysis, paths } = options;
    const sections = [];

    for (const componentKey of components) {
      const component = MAIS_PROMPTS_COMPONENTS[componentKey];
      if (!component) continue;

      const sectionContent = this.templates.generate(component, {
        original,
        analysis,
        mode,
        taskType,
        paths
      });

      if (sectionContent) {
        sections.push({
          key: componentKey,
          name: component.name,
          content: sectionContent
        });
      }
    }

    // Sort by order
    sections.sort((a, b) => {
      const orderA = MAIS_PROMPTS_COMPONENTS[a.key]?.order || 99;
      const orderB = MAIS_PROMPTS_COMPONENTS[b.key]?.order || 99;
      return orderA - orderB;
    });

    // Build final prompt
    const header = this.buildHeader(mode);
    const body = sections.map(s => `## ${s.name}\n\n${s.content}`).join('\n\n');
    const footer = this.buildFooter(original);

    return `${header}\n\n${body}\n\n${footer}`;
  }

  /**
   * Build header for enhanced prompt
   */
  buildHeader(mode) {
    const modeIndicator = mode === 'tot'
      ? '[MAIS-PROMPTS - ToT Mode - Multi-path reasoning enabled]'
      : '[MAIS-PROMPTS - Linear Mode]';
    return `---\n${modeIndicator}\n---`;
  }

  /**
   * Build footer with original intent preservation
   */
  buildFooter(original) {
    return `---\n**Original Request:** ${original}\n---`;
  }

  /**
   * Update metrics
   */
  updateMetrics(overhead) {
    const count = this.metrics.totalProcessed;
    this.metrics.avgOverhead = ((this.metrics.avgOverhead * count) + overhead) / (count + 1);
  }

  /**
   * Get current metrics
   */
  getMetrics() {
    return {
      ...this.metrics,
      config: this.config
    };
  }

  /**
   * Reset metrics
   */
  resetMetrics() {
    this.metrics = {
      totalProcessed: 0,
      autoEnhanced: 0,
      suggested: 0,
      skipped: 0,
      errors: 0,
      avgOverhead: 0
    };
  }
}

module.exports = {
  PromptEnhancerHook,
  MAIS_PROMPTS_COMPONENTS
};
