#!/usr/bin/env node

/**
 * @owner mais_tech_one
 * MAIS+ Prompt Enhancer - UserPromptSubmit Hook
 *
 * Este hook analiza el prompt del usuario y genera sugerencias de mejora.
 * NO modifica el prompt directamente (Claude Code hooks no lo permiten).
 *
 * En su lugar, muestra al usuario si el prompt podrÃ­a beneficiarse de enhancement.
 *
 * Modes (via environment variable MAIS_PROMPT_ENHANCER_MODE):
 * - 'suggest' (default): Muestra sugerencia pero permite continuar
 * - 'auto': Intenta auto-enhance (requiere soporte adicional)
 * - 'disabled': No hace nada
 *
 * @module prompt-enhancer-hook
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

// Only import if available
let PromptEnhancer = null;
try {
  PromptEnhancer = require('./index');
} catch (e) {
  // Module not available, exit silently
  process.exit(0);
}

// Configuration from environment
const CONFIG = {
  enabled: process.env.MAIS_PROMPT_ENHANCER !== 'false',
  mode: process.env.MAIS_PROMPT_ENHANCER_MODE || 'suggest',
  debug: process.env.MAIS_PROMPT_ENHANCER_DEBUG === 'true',
  logFile: path.join(__dirname, '.prompt-analysis.log')
};

/**
 * @owner mais_tech_one
 * Log analysis for later review
 */
function logAnalysis(prompt, analysis) {
  const entry = {
    timestamp: new Date().toISOString(),
    prompt: prompt.substring(0, 100),
    mode: analysis.mode,
    taskType: analysis.taskType,
    confidence: analysis.confidence,
    action: analysis.action
  };

  try {
    let log = [];
    if (fs.existsSync(CONFIG.logFile)) {
      log = readJson(CONFIG.logFile, []);
    }
    log.push(entry);
    // Keep last 100 entries
    log = log.slice(-100);
    fs.writeFileSync(CONFIG.logFile, JSON.stringify(log, null, 2));
  } catch (e) {
    // Ignore logging errors
  }
}

/**
 * @owner mais_tech_one
 * Main hook function
 */
async function main() {
  if (!CONFIG.enabled || !PromptEnhancer) {
    process.exit(0);
  }

  // Read prompt from stdin
  let userPrompt = '';
  try {
    if (process.stdin.isTTY) {
      process.exit(0);
    }

    for await (const chunk of process.stdin) {
      userPrompt += chunk;
    }
    userPrompt = userPrompt.trim();
  } catch (e) {
    process.exit(0);
  }

  // Skip if empty or too short
  if (!userPrompt || userPrompt.length < 10) {
    process.exit(0);
  }

  // Skip slash commands
  if (userPrompt.startsWith('/')) {
    process.exit(0);
  }

  // Skip code blocks (likely pasted code)
  if (userPrompt.includes('```') && userPrompt.split('```').length > 2) {
    process.exit(0);
  }

  try {
    // Analyze the prompt
    const analysis = PromptEnhancer.analyze(userPrompt);

    // Log for analytics
    logAnalysis(userPrompt, analysis);

    // Only suggest if action would be 'suggest' or 'auto'
    if (analysis.mode.mode === 'tot') {
      // ToT mode detected - always useful to mention
      console.error('');
      console.error('â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”');
      console.error('â”‚ [MAIS-PROMPTS] Tree-of-Thought mode detected           â”‚');
      console.error('â”‚                                                         â”‚');
      console.error(`â”‚ Task: ${analysis.taskType.padEnd(47)}â”‚`);
      console.error(`â”‚ Confidence: ${(analysis.mode.confidence * 100).toFixed(0)}%`.padEnd(57) + 'â”‚');
      console.error('â”‚                                                         â”‚');
      console.error('â”‚ Use /enhance to get structured exploration paths        â”‚');
      console.error('â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜');
      console.error('');
    }

    // Exit 0 to allow prompt to proceed
    process.exit(0);

  } catch (error) {
    if (CONFIG.debug) {
      console.error('[PromptEnhancer] Error:', error.message);
    }
    process.exit(0);
  }
}

main();

