/**
 * MAIS+ Plan Mode Test Suite
 * Integration tests for plan mode v2.0 enhancements
 *
 * @version 2.0.0
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { getProjectRoot } = require('../../scripts/shared/project-root');

const PROJECT_ROOT = getProjectRoot();
const PLAN_MODE_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'plan-mode');

/**
 * Test helper: Execute script and return result
 */
function execScript(script, args) {
    try {
        const cmd = `node ${path.join(PLAN_MODE_DIR, script)} ${args}`;
        const output = execSync(cmd, { encoding: 'utf8', cwd: PROJECT_ROOT });
        return { success: true, output: JSON.parse(output) };
    } catch (error) {
        // Script may have exited with code 1 but still output JSON
        if (error.stdout) {
            try {
                const jsonOutput = JSON.parse(error.stdout);
                return { success: false, output: jsonOutput, error: error.message };
            } catch (e) {
                // Not JSON, return error message
                return { success: false, error: error.message };
            }
        }
        return { success: false, error: error.message };
    }
}

/**
 * Test: Re-entry detection
 */
function testReentryDetection() {
    console.log('TEST: Re-entry Detection');

    // Test 1: New session (no state)
    const result1 = execScript('reentry-detector.js', '--plan-id test-new-plan');
    if (result1.success && result1.output.reentry === false) {
        console.log('  PASS: New session detected');
    } else {
        console.log('  FAIL: New session detection');
        return false;
    }

    // Test 2: Create state file and test re-entry
    const testStatePath = path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_plan_mode', 'test-new-plan');
    fs.mkdirSync(testStatePath, { recursive: true });
    fs.writeFileSync(path.join(testStatePath, 'state.json'), JSON.stringify({
        plan_mode_id: 'test-new-plan',
        phase: 'design',
        started_at: new Date().toISOString()
    }));

    const result2 = execScript('reentry-detector.js', '--plan-id test-new-plan');
    if (result2.success && result2.output.reentry === true) {
        console.log('  PASS: Re-entry detected');
    } else {
        console.log('  FAIL: Re-entry detection');
        return false;
    }

    // Cleanup
    fs.rmSync(testStatePath, { recursive: true, force: true });

    return true;
}

/**
 * Test: Hash validation
 */
function testHashValidation() {
    console.log('TEST: Hash Validation');

    const testPlanPath = path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_plan_mode', 'test-hash', 'full_plan.md');
    fs.mkdirSync(path.dirname(testPlanPath), { recursive: true });

    // Create proper plan structure
    const planContent = {
        metadata: {
            project_id: 'test-hash',
            created_at: new Date().toISOString()
        },
        test: 'data'
    };
    fs.writeFileSync(testPlanPath, JSON.stringify(planContent, null, 2));

    // Test 1: Initial hash generation
    const result1 = execScript('hash-validator.js', `--plan-path ${testPlanPath}`);
    if (result1.success && result1.output.valid === true && result1.output.hash) {
        console.log('  PASS: Hash generated');
    } else {
        console.log('  FAIL: Hash generation');
        console.log('    Got:', result1.success ? result1.output : result1.error);
        return false;
    }

    const storedHash = result1.output.hash;

    // Test 2: Hash verification
    const result2 = execScript('hash-validator.js', `--plan-path ${testPlanPath} --verify ${storedHash}`);
    if (result2.success && result2.output.matches === true) {
        console.log('  PASS: Hash verified');
    } else {
        console.log('  FAIL: Hash verification');
        console.log('    Got:', result2.success ? result2.output : result2.error);
        return false;
    }

    // Test 3: Tamper detection - modify content but keep hash
    const tamperedPlan = {
        metadata: {
            project_id: 'test-hash',
            content_hash: storedHash, // Keep old hash
            created_at: new Date().toISOString()
        },
        test: 'modified'
    };
    fs.writeFileSync(testPlanPath, JSON.stringify(tamperedPlan, null, 2));

    const result3 = execScript('hash-validator.js', `--plan-path ${testPlanPath}`);
    if (result3.success === false && result3.output.valid === false && result3.output.error === 'HASH_MISMATCH') {
        console.log('  PASS: Tamper detected');
    } else {
        console.log('  FAIL: Tamper detection');
        console.log('    Got:', result3.success ? result3.output : result3.error);
        return false;
    }

    // Cleanup
    fs.rmSync(path.dirname(testPlanPath), { recursive: true, force: true });

    return true;
}

/**
 * Test: Exit survey
 */
function testExitSurvey() {
    console.log('TEST: Exit Survey');

    // Create test state
    const testPlanPath = path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_plan_mode', 'test-survey');
    fs.mkdirSync(testPlanPath, { recursive: true });
    fs.writeFileSync(path.join(testPlanPath, 'state.json'), JSON.stringify({
        plan_mode_id: 'test-survey',
        phase: 'exit_plan_mode',
        intent_sequence: [{ type: 'create' }, { type: 'validate' }],
        execution_mode: 'sequential'
    }));

    // Test 1: Display survey
    const result1 = execScript('exit-plan-mode.js', '--plan-id test-survey --survey');
    if (result1.success && result1.output.status === 'waiting_approval' && result1.output.display) {
        console.log('  PASS: Survey displayed');
    } else {
        console.log('  FAIL: Survey display');
        console.log('    Got:', result1.success ? result1.output : result1.error);
        return false;
    }

    // Test 2: Record approval
    const result2 = execScript('exit-plan-mode.js', '--plan-id test-survey --approve 7');
    if (result2.success && result2.output.action === 'approve_implement') {
        console.log('  PASS: Approval recorded');
    } else {
        console.log('  FAIL: Approval recording');
        return false;
    }

    // Test 3: Invalid option
    const result3 = execScript('exit-plan-mode.js', '--plan-id test-survey --approve X');
    // The script returns {success: false, error: "INVALID_OPTION"} with exit code 1
    // Our updated execScript now captures stdout even on error
    if (result3.output && result3.output.error === 'INVALID_OPTION') {
        console.log('  PASS: Invalid option rejected');
    } else {
        console.log('  FAIL: Invalid option rejection');
        console.log('    Got:', result3.output || result3.error);
        return false;
    }

    // Cleanup
    fs.rmSync(testPlanPath, { recursive: true, force: true });

    return true;
}

/**
 * Test: Phase guards template
 */
function testPhaseGuardsTemplate() {
    console.log('TEST: Phase Guards Template');

    const templatePath = path.join(PROJECT_ROOT, '.claude', 'core', 'templates', 'plan-mode', 'phase_guards.md');

    if (!fs.existsSync(templatePath)) {
        console.log('  FAIL: Template not found');
        return false;
    }

    const content = fs.readFileSync(templatePath, 'utf8');

    const requiredPhases = ['Phase 1: Understanding', 'Phase 2: Design', 'Phase 3: Review', 'Phase 4: Final Plan', 'P5: Exit Survey', 'P6: Implementation'];
    const missingPhases = requiredPhases.filter(phase => !content.includes(phase));

    if (missingPhases.length === 0) {
        console.log('  PASS: All phase guards present');
        return true;
    } else {
        console.log(`  FAIL: Missing phases: ${missingPhases.join(', ')}`);
        return false;
    }
}

/**
 * Test: Subagent injection template
 */
function testSubagentInjectionTemplate() {
    console.log('TEST: Subagent Injection Template');

    const templatePath = path.join(PROJECT_ROOT, '.claude', 'core', 'templates', 'plan-mode', 'subagent_prompt_injection.md');

    if (!fs.existsSync(templatePath)) {
        console.log('  FAIL: Template not found');
        return false;
    }

    const content = fs.readFileSync(templatePath, 'utf8');

    const requiredVars = ['{phase}', '{plan_mode_id}', '{intent_type}', '{request}'];
    const missingVars = requiredVars.filter(v => !content.includes(v));

    if (missingVars.length === 0 && content.includes('READ-ONLY')) {
        console.log('  PASS: Template valid with all variables');
        return true;
    } else {
        console.log(`  FAIL: Missing variables: ${missingVars.join(', ')}`);
        return false;
    }
}

/**
 * Test: DBZ words data file
 */
function testDbzWordsData() {
    console.log('TEST: DBZ Words Data File');

    const dataPath = path.join(PROJECT_ROOT, '.claude', 'core', 'data', 'dbz_words.json');

    if (!fs.existsSync(dataPath)) {
        console.log('  FAIL: Data file not found');
        return false;
    }

    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

    if (Array.isArray(data.words) && data.words.length >= 60) {
        console.log(`  PASS: ${data.words.length} DBZ words loaded`);
        return true;
    } else {
        console.log('  FAIL: Insufficient DBZ words');
        return false;
    }
}

/**
 * Run all tests
 */
function runAllTests() {
    console.log('========================================');
    console.log('MAIS+ Plan Mode Test Suite v2.0');
    console.log('========================================\n');

    const tests = [
        testReentryDetection,
        testHashValidation,
        testExitSurvey,
        testPhaseGuardsTemplate,
        testSubagentInjectionTemplate,
        testDbzWordsData
    ];

    const results = tests.map(test => test());
    const passed = results.filter(r => r === true).length;
    const failed = results.filter(r => r === false).length;

    console.log('\n========================================');
    console.log(`RESULTS: ${passed}/${tests.length} tests passed`);
    if (failed > 0) {
        console.log(`FAILED: ${failed} tests`);
        process.exit(1);
    } else {
        console.log('SUCCESS: All tests passed');
    }
    console.log('========================================');

    process.exit(failed > 0 ? 1 : 0);
}

if (require.main === module) {
    runAllTests();
}

module.exports = { runAllTests };
