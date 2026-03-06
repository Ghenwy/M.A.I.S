#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Gate Runner v1.0
 * Ejecuta SUCCESS_CRITERIA gates y reporta pass/fail
 *
 * Usage:
 *   node gate-runner.js --plan <PATH> [OPTIONS]
 *
 * Options:
 *   --plan <PATH>      Requerido: ruta al plan JSON o MD
 *   --continue         No parar en primer fallo
 *   --help, -h         Show help
 *
 * Exit codes:
 *   0: All gates PASS
 *   1: At least one gate FAIL
 *   2: Environment error (command not found, etc.)
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const EXIT = {
  SUCCESS: 0,
  FAILURE: 1,
  ENV_ERROR: 2
};

function parseArgs() {
  const args = process.argv.slice(2);
  const params = {
    plan: null,
    continue: false,
    help: false
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--plan' && args[i + 1]) {
      params.plan = args[++i];
    } else if (args[i] === '--continue') {
      params.continue = true;
    } else if (args[i] === '--help' || args[i] === '-h') {
      params.help = true;
    }
  }

  return params;
}

/**
 * @owner mais_tech_excell
 * Parsea YAML frontmatter de markdown
 * Formato esperado:
 * ---
 * gates:
 *   GATE_INIT:
 *     command: npm install
 *     expected: exit_code=0
 *     timeout_sec: 120
 * ---
 */
function parseYAMLFrontmatter(content) {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) return null;

  const yaml = frontmatterMatch[1];
  const result = {};

  // Parser YAML simplificado (solo estructuras basicas)
  const lines = yaml.split('\n');
  let currentKey = null;
  let currentGate = null;

  for (const line of lines) {
    const indent = line.search(/\S/);
    const trimmed = line.trim();

    if (trimmed.startsWith('gates:')) {
      currentKey = 'gates';
      result.gates = {};
    } else if (currentKey === 'gates' && indent === 2 && trimmed.endsWith(':')) {
      // Gate name (ej: "GATE_INIT:")
      const gateName = trimmed.replace(':', '');
      currentGate = gateName;
      result.gates[gateName] = {};
    } else if (currentGate && indent === 4) {
      // Gate property (ej: "command: npm install")
      const [key, ...valueParts] = trimmed.split(':');
      const value = valueParts.join(':').trim();
      result.gates[currentGate][key.trim()] = isNaN(value) ? value : parseInt(value);
    }
  }

  return result;
}

/**
 * @owner mais_tech_excell
 * Load gates from JSON format
 */
function loadGatesFromJson(plan) {
  const gates = [];

  function search(obj, prefix = '') {
    if (!obj || typeof obj !== 'object') return;

    if (obj.command && obj.expected) {
      gates.push({
        name: obj.name || prefix,
        command: obj.command,
        expected: obj.expected,
        timeout_sec: obj.timeout_sec || 60,
        retry: obj.retry || 0,
        artifacts: obj.artifacts || []
      });
      return;
    }

    if (obj.success_criteria) {
      for (const [gateName, gate] of Object.entries(obj.success_criteria)) {
        if (gate.command) {
          gates.push({
            name: gateName.replace('GATE_', ''),
            command: gate.command,
            expected: gate.expected || 'exit_code=0',
            timeout_sec: gate.timeout_sec || 60,
            retry: gate.retry || 0,
            artifacts: gate.artifacts || []
          });
        }
      }
    }

    for (const [k, v] of Object.entries(obj)) {
      if (k !== 'success_criteria') {
        search(v, prefix ? `${prefix}.${k}` : k);
      }
    }
  }

  search(plan);
  return gates;
}

/**
 * @owner mais_tech_excell
 * Load gates from YAML frontmatter format
 */
function loadGatesFromYaml(frontmatter) {
  if (!frontmatter?.gates) return [];
  return Object.entries(frontmatter.gates).map(([name, gate]) => ({
    name: name.replace('GATE_', ''),
    command: gate.command,
    expected: gate.expected || 'exit_code=0',
    timeout_sec: gate.timeout_sec || 60,
    retry: gate.retry || 0,
    artifacts: gate.artifacts || []
  }));
}

/**
 * @owner mais_tech_excell
 * Load gates from legacy Markdown format
 */
function loadGatesFromMarkdown(content) {
  const gates = [];
  const lines = content.split('\n');
  let currentGate = null;

  for (const line of lines) {
    const match = line.match(/^###\s+GATE_(\w+)/);
    if (match) {
      if (currentGate) gates.push(currentGate);
      currentGate = {
        name: match[1],
        command: null,
        expected: 'exit_code=0',
        timeout_sec: 60,
        retry: 0,
        artifacts: []
      };
    } else if (currentGate) {
      const cmdMatch = line.match(/command:\s*(.+)/);
      if (cmdMatch) currentGate.command = cmdMatch[1].trim();

      const expMatch = line.match(/expected:\s*(.+)/);
      if (expMatch) currentGate.expected = expMatch[1].trim();

      const tmMatch = line.match(/timeout_sec:\s*(\d+)/);
      if (tmMatch) currentGate.timeout_sec = parseInt(tmMatch[1]);

      const rtMatch = line.match(/retry:\s*(\d+)/);
      if (rtMatch) currentGate.retry = parseInt(rtMatch[1]);
    }
  }

  if (currentGate) gates.push(currentGate);
  return gates;
}

/**
 * @owner mais_tech_excell
 * Carga gates desde un plan (JSON o MD)
 */
function loadGates(planPath) {
  const content = fs.readFileSync(planPath, 'utf8');

  // JSON format
  if (planPath.endsWith('.json')) {
    const plan = JSON.parse(content);
    return loadGatesFromJson(plan);
  }

  // YAML frontmatter format (preferred)
  const frontmatter = parseYAMLFrontmatter(content);
  if (frontmatter?.gates) {
    return loadGatesFromYaml(frontmatter);
  }

  // Legacy Markdown parser (fallback)
  return loadGatesFromMarkdown(content);
}

/**
 * @owner mais_tech_excell
 * Parsea expresion expected y valida contra output
 * Soporta: exit_code=0, coverage>=40, exit_code=0 AND coverage>=40
 */
function parseExpected(expected) {
  if (!expected) return { type: 'simple', conditions: [] };

  const conditions = [];
  const parts = expected.split(/\s+AND\s+/i);

  for (const part of parts) {
    const trimmed = part.trim();
    // Pattern: field operator value
    const match = trimmed.match(/^(\w+)\s*(>=|<=|==|=|!=|>|<)\s*(.+)$/);
    if (match) {
      conditions.push({
        field: match[1],
        operator: match[2],
        value: match[3].replace(/['"]/g, '')
      });
    }
  }

  return { type: conditions.length > 1 ? 'compound' : 'simple', conditions };
}

/**
 * @owner mais_tech_excell
 * Evalua condiciones expected contra resultado de ejecucion
 */
function validateExpected(output, exitCode, expected) {
  const parsed = parseExpected(expected);
  if (parsed.conditions.length === 0) return { valid: true };

  for (const cond of parsed.conditions) {
    let actualValue;

    // Determinar valor actual
    if (cond.field === 'exit_code') {
      actualValue = exitCode;
    } else {
      // Buscar en output (formato: "coverage: 45%" o JSON)
      const numMatch = output.match(new RegExp(`${cond.field}[\\s:]+(\\d+(?:\\.\\d+)?)`, 'i'));
      if (numMatch) {
        actualValue = parseFloat(numMatch[1]);
      } else {
        // Intentar parsear como JSON
        try {
          const json = JSON.parse(output);
          actualValue = json[cond.field];
        } catch (e) {
          actualValue = null;
        }
      }
    }

    // Evaluar condicion
    const expectedValue = isNaN(cond.value) ? cond.value : parseFloat(cond.value);
    let conditionMet = false;

    switch (cond.operator) {
      case '=':
      case '==':
        conditionMet = actualValue == expectedValue;
        break;
      case '!=':
        conditionMet = actualValue != expectedValue;
        break;
      case '>=':
        conditionMet = actualValue >= expectedValue;
        break;
      case '<=':
        conditionMet = actualValue <= expectedValue;
        break;
      case '>':
        conditionMet = actualValue > expectedValue;
        break;
      case '<':
        conditionMet = actualValue < expectedValue;
        break;
    }

    if (!conditionMet) {
      return { valid: false, failedCondition: cond, actualValue };
    }
  }

  return { valid: true };
}

/**
 * @owner mais_tech_excell
 * Ejecuta un gate individual
 */
function executeGate(gate) {
  const result = {
    name: gate.name,
    status: 'PENDING',
    output: '',
    error: null,
    duration_ms: 0,
    validation: null
  };

  if (!gate.command) {
    result.status = 'SKIPPED';
    return result;
  }

  const start = Date.now();
  const maxAttempts = gate.retry + 1;
  let lastExitCode = 0;
  let lastOutput = '';

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      lastOutput = execSync(gate.command, {
        encoding: 'utf8',
        timeout: gate.timeout_sec * 1000,
        stdio: ['pipe', 'pipe', 'pipe']
      });
      lastExitCode = 0;
      result.output = lastOutput;
      result.duration_ms = Date.now() - start;

      // Validar expected si existe
      if (gate.expected) {
        const validation = validateExpected(lastOutput, lastExitCode, gate.expected);
        result.validation = validation;
        if (validation.valid) {
          result.status = 'PASS';
        } else {
          result.status = 'FAIL';
          result.error = `Condition failed: ${validation.failedCondition.field} ${validation.failedCondition.operator} ${validation.failedCondition.value} (got: ${validation.actualValue})`;
          if (attempt < maxAttempts - 1) continue;
        }
      } else {
        result.status = 'PASS';
      }
      return result;
    } catch (e) {
      result.duration_ms = Date.now() - start;
      lastExitCode = e.status || 1;
      lastOutput = e.stdout || e.message;
      result.output = lastOutput;

      if (e.status === null || e.errno === 'ENOENT') {
        result.status = 'ENV_ERROR';
        result.error = e.message;
        return result;
      }

      // Incluso con exit code != 0, validar expected
      if (gate.expected) {
        const validation = validateExpected(lastOutput, lastExitCode, gate.expected);
        result.validation = validation;
        if (validation.valid) {
          result.status = 'PASS';
          return result;
        }
      }

      if (attempt < maxAttempts - 1) continue;

      result.status = 'FAIL';
      result.error = e.stderr || e.message;
    }
  }

  return result;
}

/**
 * @owner mais_tech_excell
 * Verifica artifacts generados
 */
function checkArtifacts(gate, workingDir) {
  return gate.artifacts.map(a => {
    const p = path.join(workingDir, a);
    const exists = fs.existsSync(p);
    return {
      path: a,
      exists,
      type: exists ? (fs.statSync(p).isDirectory() ? 'dir' : 'file') : 'missing'
    };
  });
}

/**
 * @owner mais_tech_excell
 * Ejecuta todos los gates
 */
async function run(params) {
  const gates = loadGates(params.plan);

  if (gates.length === 0) {
    console.log('No gates found in plan');
    return EXIT.SUCCESS;
  }

  console.log(`MAIS+ Gate Runner`);
  console.log(`=================`);
  console.log(`Plan: ${params.plan}`);
  console.log(`Gates: ${gates.length}`);
  console.log('');

  const workingDir = path.dirname(path.resolve(params.plan));
  const results = [];

  for (const gate of gates) {
    console.log(`\n[${results.length + 1}/${gates.length}] GATE_${gate.name}`);
    console.log(`  Command: ${gate.command || '(none)'}`);

    const result = executeGate(gate);
    results.push(result);

    const icons = {
      PASS: '[PASS]',
      FAIL: '[FAIL]',
      ENV_ERROR: '[ENV_ERROR]',
      SKIPPED: '[SKIP]'
    };

    console.log(`  Status: ${icons[result.status]} (${result.duration_ms}ms)`);

    if (result.error) {
      console.log(`  Error: ${result.error}`);
    }

    if (result.validation && !result.validation.valid) {
      console.log(`  Validation: ${result.validation.failedCondition.field} ${result.validation.failedCondition.operator} ${result.validation.failedCondition.value} (got: ${result.validation.actualValue})`);
    }

    if (gate.artifacts.length > 0) {
      console.log(`  Artifacts:`);
      for (const a of checkArtifacts(gate, workingDir)) {
        console.log(`    ${a.exists ? '[OK]' : '[MISSING]'} ${a.path} (${a.type})`);
      }
    }

    if ((result.status === 'FAIL' || result.status === 'ENV_ERROR') && !params.continue) {
      console.log('\nStopped. Use --continue to run all gates.');
      return result.status === 'FAIL' ? EXIT.FAILURE : EXIT.ENV_ERROR;
    }
  }

  // Summary
  const summary = results.reduce((acc, r) => {
    if (r.status === 'PASS') acc.pass++;
    else if (r.status === 'FAIL') acc.fail++;
    else if (r.status === 'ENV_ERROR') acc.env++;
    else acc.skip++;
    return acc;
  }, { pass: 0, fail: 0, env: 0, skip: 0 });

  console.log('\n=== SUMMARY ===');
  console.log(`Total: ${results.length}`);
  console.log(`[PASS] Passed: ${summary.pass}`);
  console.log(`[FAIL] Failed: ${summary.fail}`);
  console.log(`[ENV_ERROR] Env Error: ${summary.env}`);
  console.log(`[SKIP] Skipped: ${summary.skip}`);

  return summary.fail > 0 ? EXIT.FAILURE : (summary.env > 0 ? EXIT.ENV_ERROR : EXIT.SUCCESS);
}

function showHelp() {
  console.log(`
MAIS+ Gate Runner v1.0

USAGE:
  node gate-runner.js --plan <PATH> [OPTIONS]

OPTIONS:
  --plan <PATH>     Required: path to plan file (JSON or MD)
  --continue        Don't stop on first failure
  --help, -h        Show this help

EXIT CODES:
  0: All gates PASS
  1: At least one gate FAIL
  2: Environment error (command not found)

SUPPORTED FORMATS:
  - JSON plans with success_criteria
  - Markdown with YAML frontmatter
  - Legacy markdown with ### GATE_X sections

EXAMPLES:
  node gate-runner.js --plan ./my-plan.json
  node gate-runner.js --plan ./my-plan.md --continue
`);
}

async function main() {
  const params = parseArgs();

  if (params.help) {
    showHelp();
    process.exit(0);
  }

  if (!params.plan) {
    console.error('ERROR: --plan is required');
    console.error('Usage: node gate-runner.js --plan <PATH>');
    process.exit(1);
  }

  if (!fs.existsSync(params.plan)) {
    console.error(`ERROR: Plan file not found: ${params.plan}`);
    process.exit(1);
  }

  try {
    const code = await run(params);
    process.exit(code);
  } catch (e) {
    console.error(`ERROR: ${e.message}`);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

// Export for programmatic use
module.exports = {
  run,
  loadGates,
  executeGate,
  validateExpected,
  parseExpected
};
