#!/usr/bin/env node
/**
 * MAIS+ Framework - Prompt Enhancer Test Suite
 *
 * Tests for MAIS-PROMPTS enhancement system including:
 * - Mode Detection (Linear vs ToT)
 * - Task Classification (8 types)
 * - Enhancement Decision Matrix (AUTO/SUGGEST/SKIP)
 * - Intent Filter v1.1 (Two-filter detection)
 *
 * @created 2026-02-18
 * @version 1.1.0
 */

const path = require('path');

// Import and run the main test suite
const mainTestPath = path.join(__dirname, '../../scripts/prompt-enhancer/test.js');

// Run the tests
async function runTests() {
  const { runTests: runMainTests } = require(mainTestPath);
  const result = await runMainTests();

  // Exit with appropriate code
  process.exit(result.failed > 0 ? 1 : 0);
}

// Run if executed directly
if (require.main === module) {
  runTests().catch(err => {
    console.error('Test error:', err);
    process.exit(1);
  });
}

module.exports = { runTests };
