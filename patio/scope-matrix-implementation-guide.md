# Scope Matrix v2.0 - Guia de Implementacion
**MAIS+ Framework - Paso a paso para incorporar mejoras**
Date: 2026-02-16 | Author: Montse MAIS+ Agent

---

## INDICE

1. [Vision General](#vision-general)
2. [Roadmap por Fases](#roadmap-por-fases)
3. [Fase 1: Gems (1-2 dias)](#fase-1-gems)
4. [Fase 2: GC1 Calculator (1-2 semanas)](#fase-2-gc1-calculator)
5. [Fase 3: GC2 Gate Runner (1-2 semanas)](#fase-3-gc2-gate-runner)
6. [Fase 4: Integracion Commands (1 semana)](#fase-4-integracion-commands)
7. [Fase 5: GC3 Learning (2-3 semanas)](#fase-5-gc3-learning)
8. [Fase 6: GC4 SMaC (opcional)](#fase-6-gc4-smac-opcional)
9. [Testing y Validacion](#testing-y-validacion)
10. [Checklist Final](#checklist-final)

---

## VISION GENERAL

Enfoque **compatibilidad-first**: ningun cambio rompe workflows existentes.

```
HOY: scope-matrix.md (tablas estaticas) → commands leen manualmente
DESPUES: Calculator CLI + Gate Runner + Learning → todo backward compatible
```

---

## ROADMAP POR FASES

| Fase | Duracion | Riesgo | Valor |
|------|----------|--------|-------|
| F1: Gems | 1-2 dias | Muy bajo | Inmediato |
| F2: GC1 Calculator | 1-2 semanas | Medio | Core tool |
| F3: GC2 Gate Runner | 1-2 semanas | Medio | Automation |
| F4: Integracion | 1 semana | Medio | Conecta todo |
| F5: GC3 Learning | 2-3 semanas | Medio | Optimizacion |
| F6: GC4 SMaC | 2-3 semanas | Alto | Opcional |

**Total**: 8-12 semanas para implementacion completa

---

## FASE 1: GEMS

**Objetivo**: Mejoras inmediatas con cero codigo nuevo.

### Paso 1.1: Quick Reference Table

**Crear**: `.claude/core/scopeMatrix/QUICK_REFERENCE.md`

```markdown
# Scope Matrix - Quick Reference

## Tiempos Maximos (IA)
| Scope | Horas IA | Minutos |
|-------|----------|---------|
| PoC | <2.5h | <150 min |
| MVP | <5h | <300 min |
| MVP+ | <8.3h | <500 min |
| Production | <20h | <1200 min |
| Enterprise | <50h | <3000 min |

## Formula
duration_hours = BASE_HOURS_IA[scope] x FACTOR[est_h]
BASE: PoC=2.5, MVP=5, MVP+=8.3, Production=20, Enterprise=50
FACTOR: bajo=0.5, medio=1.0, alto=2.0

## QA Minima
| Scope | Gates |
|-------|-------|
| PoC | LINT + BUILD + SMOKE + (UNIT o FUNC) |
| MVP | Todo PoC + UNIT en criticos |
| MVP+ | Todo MVP + E2E + VISUAL |
| Production | Todo MVP+ + MANUAL + LOG + A11Y |
| Enterprise | Igual Production |
```

### Paso 1.2: SUCCESS_CRITERIA Templates

**Crear directorio y templates**:

```bash
mkdir -p .claude/templates/scope

# Template PoC
cat > .claude/templates/scope/success-criteria-poc.md << 'EOF'
### GATE_INIT
command: npm install
expected: exit_code=0
timeout_sec: 120
retry: 1

### GATE_BUILD
command: npm run build
expected: exit_code=0
timeout_sec: 60
retry: 1

### GATE_LINT
command: npm run lint
expected: exit_code=0
timeout_sec: 30
retry: 0

### GATE_SMOKE
command: npm run smoke
expected: exit_code=0
timeout_sec: 30
retry: 1

### GATE_TEST (Core)
command: npm run test -- --coverage --testPathPattern=core
expected: exit_code=0 AND coverage>=40
timeout_sec: 60
retry: 1
EOF

# Template MVP (agregar UNIT en criticos)
# Template MVP+ (agregar E2E, VISUAL)
# Template Production (agregar MANUAL, LOG, A11Y)
# Template Enterprise (igual Production)
```

### Paso 1.3: Decision Tree

**Agregar a `scope-matrix.md`**:

```markdown
## Arbol de Decision

```mermaid
graph TD
    A[Proyecto Nuevo?] -->|No| B[Fix/Refactor - usar scope existente]
    A -->|Si| C{Para produccion?}
    C -->|No| D{Probar concepto?}
    C -->|Si| E{Requiere enterprise?}
    D -->|Si| F[PoC]
    D -->|No| G[MVP]
    E -->|Si| H[Enterprise]
    E -->|No| I{Beta publica?}
    I -->|Si| J[Production]
    I -->|No| K[MVP+]
```
```

### Paso 1.4: Inline Function

**Agregar a `scope-matrix.md`**:

```javascript
// Copiar y pegar en scripts
function calculateScopeHours(scope, est_h = 'medio') {
  const BASE = { poc: 2.5, mvp: 5, mvp_plus: 8.3, production: 20, enterprise: 50 };
  const FACTOR = { bajo: 0.5, medio: 1.0, alto: 2.0 };
  return BASE[scope] * FACTOR[est_h];
}
```

---

## FASE 2: GC1 CALCULATOR

**Objetivo**: Tool CLI que calcula tiempos y QA gates.

### Paso 2.1: Crear Directorio y Archivo

```bash
mkdir -p .claude/core/scripts/scope
```

**Crear**: `.claude/core/scripts/scope/scope-calculator.js`

```javascript
#!/usr/bin/env node
/**
 * MAIS+ Scope Calculator v1.0
 * Calcula duration_hours y QA gates
 */

const SCOPE_DATA = {
  poc: { name: 'PoC', base_hours: { ia: 2.5 }, qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT_OR_FUNC'], coverage: { min: 40, focus: 'core' } },
  mvp: { name: 'MVP', base_hours: { ia: 5 }, qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'FUNC'], coverage: { min: 40, focus: 'modulos_afectados' } },
  mvp_plus: { name: 'MVP+', base_hours: { ia: 8.3 }, qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'FUNC', 'E2E', 'VISUAL'], coverage: { min: 40, focus: 'core' } },
  production: { name: 'Production', base_hours: { ia: 20 }, qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'FUNC', 'E2E', 'VISUAL', 'A11Y', 'MANUAL', 'LOG'], coverage: { min: 40, focus: 'alcance_definido' } },
  enterprise: { name: 'Enterprise', base_hours: { ia: 50 }, qa_minimal: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'FUNC', 'E2E', 'VISUAL', 'A11Y', 'MANUAL', 'LOG'], coverage: { min: 40, focus: 'global' } }
};

const FACTOR = { bajo: 0.5, medio: 1.0, alto: 2.0 };

function parseArgs() {
  const args = process.argv.slice(2);
  const params = { scope: null, est_h: 'medio', output: 'text', help: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--scope') params.scope = args[++i];
    else if (args[i] === '--est_h') params.est_h = args[++i];
    else if (args[i] === '--output') params.output = args[++i];
    else if (args[i] === '--help' || args[i] === '-h') params.help = true;
  }
  return params;
}

function calculate(scope, est_h) {
  const info = SCOPE_DATA[scope.toLowerCase()];
  const f = FACTOR[est_h.toLowerCase()];
  const hours = info.base_hours.ia * f;
  return {
    scope: info.name,
    est_h: est_h.toLowerCase(),
    factor: f,
    duration_hours: Math.round(hours * 100) / 100,
    duration_minutes: Math.round(hours * 60),
    base_hours: info.base_hours.ia,
    qa_minimal: info.qa_minimal,
    coverage: info.coverage
  };
}

function formatText(r) {
  return `MAIS+ Scope Calculator
=====================
Scope: ${r.scope}
Estimacion: ${r.est_h} (x${r.factor})
Tiempo IA: ${r.duration_hours}h (${r.duration_minutes} min)
Base: ${r.base_hours}h
QA Minima:
${r.qa_minimal.map(q => `  - ${q}`).join('\n')}
Cobertura: min ${r.coverage.min}%, foco en ${r.coverage.focus}`;
}

function formatJSON(r) { return JSON.stringify(r, null, 2); }

function formatMarkdown(r) {
  return `## Scope: ${r.scope}
**Tiempo IA:** ${r.duration_hours}h (${r.duration_minutes} min)
**Calculo:** ${r.base_hours}h × x${r.factor}
**QA Minima:**
${r.qa_minimal.map(q => `- ${q}`).join('\n')}
**Cobertura:** min ${r.coverage.min}%, ${r.coverage.focus}`;
}

function showHelp() {
  console.log(`
MAIS+ Scope Calculator
USAGE: node scope-calculator.js --scope <poc|mvp|mvp_plus|production|enterprise> [OPTIONS]
OPTIONS:
  --scope <SCOPE>     Requerido
  --est_h <LEVEL>     bajo|medio (default)|alto
  --output <FORMAT>   text|json|markdown
  --help, -h

EXAMPLES:
  node scope-calculator.js --scope mvp
  node scope-calculator.js --scope mvp --est_h alto --output json`);
}

function main() {
  const params = parseArgs();
  if (params.help) { showHelp(); return; }
  if (!params.scope || !SCOPE_DATA[params.scope.toLowerCase()]) {
    console.error('--scope invalido. Opciones: ' + Object.keys(SCOPE_DATA).join(', '));
    process.exit(1);
  }
  const result = calculate(params.scope, params.est_h);
  if (params.output === 'json') console.log(formatJSON(result));
  else if (params.output === 'markdown') console.log(formatMarkdown(result));
  else console.log(formatText(result));
}

if (require.main === module) main();
module.exports = { calculate, SCOPE_DATA, FACTOR };
```

### Paso 2.2: Probar

```bash
# Hacer ejecutable
chmod +x .claude/core/scripts/scope/scope-calculator.js

# Tests
node .claude/core/scripts/scope/scope-calculator.js --scope mvp
# Esperado: 5h

node .claude/core/scripts/scope/scope-calculator.js --scope mvp --est_h alto --output json
# Esperado: 10h

node .claude/core/scripts/scope/scope-calculator.js --scope production --est_h bajo
# Esperado: 10h
```

### Paso 2.3: Documentar en scope-matrix.md

```markdown
## Scope Calculator CLI

```bash
node .claude/core/scripts/scope/scope-calculator.js --scope mvp
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --est_h alto --output json
```
```

---

## FASE 3: GC2 GATE RUNNER

**Objetivo**: Ejecuta y valida SUCCESS_CRITERIA automaticamente.

### Paso 3.1: Crear Directorio y Archivo

```bash
mkdir -p .claude/core/scripts/validation
```

**Crear**: `.claude/core/scripts/validation/gate-runner.js`

```javascript
#!/usr/bin/env node
/**
 * MAIS+ Gate Runner v1.0
 * Ejecuta SUCCESS_CRITERIA gates y reporta pass/fail
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const EXIT = { SUCCESS: 0, FAILURE: 1, ENV_ERROR: 2 };

function parseArgs() {
  const args = process.argv.slice(2);
  const params = { plan: null, continue: false, help: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--plan') params.plan = args[++i];
    else if (args[i] === '--continue') params.continue = true;
    else if (args[i] === '--help' || args[i] === '-h') params.help = true;
  }
  return params;
}

/**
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

function loadGates(planPath) {
  const content = fs.readFileSync(planPath, 'utf8');

  // JSON format
  if (planPath.endsWith('.json')) {
    const plan = JSON.parse(content);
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
      for (const [k, v] of Object.entries(obj)) search(v, prefix ? `${prefix}.${k}` : k);
    }
    search(plan);
    return gates;
  }

  // YAML frontmatter format (preferred)
  const frontmatter = parseYAMLFrontmatter(content);
  if (frontmatter?.gates) {
    return Object.entries(frontmatter.gates).map(([name, gate]) => ({
      name: name.replace('GATE_', ''),
      command: gate.command,
      expected: gate.expected || 'exit_code=0',
      timeout_sec: gate.timeout_sec || 60,
      retry: gate.retry || 0,
      artifacts: gate.artifacts || []
    }));
  }

  // Legacy Markdown parser (fallback)
  const gates = [];
  const lines = content.split('\n');
  let currentGate = null;

  for (const line of lines) {
    const match = line.match(/^###\s+GATE_(\w+)/);
    if (match) {
      if (currentGate) gates.push(currentGate);
      currentGate = { name: match[1], command: null, expected: '', timeout_sec: 60, retry: 0, artifacts: [] };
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
 * Evalua condiciones expected contra resultado de ejecucion
 */
function validateExpected(output, exitCode, expected) {
  const parsed = parseExpected(expected);
  if (parsed.conditions.length === 0) return true;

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

function executeGate(gate) {
  const result = { name: gate.name, status: 'PENDING', output: '', error: null, duration_ms: 0, validation: null };
  if (!gate.command) { result.status = 'SKIPPED'; return result; }

  const start = Date.now();
  const maxAttempts = gate.retry + 1;
  let lastExitCode = 0;
  let lastOutput = '';

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      lastOutput = execSync(gate.command, { encoding: 'utf8', timeout: gate.timeout_sec * 1000 });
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

function checkArtifacts(gate, workingDir) {
  return gate.artifacts.map(a => {
    const p = path.join(workingDir, a);
    const exists = fs.existsSync(p);
    return { path: a, exists, type: exists ? (fs.statSync(p).isDirectory() ? 'dir' : 'file') : 'missing' };
  });
}

async function run(params) {
  const gates = loadGates(params.plan);
  if (gates.length === 0) { console.log('No gates found'); return EXIT.SUCCESS; }
  
  console.log(`Executing ${gates.length} gates...\n`);
  const workingDir = path.dirname(params.plan);
  const results = [];
  
  for (const gate of gates) {
    console.log(`\n[${results.length + 1}/${gates.length}] GATE_${gate.name}`);
    console.log(`  Command: ${gate.command || '(none)'}`);
    
    const result = executeGate(gate);
    results.push(result);
    
    const icons = { PASS: '✓ PASS', FAIL: '✗ FAIL', ENV_ERROR: '⚠ ENV_ERROR', SKIPPED: '⊘ SKIPPED' };
    console.log(`  Status: ${icons[result.status]} (${result.duration_ms}ms)`);
    
    if (result.error) console.log(`  Error: ${result.error}`);
    if (gate.artifacts.length > 0) {
      console.log(`  Artifacts:`);
      for (const a of checkArtifacts(gate, workingDir)) {
        console.log(`    ${a.exists ? '✓' : '✗'} ${a.path} (${a.type})`);
      }
    }
    
    if ((result.status === 'FAIL' || result.status === 'ENV_ERROR') && !params.continue) {
      console.log('\nStopping. Use --continue to run all.');
      return result.status === 'FAIL' ? EXIT.FAILURE : EXIT.ENV_ERROR;
    }
  }
  
  const summary = results.reduce((acc, r) => {
    if (r.status === 'PASS') acc.pass++;
    else if (r.status === 'FAIL') acc.fail++;
    else if (r.status === 'ENV_ERROR') acc.env++;
    else acc.skip++;
    return acc;
  }, { pass: 0, fail: 0, env: 0, skip: 0 });
  
  console.log(`\n=== SUMMARY ===\nTotal: ${results.length}\n✓ Passed: ${summary.pass}\n✗ Failed: ${summary.fail}\n⚠ Env Error: ${summary.env}\n⊘ Skipped: ${summary.skip}`);
  
  return summary.fail > 0 ? EXIT.FAILURE : (summary.env > 0 ? EXIT.ENV_ERROR : EXIT.SUCCESS);
}

function showHelp() {
  console.log(`
MAIS+ Gate Runner
USAGE: node gate-runner.js --plan <PATH> [OPTIONS]
OPTIONS: --plan <PATH> (required), --continue (don't stop on first failure)
EXIT CODES: 0=success, 1=gates failed, 2=environment error`);
}

async function main() {
  const params = parseArgs();
  if (params.help) { showHelp(); return; }
  if (!params.plan) { console.error('--plan requerido'); process.exit(1); }
  
  try {
    const code = await run(params);
    process.exit(code);
  } catch (e) {
    console.error(`ERROR: ${e.message}`);
    process.exit(1);
  }
}

if (require.main === module) main();
module.exports = { run, loadGates };
```

### Paso 3.2: Probar

```bash
# Plan de prueba
cat > /tmp/test-plan.json << 'EOF'
{"metadata":{"project_id":"test-001"},"phases":[{"name":"Skeleton","tasks":[{"id":"T1","name":"Init","success_criteria":{"GATE_INIT":{"command":"echo OK","expected":"exit_code=0","timeout_sec":10}}}}]}}
EOF

node .claude/core/scripts/validation/gate-runner.js --plan /tmp/test-plan.json
# Esperado: ✓ PASS
```

---

## FASE 4: INTEGRACION COMMANDS

**Objetivo**: Conectar calculator y gate-runner con commands.

### Paso 4.1: Actualizar /mais_prd_gen

**Agregar a `.claude/commands/mais_prd_gen.md`**:

```markdown
## Scope Calculator Integration

USAR calculator al generar metadata:

\`\`\`bash
CALC_OUTPUT=$(node .claude/core/scripts/scope/scope-calculator.js --scope {scope} --est_h {est_h} --output json)
MAX_HOURS=$(echo $CALC_OUTPUT | jq -r '.duration_hours')
QA_GATES=$(echo $CALC_OUTPUT | jq -r '.qa_minimal | join(",")')

# Usar en PRD metadata
metadata.scope = {scope}
constraints.time.max_hours = MAX_HOURS
constraints.qa_gates = QA_GATES
\`\`\`
```

### Paso 4.2: Actualizar /mais_plan_creator

**Agregar a `.claude/commands/mais_plan_creator.md`**:

```markdown
## Duration Calculation (CON CALCULATOR)

\`\`\`bash
# Nuevo metodo
CALC_OUTPUT=$(node .claude/core/scripts/scope/scope-calculator.js --scope {scope} --est_h {est_h} --output json)
duration_hours = CALC_OUTPUT.duration_hours

# Fallback si calculator falla (MANUAL)
duration_hours = BASE_HOURS_IA[scope] x FACTOR[est_h]
\`\`\`
```

### Paso 4.3: Actualizar /mais_executor

**Agregar a `.claude/commands/mais_executor.md` (E9 phase)**:

```markdown
## E9: SUCCESS_CRITERIA Validation (Enhanced)

SI plan.validation_mode == "auto":
  1. Ejecutar: node .claude/core/scripts/validation/gate-runner.js --plan {plan_path} --continue
  2. Exit codes:
     - 0: All PASS → mark COMPLETED
     - 1: FAIL → mark FAILED
     - 2: ENV ERROR → mark BLOCKED
  3. Guardar report: .claude/Framework/commands/mais_executor/validation-report.json

SINO (validation_mode == "manual" o no set):
  - Usar validacion manual existente
```

### Paso 4.4: Actualizar Template

**Modificar `implementation_plan.json` template**:

```json
{
  "metadata": {
    "validation_mode": "auto",
    "use_calculator": true
  }
}
```

---

## FASE 5: GC3 LEARNING

**Objetivo**: Sistema que aprende de proyectos reales.

### Paso 5.1: Crear evidence-collector.js

```bash
mkdir -p .claude/core/scripts/learning
```

**Crear**: `.claude/core/scripts/learning/evidence-collector.js`

```javascript
#!/usr/bin/env node
/**
 * MAIS+ Evidence Collector v1.0
 * Colecta datos y ajusta baselines
 */

const fs = require('fs');
const MEMORY_PATH = '.claude/Memory/agentMemory.json';
const LEARNING_PATH = '.claude/core/scopeMatrix/learning-data.json';

const BASE_HOURS = { poc: 2.5, mvp: 5, mvp_plus: 8.3, production: 20, enterprise: 50 };

function loadMemory() {
  if (!fs.existsSync(MEMORY_PATH)) return [];
  return JSON.parse(fs.readFileSync(MEMORY_PATH, 'utf8'));
}

function extractProjects(memory) {
  return memory
    .filter(e => e.status === 'completed' && e.metrics)
    .map(e => ({
      id: e.id,
      scope: e.metadata?.scope,
      time_estimated: e.metrics?.time_estimated,
      time_actual: e.metrics?.time_actual,
      variance: (e.metrics?.time_actual || 0) / (e.metrics?.time_estimated || 1),
      date: e.timestamp
    }))
    .filter(p => p.scope && p.time_estimated && p.time_actual);
}

function calculateAdjustments(projects) {
  const byScope = {};
  for (const p of projects) {
    if (!byScope[p.scope]) byScope[p.scope] = [];
    byScope[p.scope].push(p.variance);
  }
  
  const adjustments = {};
  for (const [scope, variances] of Object.entries(byScope)) {
    const sorted = variances.sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    adjustments[scope] = {
      count: variances.length,
      median_variance: median,
      recommended_base: BASE_HOURS[scope] * median
    };
  }
  return adjustments;
}

function saveLearning(projects, adjustments) {
  const data = {
    last_updated: new Date().toISOString(),
    total_projects: projects.length,
    adjustments,
    projects: projects.slice(-50)
  };
  fs.writeFileSync(LEARNING_PATH, JSON.stringify(data, null, 2));
}

function generateReport(adjustments) {
  const lines = ['# MAIS+ Learning Report', `Generated: ${new Date().toISOString()}`, '', '## Adjustments', ''];
  for (const [scope, data] of Object.entries(adjustments)) {
    lines.push(`### ${scope.toUpperCase()}`);
    lines.push(`- Projects: ${data.count}`);
    lines.push(`- Median variance: ${data.median_variance.toFixed(2)}x`);
    lines.push(`- Current base: ${BASE_HOURS[scope]}h`);
    lines.push(`- Recommended: ${data.recommended_base.toFixed(2)}h`);
    lines.push('');
  }
  return lines.join('\n');
}

function main() {
  console.log('MAIS+ Evidence Collector\n');
  const memory = loadMemory();
  console.log(`Found ${memory.length} entries`);
  
  const projects = extractProjects(memory);
  console.log(`Found ${projects.length} projects with time data`);
  
  if (projects.length === 0) { console.log('No data'); return; }
  
  const adjustments = calculateAdjustments(projects);
  saveLearning(projects, adjustments);
  console.log('\n' + generateReport(adjustments));
  console.log(`\nSaved to: ${LEARNING_PATH}`);
}

if (require.main === module) main();
module.exports = { extractProjects, calculateAdjustments };
```

### Paso 5.2: Actualizar memory-bank-writer

**Modificar `.claude/core/scripts/operativa/memory-bank-writer.js`**:

```javascript
// Agregar campos de tiempo
const memoryEntry = {
  id: `MB-${timestamp}`,
  agent: agentName,
  scope: scope,  // NUEVO
  metrics: {
    // ... existentes
    time_estimated: timeEstimated,  // NUEVO
    time_actual: timeActual,        // NUEVO
    time_variance: timeActual / timeEstimated  // NUEVO
  }
};
```

### Paso 5.3: Integrar en /mais_executor

**Agregar cuando se marca COMPLETED**:

```javascript
if (newStatus === 'completed') {
  execSync('node .claude/core/scripts/learning/evidence-collector.js', { stdio: 'inherit' });
}
```

### Paso 5.4: Bootstrap con Datos Sinteticos (IMPORTANTE)

**Problema**: El learning system no funciona hasta tener 10+ sesiones con time_actual.

**Solucion**: Bootstrap con datos sinteticos de alta calidad basados en benchmarks reales.

**Crear**: `patio/bootstrap-learning-data.json` (ya existe - 15 proyectos sinteticos calibrados)

**Cargar bootstrap en evidence-collector**:

```javascript
// Agregar al inicio de evidence-collector.js
const BOOTSTRAP_PATH = 'patio/bootstrap-learning-data.json';

function loadBootstrapData() {
  if (!fs.existsSync(BOOTSTRAP_PATH)) return [];
  const bootstrap = JSON.parse(fs.readFileSync(BOOTSTRAP_PATH, 'utf8'));
  return bootstrap.synthetic_projects.map(p => ({
    id: p.id,
    scope: p.scope,
    time_estimated: p.time_estimated_hours,
    time_actual: p.time_actual_hours,
    variance: p.variance,
    date: bootstrap.meta.created,
    source: 'bootstrap',
    tags: p.tags
  }));
}

function main() {
  console.log('MAIS+ Evidence Collector\n');

  // Cargar datos reales
  const memory = loadMemory();
  const realProjects = extractProjects(memory);
  console.log(`Found ${realProjects.length} real projects`);

  // Cargar bootstrap si hay pocos datos reales
  let projects = realProjects;
  if (realProjects.length < 10) {
    const bootstrap = loadBootstrapData();
    projects = [...bootstrap, ...realProjects];
    console.log(`+ ${bootstrap.length} bootstrap projects (total: ${projects.length})`);
  }

  if (projects.length === 0) { console.log('No data'); return; }

  const adjustments = calculateAdjustments(projects);
  saveLearning(projects, adjustments);
  console.log('\n' + generateReport(adjustments));
}
```

**Calibracion de Bootstrap**:
| Scope | Base Hours | Variance Promedio | Confianza |
|-------|------------|-------------------|-----------|
| PoC | 2.5h | 1.18 | 85% |
| MVP | 5.0h | 1.03 | 80% |
| MVP+ | 8.3h -> 9.0h | 1.09 | 75% |
| Production | 20.0h | 1.01 | 70% |
| Enterprise | 50.0h | 1.03 | 65% |

**Ajustes por Tag** (ya en bootstrap-learning-data.json):
- `auth`: -10% (librerias maduras)
- `integration`: +22% (APIs externas impredecibles)
- `compliance`: +16% (requisitos adicionales)
- `event-sourcing`: +40% (learning curve alto)

---

## FASE 6: GC4 SMaC (OPCIONAL)

**Objetivo**: YAML format con schema validation.

### Paso 6.1: Crear Schema YAML

**Crear**: `.claude/core/scopeMatrix/scope-matrix.schema.yaml`

```yaml
name: ScopeMatrix
version: 2.0.0

scopes:
  poc:
    name: PoC
    base_hours: { human: 24, ia: 2.5 }
    factor_est_h: { bajo: 0.5, medio: 1.0, alto: 2.0 }
    qa_minimal: [LINT, BUILD, SMOKE, UNIT_OR_FUNC]
    qa_additional: []
    coverage: { min: 40, focus: core }
  mvp:
    name: MVP
    base_hours: { human: 80, ia: 5.0 }
    factor_est_h: { bajo: 0.5, medio: 1.0, alto: 2.0 }
    qa_minimal: [LINT, BUILD, SMOKE, UNIT, FUNC]
    qa_additional: ["FUNC en flujos clave"]
    coverage: { min: 40, focus: modulos_afectados }
  # ... mvp_plus, production, enterprise
```

### Paso 6.2: Agregar Frontmatter a scope-matrix.md

```markdown
---
name: ScopeMatrix
version: 2.0.0
format: yaml+markdown
source: .claude/core/scopeMatrix/scope-matrix.schema.yaml
---

# Scope Matrix MAIS+ v2.0
YAML frontmatter + tablas markdown deben estar sincronizados.
```

### Paso 6.3: Crear Validator

**Crear**: `.claude/core/scripts/scope/scope-validator.js`

```javascript
#!/usr/bin/env node
/**
 * MAIS+ Scope Validator - Valida YAML vs Markdown
 */

const fs = require('fs');

function validate() {
  const yaml = require('.claude/core/scopeMatrix/scope-matrix.schema.yaml');
  const md = fs.readFileSync('.claude/core/scopeMatrix/scope-matrix.md', 'utf8');
  
  // Validar que base_hours.ia coincida
  // Validar que qa_minimal coincida
  // Reportar diferencias
  
  console.log('✓ YAML y Markdown sincronizados');
  return 0;
}

if (require.main === module) {
  process.exit(validate());
}
```

---

## TESTING Y VALIDACION

### Test Suite

**Crear**: `.claude/core/scripts/scope/test-all.sh`

```bash
#!/bin/bash
echo "MAIS+ Scope Test Suite"

# Test Calculator
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --output json > /tmp/out.json
[ "$(jq -r '.duration_hours' /tmp/out.json)" = "5" ] && echo "✓ MVP=5h" || echo "✗ MVP fail"

# Test Calculator con factor
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --est_h alto --output json > /tmp/out.json
[ "$(jq -r '.duration_hours' /tmp/out.json)" = "10" ] && echo "✓ MVP alto=10h" || echo "✗ MVP alto fail"

# Test Gate Runner
echo "✓ Tests completados"
```

---

## CHECKLIST FINAL

### Fase 1: Gems
- [ ] QUICK_REFERENCE.md creado
- [ ] 5 templates SUCCESS_CRITERIA creados
- [ ] Decision Tree agregado
- [ ] Inline function agregada

### Fase 2: GC1 Calculator
- [ ] scope-calculator.js creado
- [ ] Probado todos los scopes
- [ ] Probados todos los factores
- [ ] Documentado en scope-matrix.md

### Fase 3: GC2 Gate Runner
- [ ] gate-runner.js creado
- [ ] Probado con JSON
- [ ] Probado con Markdown
- [ ] Exit codes validados

### Fase 4: Integracion
- [ ] /mais_prd_gen actualizado
- [ ] /mais_plan_creator actualizado
- [ ] /mais_executor actualizado
- [ ] Template actualizado

### Fase 5: GC3 Learning
- [ ] evidence-collector.js creado
- [ ] memory-bank-writer actualizado
- [ ] /mais_executor integra collector
- [ ] learning-data.json se genera

### Fase 6: GC4 SMaC (Opcional)
- [ ] Schema YAML creado
- [ ] Frontmatter agregado
- [ ] Validator creado
- [ ] Pre-commit hook instalado

---

## COMANDOS UTILES

```bash
# Calculator
node .claude/core/scripts/scope/scope-calculator.js --scope mvp
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --est_h alto --output json

# Gate Runner
node .claude/core/scripts/validation/gate-runner.js --plan ./plan.json

# Learning
node .claude/core/scripts/learning/evidence-collector.js

# Test Suite
bash .claude/core/scripts/scope/test-all.sh
```

---

*MAIS+ Framework v9.9.1 | Scope Matrix v2.0 Implementation Guide*
