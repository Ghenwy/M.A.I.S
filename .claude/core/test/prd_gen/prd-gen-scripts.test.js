#!/usr/bin/env node
/**
 * MAIS+ Framework - PRD Gen Scripts Test Suite
 *
 * Tests para stack-compatibility.js, qa-gates-mapper.js, id-generator.js
 *
 * @created 2026-02-20
 * @author M.A.R.V.I.S MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { createCounters } = require('../test-utils');

// Resolve paths
const SCRIPTS_DIR = path.resolve(__dirname, '../../scripts/script_prd_gen');
const SCOPE_DIR = path.resolve(__dirname, '../../scripts/scope');
const MATRIX_PATH = path.resolve(__dirname, '../../../templates/schemas/specs/stack-compatibility-matrix.json');
const LAST_ID_PATH = path.resolve(__dirname, '../../../Framework/commands/mais_prd_gen/.last_id');

const { pass, fail, warn, section, summarize, getCounts } = createCounters();











// ============================================
// TEST 1: Files Existence
// ============================================
section('TEST 1: Files Existence');

const QA_GATES_MAPPER = path.join(SCRIPTS_DIR, 'qa-gates-mapper.js');
const hasQaGatesMapper = fs.existsSync(QA_GATES_MAPPER);

const requiredFiles = [
  { path: path.join(SCRIPTS_DIR, 'stack-compatibility.js'), name: 'stack-compatibility.js' },
  { path: path.join(SCRIPTS_DIR, 'id-generator.js'), name: 'id-generator.js' },
  { path: path.join(SCOPE_DIR, 'scope-calculator.js'), name: 'scope-calculator.js (existing)' },
  { path: MATRIX_PATH, name: 'stack-compatibility-matrix.json' }
];

for (const file of requiredFiles) {
  if (fs.existsSync(file.path)) {
    pass(`File exists: ${file.name}`);
  } else {
    fail(`File missing: ${file.name}`);
  }
}

if (hasQaGatesMapper) {
  pass('File exists: qa-gates-mapper.js');
} else {
  warn('File missing: qa-gates-mapper.js (deleted) - qa-gates tests will be skipped');
}

// ============================================
// TEST 2: Stack Compatibility - Valid Stacks
// ============================================
section('TEST 2: Stack Compatibility - Valid Stacks');

try {
  // Test valid React + Node.js + PostgreSQL
  const validResult = execSync(
    `node "${path.join(SCRIPTS_DIR, 'stack-compatibility.js')}" --stack "react,nodejs,postgresql" --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const valid = JSON.parse(validResult);

  if (valid.valid === true) {
    pass('react,nodejs,postgresql is valid');
  } else {
    fail(`Expected valid=true, got ${valid.valid}`);
  }

  if (valid.errors.length === 0) {
    pass('No errors for valid stack');
  } else {
    fail(`Unexpected errors: ${valid.errors.map(e => e.message).join(', ')}`);
  }

  // Test valid Python + React
  const pyReact = execSync(
    `node "${path.join(SCRIPTS_DIR, 'stack-compatibility.js')}" --stack "python,react" --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const pyReactData = JSON.parse(pyReact);

  if (pyReactData.valid === true) {
    pass('python,react is valid');
  } else {
    fail(`python,react should be valid`);
  }

} catch (e) {
  fail(`Valid stacks test error: ${e.message}`);
}

// ============================================
// TEST 3: Stack Compatibility - Conflict Detection
// ============================================
section('TEST 3: Stack Compatibility - Conflict Detection');

try {
  // Test React + Vue conflict
  let exitCode = 0;
  let conflictResult;
  try {
    conflictResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'stack-compatibility.js')}" --stack "react,vue" --output json`,
      { encoding: 'utf8', timeout: 10000, stdio: 'pipe' }
    );
  } catch (e) {
    exitCode = e.status || 0;
    conflictResult = e.stdout || '';
  }

  const conflict = JSON.parse(conflictResult);

  if (conflict.valid === false) {
    pass('react,vue correctly detected as invalid');
  } else {
    fail('react,vue should be invalid (frontend conflict)');
  }

  if (conflict.errors.length > 0) {
    pass(`Errors detected: ${conflict.errors.length}`);
  } else {
    fail('Should have errors for conflicting stacks');
  }

  // Test Node.js + Python conflict
  let backendExitCode = 0;
  let backendResult;
  try {
    backendResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'stack-compatibility.js')}" --stack "nodejs,python" --output json`,
      { encoding: 'utf8', timeout: 10000, stdio: 'pipe' }
    );
  } catch (e) {
    backendExitCode = e.status || 0;
    backendResult = e.stdout || '';
  }

  const backend = JSON.parse(backendResult);

  if (backend.valid === false) {
    pass('nodejs,python correctly detected as invalid');
  } else {
    fail('nodejs,python should be invalid (backend conflict)');
  }

} catch (e) {
  fail(`Conflict detection test error: ${e.message}`);
}

// ============================================
// TEST 4: Stack Compatibility - Suggestions
// ============================================
section('TEST 4: Stack Compatibility - Suggestions');

try {
  const result = execSync(
    `node "${path.join(SCRIPTS_DIR, 'stack-compatibility.js')}" --stack "react,nodejs" --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const data = JSON.parse(result);

  if (data.suggestions && data.suggestions.length > 0) {
    pass(`Suggestions generated: ${data.suggestions.length}`);
  } else {
    warn('No suggestions for react,nodejs');
  }

  // Check for hosting suggestion
  const hasHosting = data.suggestions.some(s => s.type === 'hosting_addition');
  if (hasHosting) {
    pass('Hosting suggestions included');
  } else {
    warn('Missing hosting suggestions');
  }

} catch (e) {
  fail(`Suggestions test error: ${e.message}`);
}

// ============================================
// TEST 5: QA Gates Mapper - Scope Mapping
// ============================================
section('TEST 5: QA Gates Mapper - Scope Mapping');

if (hasQaGatesMapper) {
  try {
    // Test PoC gates
    const pocResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'qa-gates-mapper.js')}" --scope poc --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const poc = JSON.parse(pocResult);

    if (poc.valid === true) {
      pass('PoC scope is valid');
    } else {
      fail('PoC scope should be valid');
    }

    if (poc.gates && poc.gates.length >= 3) {
      pass(`PoC has ${poc.gates.length} gates`);
    } else {
      fail('PoC should have at least 3 gates');
    }

    // Test MVP gates
    const mvpResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'qa-gates-mapper.js')}" --scope mvp --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const mvp = JSON.parse(mvpResult);

    if (mvp.gates.length > poc.gates.length) {
      pass('MVP has more gates than PoC');
    } else {
      fail('MVP should have more gates than PoC');
    }

    // Check GATE_UNIT in MVP
    const hasUnit = mvp.gates.some(g => g.gate === 'GATE_UNIT');
    if (hasUnit) {
      pass('MVP includes GATE_UNIT');
    } else {
      fail('MVP should include GATE_UNIT');
    }

  } catch (e) {
    fail(`QA Gates Mapper test error: ${e.message}`);
  }
} else {
  warn('TEST 5 skipped: qa-gates-mapper.js not found');
}

// ============================================
// TEST 6: QA Gates Mapper - Spanish Scope
// ============================================
section('TEST 6: QA Gates Mapper - Spanish Scope');

if (hasQaGatesMapper) {
  try {
    // Test produccion (Spanish)
    const prodResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'qa-gates-mapper.js')}" --scope produccion --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const prod = JSON.parse(prodResult);

    if (prod.valid === true) {
      pass('produccion scope is valid');
    } else {
      fail('produccion scope should be valid');
    }

    if (prod.scope_key === 'produccion') {
      pass('produccion scope_key is correct');
    } else {
      fail(`scope_key should be 'produccion', got '${prod.scope_key}'`);
    }

    // Check for GATE_A11Y
    const hasA11y = prod.gates.some(g => g.gate === 'GATE_A11Y');
    if (hasA11y) {
      pass('produccion includes GATE_A11Y');
    } else {
      fail('produccion should include GATE_A11Y');
    }

  } catch (e) {
    fail(`Spanish scope test error: ${e.message}`);
  }
} else {
  warn('TEST 6 skipped: qa-gates-mapper.js not found');
}

// ============================================
// TEST 7: QA Gates Mapper - Success Criteria
// ============================================
section('TEST 7: QA Gates Mapper - Success Criteria');

if (hasQaGatesMapper) {
  try {
    const result = execSync(
      `node "${path.join(SCRIPTS_DIR, 'qa-gates-mapper.js')}" --scope mvp+ --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const data = JSON.parse(result);

    if (data.success_criteria && data.success_criteria.length > 0) {
      pass('success_criteria generated');
    } else {
      fail('success_criteria should be generated');
    }

    // Check structure
    const first = data.success_criteria[0];
    if (first.gate && first.command && first.expected) {
      pass('success_criteria has required fields');
    } else {
      fail('success_criteria missing required fields');
    }

  } catch (e) {
    fail(`Success criteria test error: ${e.message}`);
  }
} else {
  warn('TEST 7 skipped: qa-gates-mapper.js not found');
}

// ============================================
// TEST 8: ID Generator - Prefix Detection
// ============================================
section('TEST 8: ID Generator - Prefix Detection');

try {
  // Test web prefix
  const webResult = execSync(
    `node "${path.join(SCRIPTS_DIR, 'id-generator.js')}" --stack "react" --feature "test" --dry-run --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const web = JSON.parse(webResult);

  if (web.prefix === 'web') {
    pass('react -> web prefix');
  } else {
    fail(`react should give 'web' prefix, got '${web.prefix}'`);
  }

  // Test api prefix
  const apiResult = execSync(
    `node "${path.join(SCRIPTS_DIR, 'id-generator.js')}" --stack "nodejs" --feature "test" --dry-run --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const api = JSON.parse(apiResult);

  if (api.prefix === 'api') {
    pass('nodejs -> api prefix');
  } else {
    fail(`nodejs should give 'api' prefix, got '${api.prefix}'`);
  }

  // Test mobile prefix
  const mobileResult = execSync(
    `node "${path.join(SCRIPTS_DIR, 'id-generator.js')}" --stack "react-native" --feature "test" --dry-run --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const mobile = JSON.parse(mobileResult);

  if (mobile.prefix === 'mobile') {
    pass('react-native -> mobile prefix');
  } else {
    fail(`react-native should give 'mobile' prefix, got '${mobile.prefix}'`);
  }

} catch (e) {
  fail(`Prefix detection test error: ${e.message}`);
}

// ============================================
// TEST 9: ID Generator - Subprefix Generation
// ============================================
section('TEST 9: ID Generator - Subprefix Generation');

try {
  // Test feature to subprefix
  const result = execSync(
    `node "${path.join(SCRIPTS_DIR, 'id-generator.js')}" --stack "react" --feature "auth-dashboard" --dry-run --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const data = JSON.parse(result);

  if (data.subprefix === 'auth-dashboard') {
    pass('Feature converted to subprefix correctly');
  } else {
    fail(`subprefix should be 'auth-dashboard', got '${data.subprefix}'`);
  }

  // Test project_id format
  const projectIdPattern = /^[a-z]+-[a-z0-9-]+-[0-9]{4}$/;
  if (projectIdPattern.test(data.project_id)) {
    pass(`project_id format correct: ${data.project_id}`);
  } else {
    fail(`project_id format incorrect: ${data.project_id}`);
  }

} catch (e) {
  fail(`Subprefix generation test error: ${e.message}`);
}

// ============================================
// TEST 10: ID Generator - Incremental ID
// ============================================
section('TEST 10: ID Generator - Incremental ID');

try {
  // Get current ID without saving
  const result1 = execSync(
    `node "${path.join(SCRIPTS_DIR, 'id-generator.js')}" --stack "react" --feature "test1" --dry-run --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const id1 = JSON.parse(result1).number;

  const result2 = execSync(
    `node "${path.join(SCRIPTS_DIR, 'id-generator.js')}" --stack "react" --feature "test2" --dry-run --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const id2 = JSON.parse(result2).number;

  // Both should be same (dry-run)
  if (id1 === id2) {
    pass('Dry-run does not increment ID');
  } else {
    fail('Dry-run should not increment ID');
  }

  // Check formatted number is 4 digits
  const formatted = JSON.parse(result1).formatted_number;
  if (/^\d{4}$/.test(formatted)) {
    pass(`Formatted number is 4 digits: ${formatted}`);
  } else {
    fail(`Formatted number should be 4 digits, got: ${formatted}`);
  }

} catch (e) {
  fail(`Incremental ID test error: ${e.message}`);
}

// ============================================
// TEST 11: Scope Calculator - Spanish Scope Fix
// ============================================
section('TEST 11: Scope Calculator - Spanish Scope Fix');

try {
  // Test produccion scope
  const prodResult = execSync(
    `node "${path.join(SCOPE_DIR, 'scope-calculator.js')}" --scope produccion --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const prod = JSON.parse(prodResult);

  if (prod.scope_key === 'produccion') {
    pass('produccion scope accepted');
  } else {
    fail(`scope_key should be 'produccion', got '${prod.scope_key}'`);
  }

  if (prod.duration_hours === 20) {
    pass('produccion duration = 20h');
  } else {
    fail(`produccion duration should be 20h, got ${prod.duration_hours}h`);
  }

} catch (e) {
  fail(`Spanish scope fix test error: ${e.message}`);
}

// ============================================
// TEST 12: Stack Normalization
// ============================================
section('TEST 12: Stack Normalization');

try {
  // Test Node.js variants
  const nodeVariant = execSync(
    `node "${path.join(SCRIPTS_DIR, 'stack-compatibility.js')}" --stack "Node.js,React.js" --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const nodeData = JSON.parse(nodeVariant);

  if (nodeData.normalized.includes('nodejs') && nodeData.normalized.includes('react')) {
    pass('Node.js -> nodejs, React.js -> react normalized');
  } else {
    fail(`Normalization failed: ${nodeData.normalized.join(', ')}`);
  }

} catch (e) {
  fail(`Stack normalization test error: ${e.message}`);
}

// ============================================
// TEST 13: QA Gates - Invalid Scope
// ============================================
section('TEST 13: QA Gates - Invalid Scope');

if (hasQaGatesMapper) {
  try {
    let exitCode = 0;
    try {
      execSync(
        `node "${path.join(SCRIPTS_DIR, 'qa-gates-mapper.js')}" --scope invalid_scope`,
        { encoding: 'utf8', timeout: 10000, stdio: 'pipe' }
      );
    } catch (e) {
      exitCode = e.status || 0;
    }

    if (exitCode !== 0) {
      pass('Invalid scope returns non-zero exit code');
    } else {
      fail('Invalid scope should return non-zero exit code');
    }

  } catch (e) {
    fail(`Invalid scope test error: ${e.message}`);
  }
} else {
  warn('TEST 13 skipped: qa-gates-mapper.js not found');
}

// ============================================
// TEST 14: ID Generator - Priority Prefix
// ============================================
section('TEST 14: ID Generator - Priority Prefix');

try {
  // Test multiple stacks - mobile should win over api
  const result = execSync(
    `node "${path.join(SCRIPTS_DIR, 'id-generator.js')}" --stack "react-native,nodejs" --feature "test" --dry-run --output json`,
    { encoding: 'utf8', timeout: 10000 }
  );
  const data = JSON.parse(result);

  if (data.prefix === 'mobile') {
    pass('mobile prefix wins over api (priority)');
  } else {
    fail(`Expected 'mobile' prefix, got '${data.prefix}'`);
  }

} catch (e) {
  fail(`Priority prefix test error: ${e.message}`);
}

// ============================================
// TEST 15: QA Gates - commands from the project's package.json
// ============================================
section('TEST 15: QA Gates - Project Scripts');

if (hasQaGatesMapper) {
  const os = require('os');
  const projectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-qa-gates-'));
  try {
    const packageJson = { name: 'fixture', scripts: { build: 'vite build', test: 'vitest run' } };
    fs.writeFileSync(path.join(projectDir, 'package.json'), JSON.stringify(packageJson));
    fs.writeFileSync(path.join(projectDir, 'pnpm-lock.yaml'), 'lockfileVersion: 9.0\n');
    const output = execSync(
      `node "${QA_GATES_MAPPER}" --scope mvp --project "${projectDir}" --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const data = JSON.parse(output);
    const byGate = Object.fromEntries(data.success_criteria.map((item) => [item.gate, item]));
    const projectPrefix = `cd "${path.relative(process.cwd(), projectDir)}" && `;
    if (byGate.GATE_BUILD.command === `${projectPrefix}pnpm run build` && byGate.GATE_UNIT.command === `${projectPrefix}pnpm run test`) {
      pass('qa-gates-mapper uses the project scripts and its package manager');
    } else {
      fail(`unexpected commands: ${byGate.GATE_BUILD.command} / ${byGate.GATE_UNIT.command}`);
    }
    if (byGate.GATE_LINT.available === false && byGate.GATE_LINT.command === 'NOT_AVAILABLE') {
      pass('qa-gates-mapper marks a gate without a script as NOT_AVAILABLE');
    } else {
      fail(`GATE_LINT should be NOT_AVAILABLE, got ${byGate.GATE_LINT.command}`);
    }
  } catch (e) {
    fail(`Project scripts test error: ${e.message}`);
  } finally {
    fs.rmSync(projectDir, { recursive: true, force: true });
  }
} else {
  warn('TEST 15 skipped: qa-gates-mapper.js not found');
}

// ============================================
// SUMMARY
// ============================================








summarize('PRD GEN SCRIPTS');
process.exit(getCounts().failed === 0 ? 0 : 1);
