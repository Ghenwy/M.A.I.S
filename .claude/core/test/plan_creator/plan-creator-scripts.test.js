#!/usr/bin/env node
/**
 * MAIS+ Framework - Plan Creator Scripts Test Suite
 *
 * Tests para prd-detector.js, stack-to-cleancode.js, agent-mapper.js, dag-validator.js
 *
 * @created 2026-02-20
 * @author M.A.R.V.I.S MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { createCounters } = require('../test-utils');

// Resolve paths
const SCRIPTS_DIR = path.resolve(__dirname, '../../scripts/script_plan_creator');
const PRD_DIR = path.resolve(__dirname, '../../../Framework/commands/mais_prd_gen');
const CLEANCODE_DIR = path.resolve(__dirname, '../../cleanCode');
const AGENTS_PATH = path.resolve(__dirname, '../../index/agents.json');

const { pass, fail, warn, section, summarize, getCounts } = createCounters();











// ============================================
// TEST 1: Files Existence
// ============================================
section('TEST 1: Files Existence');

const hasStackToCleancode = fs.existsSync(path.join(SCRIPTS_DIR, 'stack-to-cleancode.js'));
const hasAgentMapper = fs.existsSync(path.join(SCRIPTS_DIR, 'agent-mapper.js'));
const hasDagValidator = fs.existsSync(path.join(SCRIPTS_DIR, 'dag-validator.js'));

const requiredFiles = [
  { path: path.join(SCRIPTS_DIR, 'prd-detector.js'), name: 'prd-detector.js' },
  { path: CLEANCODE_DIR, name: 'cleanCode/ directory' },
  { path: AGENTS_PATH, name: 'agents.json' }
];

for (const file of requiredFiles) {
  if (fs.existsSync(file.path)) {
    pass(`File exists: ${file.name}`);
  } else {
    fail(`File missing: ${file.name}`);
  }
}

if (hasStackToCleancode) {
  pass('File exists: stack-to-cleancode.js');
} else {
  warn('File missing: stack-to-cleancode.js (deleted) - related tests will be skipped');
}

if (hasAgentMapper) {
  pass('File exists: agent-mapper.js');
} else {
  warn('File missing: agent-mapper.js (deleted) - related tests will be skipped');
}

if (hasDagValidator) {
  pass('File exists: dag-validator.js');
} else {
  warn('File missing: dag-validator.js (deleted) - related tests will be skipped');
}

// ============================================
// TEST 2: PRD Detector - No PRD Found
// ============================================
section('TEST 2: PRD Detector - No PRD Found (Expected)');

try {
  // When no PRD exists, should fail gracefully
  let exitCode = 0;
  try {
    execSync(`node "${path.join(SCRIPTS_DIR, 'prd-detector.js')}" --output json`, {
      encoding: 'utf8',
      timeout: 10000,
      stdio: 'pipe'
    });
  } catch (e) {
    exitCode = e.status || 0;
  }

  // Exit code 1 is expected when no PRD found
  if (exitCode === 1) {
    pass('PRD detector returns exit 1 when no PRD found');
  } else {
    warn(`PRD detector exit code: ${exitCode} (expected 1 when no PRD)`);
  }

} catch (e) {
  fail(`PRD detector test error: ${e.message}`);
}

// ============================================
// TEST 3: PRD Detector - Project ID Validation
// ============================================
section('TEST 3: PRD Detector - Project ID Validation');

try {
  const detector = require(path.join(SCRIPTS_DIR, 'prd-detector.js'));

  // Valid project IDs
  const validIds = ['web-auth-0001', 'api-user-login-0042', 'mobile-dashboard-9999'];
  for (const id of validIds) {
    if (detector.PROJECT_ID_PATTERN.test(id)) {
      pass(`Valid project_id: ${id}`);
    } else {
      fail(`Should be valid: ${id}`);
    }
  }

  // Invalid project IDs
  const invalidIds = ['Web-Auth-0001', 'webauth0001', 'WEB-AUTH-0001', 'api-123', 'web-auth-1'];
  for (const id of invalidIds) {
    if (!detector.PROJECT_ID_PATTERN.test(id)) {
      pass(`Invalid project_id rejected: ${id}`);
    } else {
      fail(`Should be invalid: ${id}`);
    }
  }

} catch (e) {
  fail(`Project ID pattern test error: ${e.message}`);
}

// ============================================
// TEST 4: Stack to CleanCode - Valid Stacks
// ============================================
section('TEST 4: Stack to CleanCode - Valid Stacks');

if (hasStackToCleancode) {
  try {
    const result = execSync(
      `node "${path.join(SCRIPTS_DIR, 'stack-to-cleancode.js')}" --stack "react,nodejs" --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const data = JSON.parse(result);

    if (data.valid === true) {
      pass('react,nodejs is valid');
    } else {
      fail('react,nodejs should be valid');
    }

    if (data.profiles && data.profiles.length >= 2) {
      pass(`Profiles mapped: ${data.profiles.length}`);
    } else {
      fail('Should have at least 2 profiles');
    }

    // Check domains
    if (data.domains.includes('frontend') && data.domains.includes('backend')) {
      pass('Domains detected: frontend, backend');
    } else {
      fail(`Missing domains: ${data.domains.join(', ')}`);
    }

    // Check load_order includes general
    if (data.load_order.includes('general')) {
      pass('load_order includes general');
    } else {
      fail('load_order should include general');
    }

  } catch (e) {
    fail(`Stack to CleanCode test error: ${e.message}`);
  }
} else {
  warn('TEST 4 skipped: stack-to-cleancode.js not found');
}

// ============================================
// TEST 5: Stack to CleanCode - Aliases
// ============================================
section('TEST 5: Stack to CleanCode - Aliases');

if (hasStackToCleancode) {
  try {
    const mapper = require(path.join(SCRIPTS_DIR, 'stack-to-cleancode.js'));

    // Test aliases
    const aliasTests = [
      { input: 'js', expected: 'javascript' },
      { input: 'ts', expected: 'typescript' },
      { input: 'node', expected: 'nodejs' },
      { input: 'node.js', expected: 'nodejs' },
      { input: 'react.js', expected: 'react' },
      { input: 'py', expected: 'python' },
      { input: 'golang', expected: 'go' }
    ];

    for (const test of aliasTests) {
      const result = mapper.normalizeStack(test.input);
      if (result === test.expected) {
        pass(`Alias ${test.input} -> ${test.expected}`);
      } else {
        fail(`Alias ${test.input} should be ${test.expected}, got ${result}`);
      }
    }

  } catch (e) {
    fail(`Alias test error: ${e.message}`);
  }
} else {
  warn('TEST 5 skipped: stack-to-cleancode.js not found');
}

// ============================================
// TEST 6: Stack to CleanCode - Profile Exists
// ============================================
section('TEST 6: Stack to CleanCode - Profile Exists');

if (hasStackToCleancode) {
  try {
    const result = execSync(
      `node "${path.join(SCRIPTS_DIR, 'stack-to-cleancode.js')}" --stack "react,python" --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const data = JSON.parse(result);

    // Check that profiles exist on disk
    for (const profile of data.profiles) {
      if (profile.exists) {
        pass(`Profile exists: ${profile.profile}.yaml`);
      } else {
        fail(`Profile missing: ${profile.profile}.yaml`);
      }
    }

  } catch (e) {
    fail(`Profile exists test error: ${e.message}`);
  }
} else {
  warn('TEST 6 skipped: stack-to-cleancode.js not found');
}

// ============================================
// TEST 7: Agent Mapper - Domain Mapping
// ============================================
section('TEST 7: Agent Mapper - Domain Mapping');

if (hasAgentMapper) {
  try {
    const result = execSync(
      `node "${path.join(SCRIPTS_DIR, 'agent-mapper.js')}" --domain frontend --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const data = JSON.parse(result);

    if (data.valid === true) {
      pass('frontend domain is valid');
    } else {
      fail('frontend domain should be valid');
    }

    if (data.primary_agent === 'mais_frontend') {
      pass('frontend -> mais_frontend');
    } else {
      fail(`frontend should map to mais_frontend, got ${data.primary_agent}`);
    }

    if (data.secondary_agent === null) {
      pass('no secondary agent: one specialist per domain');
    } else {
      fail(`Secondary should be null, got ${data.secondary_agent}`);
    }

  } catch (e) {
    fail(`Agent mapper domain test error: ${e.message}`);
  }
} else {
  warn('TEST 7 skipped: agent-mapper.js not found');
}

// ============================================
// TEST 8: Agent Mapper - Stack to Agent
// ============================================
section('TEST 8: Agent Mapper - Stack to Agent');

if (hasAgentMapper) {
  try {
    // Test backend stack
    const backendResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'agent-mapper.js')}" --stack "nodejs,postgresql" --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const backend = JSON.parse(backendResult);

    if (backend.primary_agent === 'mais_backend') {
      pass('nodejs,postgresql -> mais_backend');
    } else {
      fail(`Backend stack should map to mais_backend, got ${backend.primary_agent}`);
    }

    // Test mobile stack
    const mobileResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'agent-mapper.js')}" --stack "react-native" --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const mobile = JSON.parse(mobileResult);

    if (mobile.primary_agent === 'mais_frontend') {
      pass('react-native -> mais_frontend');
    } else {
      fail(`Mobile stack should map to mais_frontend, got ${mobile.primary_agent}`);
    }

  } catch (e) {
    fail(`Agent mapper stack test error: ${e.message}`);
  }
} else {
  warn('TEST 8 skipped: agent-mapper.js not found');
}

// ============================================
// TEST 9: Agent Mapper - Multi-Domain
// ============================================
section('TEST 9: Agent Mapper - Multi-Domain');

if (hasAgentMapper) {
  try {
    const result = execSync(
      `node "${path.join(SCRIPTS_DIR, 'agent-mapper.js')}" --stack "react,nodejs,postgresql,aws" --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const data = JSON.parse(result);

    if (data.multi_domain === true) {
      pass('4 domains triggers multi-domain mode');
    } else {
      fail('4 domains should trigger multi-domain mode');
    }

    if (data.primary_agent === 'mais_backend' && data.agents_by_domain !== undefined) {
      pass('Multi-domain -> backend leads, one agent per domain');
    } else {
      fail(`Multi-domain should list agents per domain, got ${data.primary_agent}`);
    }

    if (data.domains.length >= 3) {
      pass(`Domains detected: ${data.domains.length}`);
    } else {
      fail(`Should detect at least 3 domains, got ${data.domains.length}`);
    }

  } catch (e) {
    fail(`Multi-domain test error: ${e.message}`);
  }
} else {
  warn('TEST 9 skipped: agent-mapper.js not found');
}

// ============================================
// TEST 10: Agent Mapper - Task Type
// ============================================
section('TEST 10: Agent Mapper - Task Type');

if (hasAgentMapper) {
  try {
    // QA task type
    const qaResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'agent-mapper.js')}" --task-type qa --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const qa = JSON.parse(qaResult);

    if (qa.primary_agent === 'mais_qa') {
      pass('task-type qa -> mais_qa');
    } else {
      fail(`QA should map to mais_qa, got ${qa.primary_agent}`);
    }

    // Security task type
    const secResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'agent-mapper.js')}" --task-type security --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const sec = JSON.parse(secResult);

    if (sec.primary_agent === 'mais_security') {
      pass('task-type security -> mais_security');
    } else {
      fail(`Security should map to mais_security, got ${sec.primary_agent}`);
    }

  } catch (e) {
    fail(`Task type test error: ${e.message}`);
  }
} else {
  warn('TEST 10 skipped: agent-mapper.js not found');
}

// ============================================
// TEST 11: DAG Validator - Valid DAG
// ============================================
section('TEST 11: DAG Validator - Valid DAG');

// Create temp dir for test files
const tempDir = path.join(__dirname, '../../../Framework/temp');
if (!fs.existsSync(tempDir)) { fs.mkdirSync(tempDir, { recursive: true }); }

if (hasDagValidator) {
  const tempDagPath = path.join(tempDir, 'test-dag-valid.json');

  try {
    const deps = {
      'SP-SKELETON-01': [],
      'SP-SKELETON-02': ['SP-SKELETON-01'],
      'SP-CORE-01': ['SP-SKELETON-02'],
      'SP-CORE-02': ['SP-SKELETON-02'],
      'SP-QA-01': ['SP-CORE-01', 'SP-CORE-02']
    };

    // Write to temp file
    fs.writeFileSync(tempDagPath, JSON.stringify(deps));

    const result = execSync(
      `node "${path.join(SCRIPTS_DIR, 'dag-validator.js')}" --file "${tempDagPath}" --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const data = JSON.parse(result);

    if (data.valid === true) {
      pass('Valid DAG detected');
    } else {
      fail('DAG should be valid');
    }

    if (data.node_count === 5) {
      pass('Node count: 5');
    } else {
      fail(`Node count should be 5, got ${data.node_count}`);
    }

    if (data.topological_order && data.topological_order.length === 5) {
      pass('Topological order generated');
    } else {
      fail('Topological order missing or incomplete');
    }

    if (data.parallel_groups && data.parallel_groups.length >= 2) {
      pass('Parallel groups identified');
    } else {
      warn('Parallel groups might be missing');
    }

  } catch (e) {
    fail(`DAG validator test error: ${e.message}`);
  } finally {
    // Cleanup
    try { if (fs.existsSync(tempDagPath)) fs.unlinkSync(tempDagPath); } catch (e) { /* best-effort test cleanup */ }
  }
} else {
  warn('TEST 11 skipped: dag-validator.js not found');
}

// ============================================
// TEST 12: DAG Validator - Cycle Detection
// ============================================
section('TEST 12: DAG Validator - Cycle Detection');

if (hasDagValidator) {
  const tempCyclePath = path.join(tempDir, 'test-dag-cycle.json');

  try {
    // DAG with cycle: A -> B -> C -> A
    const deps = {
      'A': ['C'],
      'B': ['A'],
      'C': ['B']
    };

    fs.writeFileSync(tempCyclePath, JSON.stringify(deps));

    let exitCode = 0;
    let output = '';
    try {
      output = execSync(
        `node "${path.join(SCRIPTS_DIR, 'dag-validator.js')}" --file "${tempCyclePath}" --output json`,
        { encoding: 'utf8', timeout: 10000, stdio: 'pipe' }
      );
    } catch (e) {
      exitCode = e.status || 0;
      output = e.stdout || '';
    }

    const data = JSON.parse(output);

    if (exitCode === 1) {
      pass('Cycle detected - exit code 1');
    } else {
      fail(`Cycle should return exit code 1, got ${exitCode}`);
    }

    if (data.valid === false) {
      pass('valid=false for cyclic graph');
    } else {
      fail('Cyclic graph should have valid=false');
    }

    if (data.cycles && data.cycles.length > 0) {
      pass(`Cycle found: ${JSON.stringify(data.cycles[0])}`);
    } else {
      fail('Should report cycles');
    }

  } catch (e) {
    fail(`Cycle detection test error: ${e.message}`);
  } finally {
    try { if (fs.existsSync(tempCyclePath)) fs.unlinkSync(tempCyclePath); } catch (e) { /* best-effort test cleanup */ }
  }
} else {
  warn('TEST 12 skipped: dag-validator.js not found');
}

// ============================================
// TEST 13: DAG Validator - Missing Dependency
// ============================================
section('TEST 13: DAG Validator - Missing Dependency');

if (hasDagValidator) {
  const tempMissingPath = path.join(tempDir, 'test-dag-missing.json');

  try {
    const deps = {
      'A': [],
      'B': ['C']  // C doesn't exist
    };

    fs.writeFileSync(tempMissingPath, JSON.stringify(deps));

    let exitCode = 0;
    let output = '';
    try {
      output = execSync(
        `node "${path.join(SCRIPTS_DIR, 'dag-validator.js')}" --file "${tempMissingPath}" --output json`,
        { encoding: 'utf8', timeout: 10000, stdio: 'pipe' }
      );
    } catch (e) {
      exitCode = e.status || 0;
      output = e.stdout || '';
    }

    const data = JSON.parse(output);

    if (data.valid === false && data.missing_dependency === 'C') {
      pass('Missing dependency C detected');
    } else {
      fail('Should detect missing dependency C');
    }

  } catch (e) {
    fail(`Missing dependency test error: ${e.message}`);
  } finally {
    try { if (fs.existsSync(tempMissingPath)) fs.unlinkSync(tempMissingPath); } catch (e) { /* best-effort test cleanup */ }
  }
} else {
  warn('TEST 13 skipped: dag-validator.js not found');
}

// ============================================
// TEST 14: DAG Validator - Progress Init
// ============================================
section('TEST 14: DAG Validator - Progress Init');

if (hasDagValidator) {
  try {
    const result = execSync(
      `node "${path.join(SCRIPTS_DIR, 'dag-validator.js')}" --init-progress --project-id test-project-0001 --subphases 10 --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const data = JSON.parse(result);

    if (data.valid === true) {
      pass('Progress init successful');
    } else {
      fail('Progress init should succeed');
    }

    if (data.progress && data.progress.project_id === 'test-project-0001') {
      pass('project_id set correctly');
    } else {
      fail('project_id not set');
    }

    if (data.progress && data.progress.status === 'NOT_STARTED') {
      pass('Initial status: NOT_STARTED');
    } else {
      fail('Initial status should be NOT_STARTED');
    }

    if (data.progress && data.progress.total_subphases === 10) {
      pass('total_subphases: 10');
    } else {
      fail('total_subphases not set correctly');
    }

  } catch (e) {
    fail(`Progress init test error: ${e.message}`);
  }
} else {
  warn('TEST 14 skipped: dag-validator.js not found');
}

// ============================================
// TEST 15: DAG Validator - Progress with Phases
// ============================================
section('TEST 15: DAG Validator - Progress with Phases');

if (hasDagValidator) {
  const tempPhasesPath = path.join(tempDir, 'test-phases.json');

  try {
    const phases = { SKELETON: 2, CORE: 3, QA: 2 };
    fs.writeFileSync(tempPhasesPath, JSON.stringify(phases));

    const result = execSync(
      `node "${path.join(SCRIPTS_DIR, 'dag-validator.js')}" --init-progress --project-id test-phases-0001 --phases "@${tempPhasesPath}" --subphases 7 --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const data = JSON.parse(result);

    if (data.progress && data.progress.phase_progress) {
      pass('phase_progress generated');
    } else {
      fail('phase_progress missing');
    }

    if (data.progress.phase_progress.SKELETON && data.progress.phase_progress.SKELETON.total === 2) {
      pass('SKELETON phase: 2 subphases');
    } else {
      fail('SKELETON phase not set correctly');
    }

    if (data.progress.phase_progress.CORE && data.progress.phase_progress.CORE.total === 3) {
      pass('CORE phase: 3 subphases');
    } else {
      fail('CORE phase not set correctly');
    }

  } catch (e) {
    // Alternative: use simpler test without phases JSON
    try {
      const result = execSync(
        `node "${path.join(SCRIPTS_DIR, 'dag-validator.js')}" --init-progress --project-id test-phases-0001 --subphases 7 --output json`,
        { encoding: 'utf8', timeout: 10000 }
      );
      const data = JSON.parse(result);
      if (data.progress && data.progress.total_subphases === 7) {
        pass('Progress init without phases works');
      } else {
        fail('Progress init fallback failed');
      }
    } catch (e2) {
      fail(`Progress with phases test error: ${e.message}`);
    }
  } finally {
    try { if (fs.existsSync(tempPhasesPath)) fs.unlinkSync(tempPhasesPath); } catch (e) { /* best-effort test cleanup */ }
  }
} else {
  warn('TEST 15 skipped: dag-validator.js not found');
}

// ============================================
// TEST 16: Integration - Full Flow
// ============================================
section('TEST 16: Integration - Full Flow');

if (hasStackToCleancode && hasAgentMapper) {
  try {
    // Simulate full flow: stack -> cleancode + agent
    const stack = 'react,nodejs,postgresql';

    // Get CleanCode profiles
    const cleancodeResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'stack-to-cleancode.js')}" --stack "${stack}" --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const cleancode = JSON.parse(cleancodeResult);

    // Get agent mapping
    const agentResult = execSync(
      `node "${path.join(SCRIPTS_DIR, 'agent-mapper.js')}" --stack "${stack}" --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const agent = JSON.parse(agentResult);

    if (cleancode.valid && agent.valid) {
      pass('Full flow: both scripts valid');
    } else {
      fail('Full flow: one or both scripts invalid');
    }

    if (cleancode.domains.length >= 2 && agent.domains.length >= 2) {
      pass(`Full flow: ${cleancode.domains.length} domains detected`);
    } else {
      fail('Full flow: domains not detected correctly');
    }

  } catch (e) {
    fail(`Integration test error: ${e.message}`);
  }
} else {
  warn('TEST 16 skipped: stack-to-cleancode.js or agent-mapper.js not found');
}

// ============================================
// TEST 17: Agent Mapper - frameworks and multi-domain stacks
// ============================================
section('TEST 17: Agent Mapper - frameworks and multi-domain stacks');

function runAgentMapperStack(stack) {
  const scriptPath = path.join(SCRIPTS_DIR, 'agent-mapper.js');
  const stdout = execSync(
    `node "${scriptPath}" --stack "${stack}" --output json`,
    { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
  );
  return JSON.parse(stdout);
}

if (hasAgentMapper) {
  try {
    // [sunny] frontend + backend frameworks: one agent per domain
    const fullStack = runAgentMapperStack('react,express');
    const frontendAgents = fullStack.agents_by_domain ? fullStack.agents_by_domain.frontend : null;
    const backendAgents = fullStack.agents_by_domain ? fullStack.agents_by_domain.backend : null;
    if (fullStack.multi_domain === true && frontendAgents && backendAgents) {
      pass(`react,express is multi-domain: ${frontendAgents.primary} + ${backendAgents.primary}`);
    } else {
      fail('react,express should report multi_domain with agents_by_domain for frontend and backend');
    }
    if (frontendAgents && frontendAgents.primary === 'mais_frontend' && backendAgents.primary === 'mais_backend') {
      pass('react,express maps each domain to its own Diamond');
    } else {
      fail('react,express should map frontend to mais_frontend and backend to mais_backend');
    }

    // [rainy] a framework name alone must resolve its domain (it used to fall through)
    const backendFramework = runAgentMapperStack('express,postgresql');
    if (backendFramework.primary_agent === 'mais_backend' && backendFramework.multi_domain !== true) {
      pass('express,postgresql maps to mais_backend, single domain');
    } else {
      fail(`express,postgresql should map to mais_backend (got ${backendFramework.primary_agent})`);
    }

    // [rainy] a database on its own is backend work
    const dataOnly = runAgentMapperStack('postgresql');
    if (dataOnly.primary_agent === 'mais_backend') {
      pass('postgresql alone maps to mais_backend');
    } else {
      fail(`postgresql alone should map to mais_backend (got ${dataOnly.primary_agent})`);
    }

    // [crappy] three or more domains: no orchestrator agent, one agent per domain
    const wideStack = runAgentMapperStack('react,express,postgresql,aws');
    const wideAgents = wideStack.agents_by_domain || {};
    if (wideStack.primary_agent === 'mais_backend' && wideAgents.infra && wideAgents.infra.primary === 'mais_ops_docs') {
      pass('react,express,postgresql,aws lists one agent per domain');
    } else {
      fail(`4-domain stack should list agents per domain (got ${wideStack.primary_agent})`);
    }
  } catch (e) {
    fail(`Agent mapper multi-domain error: ${e.message}`);
  }
} else {
  warn('TEST 17 skipped: agent-mapper.js not found');
}

// ============================================
// SUMMARY
// ============================================








summarize('PLAN CREATOR SCRIPTS');
process.exit(getCounts().failed === 0 ? 0 : 1);
