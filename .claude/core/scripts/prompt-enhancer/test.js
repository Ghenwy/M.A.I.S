/**
 * MAIS+ Prompt Enhancer - Test Suite
 *
 * Tests for the MAIS-PROMPTS enhancement system.
 */

const assert = require('assert');
const PromptEnhancer = require('./index');
const ModeDetector = require('./mode-detector');
const TaskClassifier = require('./task-classifier');
const EnhancementMatrix = require('./enhancement-matrix');

// Test cases
const TEST_CASES = {
  mode_detection: [
    { prompt: 'implementar login', expectedMode: 'linear' },
    { prompt: 'implement user authentication', expectedMode: 'linear' },
    { prompt: 'fix bug in payment', expectedMode: 'linear' },
    { prompt: 'create component Button', expectedMode: 'linear' },
    { prompt: 'REST vs GraphQL', expectedMode: 'tot' },
    { prompt: 'compare React and Vue', expectedMode: 'tot' },
    { prompt: 'design microservices architecture', expectedMode: 'tot' },
    { prompt: 'which database should I use', expectedMode: 'tot' },
    { prompt: 'evaluar opciones de caching', expectedMode: 'tot' },
    { prompt: 'mejor forma de hacer auth', expectedMode: 'tot' }
  ],
  task_classification: [
    { prompt: 'implement user authentication', expectedTask: 'code_generation' },
    { prompt: 'fix login bug', expectedTask: 'debugging' },
    { prompt: 'refactor UserModule', expectedTask: 'refactoring' },
    { prompt: 'write tests for API', expectedTask: 'testing' },
    { prompt: 'document the API endpoints', expectedTask: 'documentation' },
    { prompt: 'compare REST vs GraphQL', expectedTask: 'research' },
    { prompt: 'review security code', expectedTask: 'code_review' }
  ],
  enhancement_decision: [
    { prompt: 'fix', expectedAction: 'auto' }, // Very short - should auto enhance
    { prompt: 'implement authentication for my React application with JWT tokens and refresh capability, including proper error handling and loading states. Return the code as TypeScript files with proper types. Use the context of an existing Express.js backend.', expectedAction: 'skip' } // Well structured - should skip
  ]
};

/**
 * Run all tests
 */
async function runTests() {
  console.log('=== MAIS+ Prompt Enhancer Test Suite ===\n');

  let passed = 0;
  let failed = 0;

  // Test 1: Mode Detection
  console.log('1. Mode Detection Tests');
  console.log('-----------------------');
  for (const test of TEST_CASES.mode_detection) {
    try {
      const detector = new ModeDetector();
      const result = detector.detect(test.prompt);
      const status = result.mode === test.expectedMode ? 'PASS' : 'FAIL';

      if (result.mode === test.expectedMode) {
        console.log(`  [PASS] "${test.prompt}" -> ${result.mode}`);
        passed++;
      } else {
        console.log(`  [FAIL] "${test.prompt}" -> Expected ${test.expectedMode}, got ${result.mode}`);
        failed++;
      }
    } catch (error) {
      console.log(`  [ERROR] "${test.prompt}" -> ${error.message}`);
      failed++;
    }
  }

  console.log('');

  // Test 2: Task Classification
  console.log('2. Task Classification Tests');
  console.log('----------------------------');
  for (const test of TEST_CASES.task_classification) {
    try {
      const classifier = new TaskClassifier();
      const result = classifier.classify(test.prompt);

      if (result === test.expectedTask) {
        console.log(`  [PASS] "${test.prompt}" -> ${result}`);
        passed++;
      } else {
        console.log(`  [FAIL] "${test.prompt}" -> Expected ${test.expectedTask}, got ${result}`);
        failed++;
      }
    } catch (error) {
      console.log(`  [ERROR] "${test.prompt}" -> ${error.message}`);
      failed++;
    }
  }

  console.log('');

  // Test 3: Enhancement Decision
  console.log('3. Enhancement Decision Tests');
  console.log('-----------------------------');
  for (const test of TEST_CASES.enhancement_decision) {
    try {
      const enhancer = new PromptEnhancer.PromptEnhancerHook();
      const analysis = enhancer.analyzePrompt(test.prompt);
      const modeDetector = new ModeDetector();
      const modeResult = modeDetector.detect(test.prompt);
      const matrix = new EnhancementMatrix();
      const decision = matrix.decide(test.prompt, analysis, modeResult);

      // For very short prompts, expect auto; for well-structured, expect skip
      const status = decision.action === test.expectedAction ? 'PASS' : 'FAIL';

      if (decision.action === test.expectedAction) {
        console.log(`  [PASS] "${test.prompt.substring(0, 40)}..." -> ${decision.action}`);
        passed++;
      } else {
        console.log(`  [FAIL] "${test.prompt.substring(0, 40)}..." -> Expected ${test.expectedAction}, got ${decision.action}`);
        failed++;
      }
    } catch (error) {
      console.log(`  [ERROR] "${test.prompt.substring(0, 40)}..." -> ${error.message}`);
      failed++;
    }
  }

  console.log('');

  // Test 4: Full Enhancement
  console.log('4. Full Enhancement Tests');
  console.log('-------------------------');
  try {
    const enhancer = new PromptEnhancer.PromptEnhancerHook({ mode: 'auto' });

    // Test linear mode
    const linearResult = await enhancer.preProcess('implement user authentication', { forceEnhance: true });
    if (linearResult.enhanced && linearResult.enhanced.includes('MAIS-PROMPTS')) {
      console.log(`  [PASS] Linear enhancement generated`);
      passed++;
    } else {
      console.log(`  [FAIL] Linear enhancement failed`);
      failed++;
    }

    // Test ToT mode
    const totResult = await enhancer.preProcess('compare REST vs GraphQL', { forceEnhance: true });
    if (totResult.mode === 'tot' && totResult.enhanced && totResult.enhanced.includes('Paths')) {
      console.log(`  [PASS] ToT enhancement generated with Paths`);
      passed++;
    } else {
      console.log(`  [FAIL] ToT enhancement missing Paths component`);
      failed++;
    }
  } catch (error) {
    console.log(`  [ERROR] Full enhancement -> ${error.message}`);
    failed++;
  }

  console.log('');

  // Test 5: Component Selection
  console.log('5. Component Selection Tests');
  console.log('----------------------------');
  try {
    const enhancer = new PromptEnhancer.PromptEnhancerHook();

    const codeGenComponents = enhancer.selectComponents('code_generation', 'linear');
    if (codeGenComponents.includes('M1') && codeGenComponents.includes('O')) {
      console.log(`  [PASS] Code generation components: ${codeGenComponents.join(', ')}`);
      passed++;
    } else {
      console.log(`  [FAIL] Code generation missing required components`);
      failed++;
    }

    const archComponents = enhancer.selectComponents('architecture_decision', 'tot');
    if (archComponents.includes('P2') && archComponents.includes('S2')) {
      console.log(`  [PASS] Architecture decision includes ToT components: ${archComponents.join(', ')}`);
      passed++;
    } else {
      console.log(`  [FAIL] Architecture decision missing ToT components`);
      failed++;
    }
  } catch (error) {
    console.log(`  [ERROR] Component selection -> ${error.message}`);
    failed++;
  }

  console.log('');

  // Summary
  console.log('=== Test Summary ===');
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);
  console.log(`Success Rate: ${((passed / (passed + failed)) * 100).toFixed(1)}%`);

  return { passed, failed, total: passed + failed };
}

// Run tests if executed directly
if (require.main === module) {
  runTests().then(result => {
    process.exit(result.failed > 0 ? 1 : 0);
  }).catch(err => {
    console.error('Test error:', err);
    process.exit(1);
  });
}

module.exports = { runTests, TEST_CASES };
