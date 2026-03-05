#!/usr/bin/env node

/**
 * @owner mais_tech_one
 * MAIS+ Prompt Enhancer CLI
 *
 * Command-line interface for the MAIS-PROMPTS enhancer.
 * Based on RESEARCH-03
 *
 * Usage:
 *   node cli.js "implement user authentication"
 *   node cli.js --analyze "compare REST vs GraphQL"
 *   node cli.js --mode "design api architecture"
 */

const PromptEnhancer = require('./index');

/**
 * @owner mais_tech_one
 * Parse command line arguments
 */
function parseArgs(args) {
  const result = {
    prompt: '',
    options: {
      mode: 'suggest',
      forceEnhance: false,
      forceMode: null  // 'linear' or 'tot' if forced
    },
    commands: {
      analyze: false,
      mode: false,
      help: false,
      version: false
    }
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      result.commands.help = true;
    } else if (arg === '--version' || arg === '-v') {
      result.commands.version = true;
    } else if (arg === '--analyze' || arg === '-a') {
      result.commands.analyze = true;
    } else if (arg === '--mode' || arg === '-m') {
      result.commands.mode = true;
    } else if (arg === '--auto') {
      result.options.mode = 'auto';
    } else if (arg === '--force' || arg === '-f') {
      result.options.forceEnhance = true;
    } else if (arg === '--json') {
      result.options.outputFormat = 'json';
    } else if (arg === '--tot') {
      result.options.forceMode = 'tot';
    } else if (arg === '--linear') {
      result.options.forceMode = 'linear';
    } else if (!arg.startsWith('-')) {
      result.prompt += (result.prompt ? ' ' : '') + arg;
    }
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Display help message
 */
function showHelp() {
  console.log(`
MAIS+ Prompt Enhancer v1.0.0
============================

Enhances user prompts using the MAIS-PROMPTS framework.

Usage:
  node cli.js [options] "your prompt here"

Options:
  -h, --help      Show this help message
  -v, --version   Show version information
  -a, --analyze   Only analyze the prompt, don't enhance
  -m, --mode      Show detected mode (linear/tot)
  --auto          Use auto mode (no confirmation)
  -f, --force     Force enhancement even if skip suggested
  --tot           Force Tree-of-Thought mode
  --linear        Force Linear mode
  --json          Output in JSON format

Examples:
  # Basic enhancement
  node cli.js "implement user authentication"

  # Analyze without enhancing
  node cli.js --analyze "compare REST vs GraphQL"

  # Show detected mode
  node cli.js --mode "design microservices architecture"

  # Force ToT mode
  node cli.js --tot "diseñar arquitectura microservicios"

  # Force enhancement with JSON output
  node cli.js --force --json "fix login bug"

Framework: MAIS-PROMPTS
  M - Mission     | A - Architecture | I - Instructions | S - Standards
  P - Persona     | R - Requirements | O - Output       | M - Metrics
  P - Paths (ToT) | T - Tests        | S - Selection
`);
}

/**
 * @owner mais_tech_one
 * Display version
 */
function showVersion() {
  console.log('MAIS+ Prompt Enhancer v1.0.0');
  console.log('Framework: MAIS-PROMPTS');
}

/**
 * @owner mais_tech_one
 * Format analysis output
 */
function formatAnalysis(analysis) {
  const lines = [
    '=== Prompt Analysis ===',
    '',
    `Word Count: ${analysis.analysis.wordCount}`,
    `Completeness: ${(analysis.analysis.completeness * 100).toFixed(0)}%`,
    `Complexity: ${(analysis.analysis.complexity * 100).toFixed(0)}%`,
    '',
    'Detected:',
    `  Mode: ${analysis.mode.mode.toUpperCase()} ${analysis.mode.mode === 'tot' ? '(Tree-of-Thought)' : '(Linear)'}`,
    `  Task Type: ${analysis.taskType}`,
    `  Confidence: ${(analysis.mode.confidence * 100).toFixed(0)}%`,
    '',
    `Active Components: ${analysis.components.join(', ')}`,
    '',
    `Reasoning: ${analysis.mode.reasoning}`
  ];

  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Format mode output
 */
function formatMode(analysis) {
  return `
Mode Detection Result
=====================
Detected Mode: ${analysis.mode.mode.toUpperCase()}
${analysis.mode.mode === 'tot' ? '  (Tree-of-Thought - Multi-path reasoning)' : '  (Linear - Direct execution)'}
Confidence: ${(analysis.mode.confidence * 100).toFixed(0)}%

Reasoning: ${analysis.mode.reasoning}

Suggested Paths: ${analysis.mode.suggestedPaths?.length || 0}
${analysis.mode.suggestedPaths?.map((p, i) => `  ${String.fromCharCode(65 + i)}. ${p.approach}`).join('\n') || ''}
`;
}

/**
 * @owner mais_tech_one
 * Format enhancement result
 */
function formatResult(result, json = false) {
  if (json) {
    return JSON.stringify(result, null, 2);
  }

  const lines = [
    '=== MAIS-PROMPTS Enhancement ===',
    '',
    `Action: ${result.action.toUpperCase()}`,
    `Mode: ${result.mode.toUpperCase()}`,
    `Task Type: ${result.taskType}`,
    `Confidence: ${(result.confidence * 100).toFixed(0)}%`,
    `Overhead: ${result.overhead}ms`,
    '',
    '--- Original Prompt ---',
    result.original,
    '',
    '--- Enhanced Prompt ---',
    result.enhanced
  ];

  if (result.needsConfirmation) {
    lines.push('', '[!] This enhancement requires user confirmation.');
  }

  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Main CLI function
 */
async function main() {
  const args = process.argv.slice(2);
  const parsed = parseArgs(args);

  // Handle commands
  if (parsed.commands.help || args.length === 0) {
    showHelp();
    process.exit(0);
  }

  if (parsed.commands.version) {
    showVersion();
    process.exit(0);
  }

  if (!parsed.prompt) {
    console.error('Error: No prompt provided');
    console.error('Use --help for usage information');
    process.exit(1);
  }

  try {
    // Analyze only
    if (parsed.commands.analyze) {
      const analysis = PromptEnhancer.analyze(parsed.prompt);
      console.log(formatAnalysis(analysis));
      process.exit(0);
    }

    // Mode only
    if (parsed.commands.mode) {
      const analysis = PromptEnhancer.analyze(parsed.prompt);
      console.log(formatMode(analysis));
      process.exit(0);
    }

    // Full enhancement
    const enhancer = PromptEnhancer.createEnhancer(parsed.options);
    const result = await enhancer.preProcess(parsed.prompt, {
      forceEnhance: parsed.options.forceEnhance,
      forceMode: parsed.options.forceMode
    });

    console.log(formatResult(result, parsed.options.outputFormat === 'json'));

    // Show stats
    if (parsed.options.outputFormat !== 'json') {
      const stats = enhancer.getMetrics();
      console.log('\n--- Session Stats ---');
      console.log(`Processed: ${stats.totalProcessed}`);
      console.log(`Avg Overhead: ${stats.avgOverhead.toFixed(2)}ms`);
    }

  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

// Run CLI
main();
