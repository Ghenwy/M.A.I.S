#!/usr/bin/env node

/**
 * @owner mais_tech_one
 * MAIS+ Prompt Enhancer Hook
 *
 * Hook para UserPromptSubmit que integra el enhancer en el flujo automÃ¡tico.
 * Este script se ejecuta ANTES de que el prompt del usuario llegue al modelo.
 *
 * Usage (from settings.local.json):
 * "UserPromptSubmit": [
 *   {
 *     "matcher": "",
 *     "hooks": [
 *       {
 *         "type": "command",
 *         "command": "node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js"
 *       }
 *     ]
 *   }
 * ]
 *
 * @module prompt-enhancer-hook
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const PromptEnhancer = require('./index');
const { shouldEvaluateForEnhancement } = require('./intent-filter');
const { isCIEvironment, detectMissingCriticalInfo, getMissingInfoInstruction } = require('./environment-detector');

// Configuration
const CONFIG = {
  // Enable/disable auto-enhancement
  enabled: process.env.MAIS_PROMPT_ENHANCER !== 'false',

  // Mode: 'auto' (silent), 'suggest' (ask), 'disabled'
  mode: process.env.MAIS_PROMPT_ENHANCER_MODE || 'suggest',

  // Log enhancements for debugging
  debug: process.env.MAIS_PROMPT_ENHANCER_DEBUG === 'true',

  // Output file for enhanced prompts (read by Claude)
  outputFile: process.env.MAIS_PROMPT_ENHANCER_OUTPUT || path.join(__dirname, '.enhanced-prompt.tmp'),

  // Context file path (project context)
  contextFile: '.claude/Framework/prompt-enhancer-context.json'
};

/**
 * @owner mais_tech_one
 * Load project context
 */
function loadContext() {
  const contextPath = path.join(process.cwd(), CONFIG.contextFile);

  if (fs.existsSync(contextPath)) {
    try {
      return readJson(contextPath);
    } catch (e) {
      return {};
    }
  }

  return {
    stack: 'Node.js/TypeScript',
    framework: 'React',
    testingFramework: 'Jest',
    styleGuide: 'MAIS+ Clean Code Standards'
  };
}

/**
 * @owner mais_tech_one
 * Format output for Claude Code hook system
 */
function formatOutput(result) {
  // Claude Code hooks expect specific output format
  // If we want to modify the prompt, we need to output the modified prompt

  if (result.action === 'skip') {
    // No enhancement needed, exit silently
    if (CONFIG.debug) {
      console.error('[PromptEnhancer] Skipping - prompt is well-structured');
    }
    process.exit(0);
  }

  if (result.action === 'suggest' && result.needsConfirmation) {
    const confidence = result.confidence;
    const isCI = isCIEvironment();
    const missingInfo = detectMissingCriticalInfo(result.original || '', result.analysis || {});

    // Skip if confidence too low (< 75%)
    if (confidence < 0.75) {
      if (CONFIG.debug) {
        console.error(`[PromptEnhancer] Confidence ${confidence} below 75% - skipping`);
      }
      process.exit(0);
    }

    // Determine ACTION instruction based on confidence thresholds
    let actionInstruction;
    if (confidence >= 0.95) {
      actionInstruction = 'APPLY - Incorporate MAIS-PROMPTS structure immediately';
    } else if (confidence >= 0.80) {
      actionInstruction = 'CONSIDER_FAVORABLE - Consider incorporating MAIS-PROMPTS structure';
    } else {
      actionInstruction = 'CONSIDER_QUICK - Briefly consider structure, minimal effort';
    }

    // Adjust for missing critical info
    const missingInfoInstruction = getMissingInfoInstruction(missingInfo, isCI);

    // Output suggestion with ACTION instruction
    console.log(`\n[MAIS-PROMPTS] Enhancement analysis:`);
    console.log(`  Mode: ${result.mode.toUpperCase()}`);
    console.log(`  Task: ${result.taskType}`);
    console.log(`  Confidence: ${confidence.toFixed(2)}`);
    console.log(`  Environment: ${isCI ? 'CI/CD' : 'interactive'}`);
    if (missingInfo.length > 0) {
      console.log(`  Missing: [${missingInfo.join(', ')}]`);
      console.log(`  â†’ ${missingInfoInstruction}`);
    }
    console.log(`  â†’ ${actionInstruction}`);
    console.log('');

    // Exit without modifying - user's original prompt proceeds
    process.exit(0);
  }

  if (result.action === 'auto' || (result.enhanced && result.enhanced !== result.original)) {
    // Write enhanced prompt to output file
    fs.writeFileSync(CONFIG.outputFile, result.enhanced, 'utf8');

    // Output the enhanced prompt for Claude to use
    console.log(result.enhanced);

    if (CONFIG.debug) {
      console.error(`[PromptEnhancer] Enhanced in ${result.overhead}ms`);
      console.error(`[PromptEnhancer] Framework: ${result.metadata?.framework}`);
    }

    process.exit(0);
  }

  // Default: proceed with original prompt
  process.exit(0);
}

/**
 * @owner mais_tech_one
 * Main hook function
 */
async function main() {
  // Read user prompt from stdin (Claude Code provides it this way)
  let userPrompt = '';

  // Check if prompt is provided via stdin
  if (process.stdin.isTTY) {
    // No stdin, check for file or argument
    const args = process.argv.slice(2);

    if (args.length > 0) {
      userPrompt = args.join(' ');
    } else {
      // No prompt provided, exit silently
      process.exit(0);
    }
  } else {
    // Read from stdin
    for await (const chunk of process.stdin) {
      userPrompt += chunk;
    }
    userPrompt = userPrompt.trim();
  }

  // Skip if empty or disabled
  if (!userPrompt || !CONFIG.enabled) {
    process.exit(0);
  }

  // Skip very short prompts (likely commands)
  if (userPrompt.length < 5) {
    process.exit(0);
  }

  // Skip slash commands
  if (userPrompt.startsWith('/')) {
    process.exit(0);
  }

  // NUEVO: Filtro de intencion (antes de cualquier analisis)
  // Filtro 1: Es tecnico?
  // Filtro 2: Es tecnico pero simple?
  const intentCheck = shouldEvaluateForEnhancement(userPrompt);

  if (!intentCheck.shouldEvaluate) {
    if (CONFIG.debug) {
      console.error(`[PromptEnhancer] SKIP: ${intentCheck.message}`);
      console.error(`[PromptEnhancer] Reason: ${intentCheck.reason}`);
    }
    process.exit(0);  // Silencioso, permitir continuar
  }

  if (CONFIG.debug) {
    console.error(`[PromptEnhancer] Passed filters: ${intentCheck.filtersPassed.join(', ')}`);
  }

  try {
    // Load context
    const context = loadContext();

    // Create enhancer
    const enhancer = PromptEnhancer.createEnhancer({
      mode: CONFIG.mode,
      context
    });

    // Enhance the prompt
    const result = await enhancer.preProcess(userPrompt, {
      forceEnhance: CONFIG.mode === 'auto'
    });

    // Format and output
    formatOutput(result);

  } catch (error) {
    // On error, proceed with original prompt
    if (CONFIG.debug) {
      console.error('[PromptEnhancer] Error:', error.message);
    }
    process.exit(0);
  }
}

// Run the hook
main();

