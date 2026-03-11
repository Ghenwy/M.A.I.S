/**
 * MAIS+ Framework - PRD to Plan Integration Test
 * Tests PRD generation and Plan creation compatibility
 *
 * @version 1.0.0
 */

const fs = require('fs');
const { execSync } = require('child_process');
const { writeJson, readJson } = require('../../scripts/shared/file-utils');

/**
 * Test PRD -> Plan compatibility
 */
async function testPRDToPlanCompatibility() {

  // Create a test PRD
  const testPRD = {
    metadata: {
      project_id: 'test-prd-plan-001',
      scope: 'PoC',
      stack: ['nodejs', 'react'],
      generated_at: new Date().toISOString()
    },
    objective: {
      what: 'Test PRD for compatibility',
      why: 'To verify PRD -> Plan compatibility bridge'
    },
    useCases: {
      CORE: [
        {
          id: 'UC-001',
          title: 'Test Core Use Case',
          priority: 'P0',
          flow: ['step1', 'step2', 'step3']
        }
      ],
      NICE: [],
      STRETCH: []
    },
    architecture: {
      pattern: 'layered',
      modules: [
        { name: 'frontend', stack: 'react' },
        { name: 'backend', stack: 'nodejs' }
      ]
    },
    constraints: {
      time: { ia_max: 2.5, human_max: 5 },
      qa_min: ['LINT', 'BUILD', 'SMOKE', 'UNIT']
    },
    qa: {
      gates: [
        { gate: 'LINT', required: true },
        { gate: 'BUILD', required: true }
      ]
    }
  };

  const testPRDPath = '.claude/Framework/temp/test-prd-compat.json';
  writeJson(testPRDPath, testPRD);

  try {
    // Test compatibility bridge
    const result = execSync(
      `node .claude/core/scripts/shared/compatibility-bridge.js --source prd --target plan --path ${testPRDPath} --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );

    const compatibility = JSON.parse(result);


    if (compatibility.errors.length > 0) {
    }

    if (compatibility.warnings.length > 0) {
    }

    const passed = compatibility.score >= 75;

    console.log(`\nResult: ${passed ? 'PASS' : 'FAIL'}`);

    // Cleanup
    fs.unlinkSync(testPRDPath);

    return passed;
  } catch (e) {
    console.error('Error:', e.message);
    if (fs.existsSync(testPRDPath)) {
      fs.unlinkSync(testPRDPath);
    }
    return false;
  }
}

/**
 * Test spec validator for PRD
 */
async function testPRDValidation() {

  const testPRD = {
    metadata: {
      project_id: 'test-prd-val-001',
      scope: 'MVP',
      stack: ['python', 'fastapi'],
      generated_at: new Date().toISOString()
    },
    objective: {
      what: 'Test project for validation',
      why: 'To test PRD validation'
    },
    useCases: { CORE: [] },
    architecture: {
      pattern: 'layered',
      modules: []
    },
    qa: {
      gates: []
    }
  };

  const testPRDPath = '.claude/Framework/temp/test-prd-val.json';
  writeJson(testPRDPath, testPRD);

  try {
    const result = execSync(
      `node .claude/core/scripts/shared/spec-validator.js --spec prd --path ${testPRDPath} --output json`,
      { encoding: 'utf8', timeout: 10000 }
    );

    const validation = JSON.parse(result);


    const passed = validation.valid === true;

    console.log(`\nResult: ${passed ? 'PASS' : 'FAIL'}`);

    // Cleanup
    fs.unlinkSync(testPRDPath);

    return passed;
  } catch (e) {
    console.error('Error:', e.message);
    if (fs.existsSync(testPRDPath)) {
      fs.unlinkSync(testPRDPath);
    }
    return false;
  }
}

/**
 * Run all PRD -> Plan tests
 */
async function runTests() {

  const results = {
    compatibility: await testPRDToPlanCompatibility(),
    validation: await testPRDValidation()
  };


  const total = Object.keys(results).length;
  const passed = Object.values(results).filter(r => r).length;


  const allPassed = passed === total;
  console.log(`\nStatus: ${allPassed ? 'PASS' : 'FAIL'}\n`);

  process.exit(allPassed ? 0 : 1);
}

if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { runTests };
