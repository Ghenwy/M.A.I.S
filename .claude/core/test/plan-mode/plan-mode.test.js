/**
 * @owner mais_tech_worker_one
 * MAIS+ Plan Mode Test Suite
 * Foundation Features G-6 (Confidence Badge) + G-2 (Progress Bar) + MR-2 (Intent Chaining)
 *
 * Aggregates all plan-mode tests:
 * - confidence-scorer.test.js (Phase 1)
 * - progress-emitter.test.js (Phase 1)
 * - intent-analyzer.test.js (Phase 3 - MR-2)
 *
 * @version 2.0.0
 */

const { execSync } = require('child_process');
const path = require('path');

const TEST_DIR = __dirname;

/**
 * Run individual test file
 */
function runTestFile(testFile) {
    const testPath = path.join(TEST_DIR, testFile);

    try {
        const output = execSync(`node "${testPath}"`, {
            encoding: 'utf8',
            cwd: TEST_DIR
        });

        // Parse results from output
        const lines = output.split('\n');
        const resultLine = lines.find(l => l.includes('Results:'));

        if (resultLine) {
            const match = resultLine.match(/Results: (\d+) passed, (\d+) failed/);
            if (match) {
                return {
                    file: testFile,
                    passed: parseInt(match[1], 10),
                    failed: parseInt(match[2], 10),
                    output
                };
            }
        }

        return { file: testFile, passed: 0, failed: 1, output };
    } catch (error) {
        return { file: testFile, passed: 0, failed: 1, output: error.stdout || error.stderr };
    }
}

/**
 * Run all plan-mode tests
 */
function runTests() {
    const tests = [
        'confidence-scorer.test.js',
        'progress-emitter.test.js',
        'intent-analyzer.test.js'
    ];

    console.log('========================================');
    console.log('Plan Mode Test Suite (G-6 + G-2 + MR-2)');
    console.log('========================================\n');

    let totalPassed = 0;
    let totalFailed = 0;
    const results = [];

    tests.forEach(test => {
        console.log(`Running ${test}...`);
        const result = runTestFile(test);
        results.push(result);

        totalPassed += result.passed;
        totalFailed += result.failed;

        console.log(`  [${result.failed === 0 ? 'PASS' : 'FAIL'}] ${result.passed} passed, ${result.failed} failed`);
        console.log('');
    });

    console.log('========================================');
    console.log(`Total: ${totalPassed} passed, ${totalFailed} failed`);
    console.log('========================================');

    return {
        suite: 'plan-mode',
        total: totalPassed + totalFailed,
        passed: totalPassed,
        failed: totalFailed,
        results
    };
}

// CLI entry point
if (require.main === module) {
    const summary = runTests();
    process.exit(summary.failed > 0 ? 1 : 0);
}

module.exports = { runTests };
