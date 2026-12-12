/**
 * Cascade v2.0 Hook - Context Provider
 *
 * Genera prompts de contexto para hooks de Claude Code.
 * Detecta escenario automaticamente usando weighted pattern matching.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0
 */

const fs = require('fs');
const path = require('path');
const { CASCADE_CONFIG } = require('./cascade-config.js');
const logger = require('./cascade-logger.js');
const { buildMemoryDigest } = require('./memory-digest.js');

/**
 * Builds a compact navigation map from context_tree.json.
 * Injected into additionalContext for hook-mode invocations.
 * Format is human-readable for Claude to parse quickly.
 * @returns {string} Formatted tree section, or '' on error
 */
function buildTreeSection() {
  const treePath = path.join(__dirname, 'context_tree.json');
  if (!fs.existsSync(treePath)) return '';

  try {
    const tree = JSON.parse(fs.readFileSync(treePath, 'utf8'));
    let section = '\n---\n**MAIS+ Navigation Map** (context_tree.json)\n\n';
    section += `Framework: ${tree.project || 'MAIS+ Framework'}\n\n`;

    // Root node
    const root = tree.root;
    section += `[${root.node_id}] ${root.file}`;
    if (root.end_line) section += ` (L1-${root.end_line})`;
    section += `\n  ${root.summary}\n\n`;

    // Primary children with their summaries
    for (const child of (root.children || [])) {
      section += `  [${child.node_id}] ${child.file}`;
      if (child.end_line) section += ` (L1-${child.end_line})`;
      section += `\n    ${child.summary}\n`;

      // Level-2 children (sub-nodes)
      for (const grandchild of (child.children || [])) {
        section += `    [${grandchild.node_id}] ${grandchild.file}`;
        section += `\n      ${grandchild.summary}\n`;
      }
    }

    // Auxiliary
    if (tree.auxiliary) {
      const aux = tree.auxiliary;
      section += `\n  [${aux.node_id}] ${aux.file}\n    ${aux.summary}\n`;
    }

    section += '\n---\n';
    return section;
  } catch (e) {
    logger.warn(`buildTreeSection: failed to load context_tree.json: ${e.message}`);
    return '';
  }
}

/**
 * Genera prompt de contexto basado en trigger y user input
 */
function generateCascadePrompt(trigger_type, user_input = '') {
  const scenario = detectScenario(trigger_type, user_input);
  const scenario_config = CASCADE_CONFIG.scenarios[scenario] || CASCADE_CONFIG.scenarios.session_start;

  // Log prompt generation
  logger.info(`Generating prompt for scenario: ${scenario}`);

  let prompt = `**CLAUDE CASCADE - Context for: ${scenario}**\n\n`;
  prompt += `Scenario: ${scenario_config.description}\n\n`;
  prompt += `Read these files in order:\n\n`;

  for (const module_key of scenario_config.read) {
    const module = CASCADE_CONFIG.modules[module_key];
    if (!module) continue;

    const num = scenario_config.read.indexOf(module_key) + 1;
    prompt += `${num}. ${module_key.toUpperCase()}\n`;
    prompt += `   Path: ${module.path}\n`;
    prompt += `   Description: ${module.description}\n`;
    if (module.hint) prompt += `   HINT: ${module.hint}\n`;
    prompt += `\n`;
  }

  // Add scenario-specific hint
  if (scenario_config.hint) {
    prompt += `**Note**: ${scenario_config.hint}\n`;
  }

  return prompt;
}

/**
 * Detecta escenario usando weighted pattern matching
 * Mas robusto que keyword matching simple
 */
function detectScenario(trigger_type, user_input) {
  // Exact matches por trigger (priority: HIGH)
  if (trigger_type === 'tool_call:Task') return 'agent_execution';
  if (trigger_type === 'tool_call:Skill') return 'skill_invocation';
  if (trigger_type === 'session_init' || trigger_type === 'session_start') return 'session_start';

  // Command detection
  if (user_input?.match(/^\/mais_\w+/)) return 'command_execution';
  if (user_input?.match(/^\/\w+/)) return 'skill_invocation';

  // Weighted pattern matching
  const patterns = [
    // Agent patterns (weight: 15)
    { regex: /\b(launch|dispatch|spawn|execute)\s+(agent|subagent)\b/i, scenario: 'agent_execution', weight: 15 },
    { regex: /\b(mais_\w+)\s+agent\b/i, scenario: 'agent_execution', weight: 15 },
    { regex: /\bTask\s+tool\b/i, scenario: 'agent_execution', weight: 12 },

    // Command patterns (weight: 12)
    { regex: /\b\/mais_\w+\b/i, scenario: 'command_execution', weight: 12 },
    { regex: /\b(execute|run)\s+(plan|prd|executor)\b/i, scenario: 'command_execution', weight: 10 },
    { regex: /\b(workflow|pipeline)\b/i, scenario: 'command_execution', weight: 8 },

    // Skill patterns (weight: 10)
    { regex: /\buse\s+(skill|mais-\w+)\b/i, scenario: 'skill_invocation', weight: 10 },
    { regex: /\b(invoke|call)\s+skill\b/i, scenario: 'skill_invocation', weight: 10 },

    // Testing patterns (weight: 8)
    { regex: /\b(test|testing|e2e|unit|spec)\b/i, scenario: 'testing', weight: 8 },
    { regex: /\b(quality|qa|gate)\s*(check|validate|run)?\b/i, scenario: 'testing', weight: 7 },

    // Debug patterns (weight: 6)
    { regex: /\b(debug|fix|error|exception|traceback)\b/i, scenario: 'debugging', weight: 6 },
    { regex: /\b(analyze|investigate)\s+(issue|bug|error)\b/i, scenario: 'debugging', weight: 7 },

    // Frontend patterns (weight: 5) - rutes to skill
    { regex: /\b(react|vue|component|ui|ux|css|tailwind)\b/i, scenario: 'skill_invocation', weight: 5 },

    // Backend patterns (weight: 5) - routes to skill
    { regex: /\b(api|backend|database|server|endpoint)\b/i, scenario: 'skill_invocation', weight: 5 }
  ];

  const input = user_input?.toLowerCase() || '';
  const scores = {};

  for (const pattern of patterns) {
    if (pattern.regex.test(input)) {
      scores[pattern.scenario] = (scores[pattern.scenario] || 0) + pattern.weight;
    }
  }

  // Encontrar scenario con mayor score
  let maxScore = 0;
  let detectedScenario = 'session_start';

  for (const [scenario, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      detectedScenario = scenario;
    }
  }

  // Threshold: si no hay match significativo, default a session_start
  const threshold = CASCADE_CONFIG.detection_weights?.threshold || 5;
  if (maxScore < threshold) {
    return 'session_start';
  }

  // Log scenario detection
  logger.debug(`Scenario detected: ${detectedScenario} for trigger: ${trigger_type}`);

  return detectedScenario;
}

/**
 * Obtiene informacion de modulos para un escenario
 */
function getModulesForScenario(scenario) {
  const scenario_config = CASCADE_CONFIG.scenarios[scenario];
  if (!scenario_config) return [];

  return scenario_config.read.map(key => ({
    key,
    ...CASCADE_CONFIG.modules[key]
  })).filter(m => m.path);
}

/**
 * Build the JSON a Claude Code hook must print to add context.
 * Context is only accepted inside hookSpecificOutput, with the event name.
 */
function buildHookOutput(trigger_type, user_input = '') {
  const isSubagent = trigger_type === 'tool_call:Task';
  const prompt = generateCascadePrompt(trigger_type, user_input);
  const parts = [prompt];
  if (!isSubagent) {
    parts.push(buildTreeSection());
  }
  const digest = buildMemoryDigest();
  if (digest) {
    parts.push(`\n${digest}\n`);
  }
  return {
    hookSpecificOutput: {
      hookEventName: isSubagent ? 'SubagentStart' : 'SessionStart',
      additionalContext: parts.join('')
    }
  };
}

/**
 * CLI interface
 */
function main() {
  const args = process.argv.slice(2);
  const trigger_type = args[0] || 'session_start';
  const user_input = args.slice(1).join(' ');

  const isHookMode = trigger_type === 'session_start' ||
                     trigger_type === 'session_init' ||
                     trigger_type === 'tool_call:Task';

  if (isHookMode) {
    // stdout is the hook result: one JSON document
    const hookOutput = buildHookOutput(trigger_type, user_input);
    process.stdout.write(`${JSON.stringify(hookOutput)}\n`);
  } else {
    // Plain text for manual testing
    const prompt = generateCascadePrompt(trigger_type, user_input);
    process.stdout.write(`${prompt}\n`);
  }
}

// Export for module usage
module.exports = {
  generateCascadePrompt,
  buildHookOutput,
  detectScenario,
  getModulesForScenario,
  buildTreeSection,
  CASCADE_CONFIG
};

// CLI entry point
if (require.main === module) {
  main();
}
