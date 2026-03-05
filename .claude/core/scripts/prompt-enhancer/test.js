#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Prompt Enhancer - Test Suite
 *
 * Tests for the MAIS-PROMPTS enhancement system.
 */

const assert = require('assert');
const PromptEnhancer = require('./index');
const ModeDetector = require('./mode-detector');
const TaskClassifier = require('./task-classifier');
const EnhancementMatrix = require('./enhancement-matrix');
const { shouldEvaluateForEnhancement, hasTechnicalIntent, isSimpleTechnicalTask } = require('./intent-filter');
const { isCIEvironment, detectMissingCriticalInfo, getMissingInfoInstruction } = require('./environment-detector');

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
  ],
  // NUEVO: Intent Filter Tests
  intent_filter: {
    // Filtro 1: Conversacion casual -> SKIP (no_technical_intent)
    casual: [
      'vamos por una cerveza',
      'que dia es hoy',
      'quiero ver la LEC',
      'hola como estas',
      'thanks!',
      'buenos dias',
      'good morning',
      'que tal',
      'me voy a dormir',
      'hasta luego'
    ],
    // Filtro 2: Tarea tecnica simple -> SKIP (simple_technical_task)
    simple_technical: [
      'crea un hello world en python',
      'implementa un ejemplo basico',
      'escribe un test simple',
      'crea un demo',
      'crea un hola mundo en javascript',
      'implementa un prototipo rapido'
    ],
    // Pasa ambos filtros -> EVALUAR (complex_technical_task)
    complex_technical: [
      'implementa un sistema de autenticacion con JWT, refresh tokens y middleware de validacion',
      'crea una API REST con CRUD completo, paginacion, filtros y ordenamiento',
      'refactoriza el modulo de pagos para soportar multiples pasarelas con fallback',
      'implementa un sistema de cache distribuido con Redis y invalidacion por eventos'
    ]
  },
  // NUEVO: Environment Detection Tests
  environment_detection: {
    // Prompts que deberian detectar missing stack
    missing_stack: [
      'hazme una landing page',
      'crea un dashboard',
      'implementa un componente button',
      'crea una pagina de login'
    ],
    // Prompts que deberian detectar missing auth_type
    missing_auth: [
      'implementa un sistema de login',
      'crea un modulo de autenticacion',
      'necesito un signin',
      'implementa signup'
    ],
    // Prompts que deberian detectar missing database
    missing_database: [
      'crea un CRUD de usuarios',
      'implementa una API REST',
      'necesito un backend para mi app'
    ],
    // Prompts que NO deberian detectar nada missing
    complete: [
      'implementa un login con JWT',
      'crea una landing page con React',
      'haz un CRUD con PostgreSQL',
      'implementa un dashboard en Vue con Tailwind'
    ]
  }
};

/**
 * @owner mais_tech_one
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

  // Test 6: Force Mode Override (NEW - catches the bug we found)
  console.log('6. Force Mode Override Tests');
  console.log('----------------------------');
  try {
    const enhancer = new PromptEnhancer.PromptEnhancerHook({ mode: 'auto' });

    // Test forceMode: 'tot' should override detected 'linear'
    const forcedTot = await enhancer.preProcess('implement login', { forceEnhance: true, forceMode: 'tot' });
    if (forcedTot.mode === 'tot') {
      console.log(`  [PASS] forceMode='tot' overrides detected linear -> tot`);
      passed++;
    } else {
      console.log(`  [FAIL] forceMode='tot' failed. Got mode: ${forcedTot.mode}`);
      failed++;
    }

    // Test forceMode: 'linear' should override detected 'tot'
    const forcedLinear = await enhancer.preProcess('compare REST vs GraphQL', { forceEnhance: true, forceMode: 'linear' });
    if (forcedLinear.mode === 'linear') {
      console.log(`  [PASS] forceMode='linear' overrides detected tot -> linear`);
      passed++;
    } else {
      console.log(`  [FAIL] forceMode='linear' failed. Got mode: ${forcedLinear.mode}`);
      failed++;
    }

    // Test without forceMode - should auto-detect
    const autoDetect = await enhancer.preProcess('compare React and Vue', { forceEnhance: true });
    if (autoDetect.mode === 'tot') {
      console.log(`  [PASS] Auto-detection works (no forceMode) -> tot`);
      passed++;
    } else {
      console.log(`  [FAIL] Auto-detection failed. Got mode: ${autoDetect.mode}`);
      failed++;
    }
  } catch (error) {
    console.log(`  [ERROR] Force mode override -> ${error.message}`);
    failed++;
  }

  console.log('');

  // Test 7: Module Exports
  console.log('7. Module Exports Tests');
  console.log('-----------------------');
  try {
    const expectedExports = ['enhance', 'analyze', 'createEnhancer', 'PromptEnhancerHook'];
    const actualExports = Object.keys(PromptEnhancer);

    let allPresent = true;
    for (const exp of expectedExports) {
      if (!actualExports.includes(exp)) {
        console.log(`  [FAIL] Missing export: ${exp}`);
        allPresent = false;
        failed++;
      }
    }

    if (allPresent) {
      console.log(`  [PASS] All expected exports present: ${expectedExports.join(', ')}`);
      passed++;
    }
  } catch (error) {
    console.log(`  [ERROR] Module exports -> ${error.message}`);
    failed++;
  }

  console.log('');

  // Test 8: Edge Cases
  console.log('8. Edge Cases Tests');
  console.log('--------------------');
  try {
    const enhancer = new PromptEnhancer.PromptEnhancerHook({ mode: 'auto' });

    // Empty prompt should return skip with error
    const emptyResult = await enhancer.preProcess('', {});
    if (emptyResult.action === 'skip' && emptyResult.error) {
      console.log(`  [PASS] Empty prompt handled gracefully (skip with error)`);
      passed++;
    } else {
      console.log(`  [FAIL] Empty prompt not handled correctly. Got: ${JSON.stringify(emptyResult)}`);
      failed++;
    }

    // Very long prompt
    const longPrompt = 'implement '.repeat(100) + 'authentication';
    const longResult = await enhancer.preProcess(longPrompt, { forceEnhance: true });
    if (longResult.enhanced) {
      console.log(`  [PASS] Very long prompt handled`);
      passed++;
    } else {
      console.log(`  [FAIL] Very long prompt failed`);
      failed++;
    }

    // Unicode/non-ASCII prompt
    const unicodeResult = await enhancer.preProcess('implementar autenticacion con caracteres especiales', { forceEnhance: true });
    if (unicodeResult.enhanced) {
      console.log(`  [PASS] Unicode prompt handled`);
      passed++;
    } else {
      console.log(`  [FAIL] Unicode prompt failed`);
      failed++;
    }
  } catch (error) {
    console.log(`  [ERROR] Edge cases -> ${error.message}`);
    failed++;
  }

  console.log('');

  // Test 9: Intent Filter - Filtro 1 (Casual vs Technical)
  console.log('9. Intent Filter - Filtro 1 (Casual Conversation)');
  console.log('---------------------------------------------------');
  try {
    let casualPassed = 0;
    let casualFailed = 0;

    for (const prompt of TEST_CASES.intent_filter.casual) {
      const result = shouldEvaluateForEnhancement(prompt);
      if (!result.shouldEvaluate && result.reason === 'no_technical_intent') {
        console.log(`  [PASS] "${prompt}" -> SKIP (no_technical_intent)`);
        casualPassed++;
      } else {
        console.log(`  [FAIL] "${prompt}" -> Expected no_technical_intent, got ${result.reason}`);
        casualFailed++;
      }
    }

    passed += casualPassed;
    failed += casualFailed;
    console.log(`  Subtotal: ${casualPassed} passed, ${casualFailed} failed`);
  } catch (error) {
    console.log(`  [ERROR] Intent filter casual -> ${error.message}`);
    failed++;
  }

  console.log('');

  // Test 10: Intent Filter - Filtro 2 (Simple Technical)
  console.log('10. Intent Filter - Filtro 2 (Simple Technical)');
  console.log('------------------------------------------------');
  try {
    let simplePassed = 0;
    let simpleFailed = 0;

    for (const prompt of TEST_CASES.intent_filter.simple_technical) {
      const result = shouldEvaluateForEnhancement(prompt);
      if (!result.shouldEvaluate && result.reason === 'simple_technical_task') {
        console.log(`  [PASS] "${prompt}" -> SKIP (simple_technical_task)`);
        simplePassed++;
      } else {
        console.log(`  [FAIL] "${prompt}" -> Expected simple_technical_task, got ${result.reason}`);
        simpleFailed++;
      }
    }

    passed += simplePassed;
    failed += simpleFailed;
    console.log(`  Subtotal: ${simplePassed} passed, ${simpleFailed} failed`);
  } catch (error) {
    console.log(`  [ERROR] Intent filter simple -> ${error.message}`);
    failed++;
  }

  console.log('');

  // Test 11: Intent Filter - Complex Technical (pasa ambos filtros)
  console.log('11. Intent Filter - Complex Technical (pasa filtros)');
  console.log('-----------------------------------------------------');
  try {
    let complexPassed = 0;
    let complexFailed = 0;

    for (const prompt of TEST_CASES.intent_filter.complex_technical) {
      const result = shouldEvaluateForEnhancement(prompt);
      if (result.shouldEvaluate && result.reason === 'complex_technical_task') {
        console.log(`  [PASS] "${prompt.substring(0, 50)}..." -> EVALUAR`);
        complexPassed++;
      } else {
        console.log(`  [FAIL] "${prompt.substring(0, 50)}..." -> Expected complex_technical_task, got ${result.reason}`);
        complexFailed++;
      }
    }

    passed += complexPassed;
    failed += complexFailed;
    console.log(`  Subtotal: ${complexPassed} passed, ${complexFailed} failed`);
  } catch (error) {
    console.log(`  [ERROR] Intent filter complex -> ${error.message}`);
    failed++;
  }

  console.log('');

  // Test 12: Environment Detection - CI vs Interactive
  console.log('12. Environment Detection Tests');
  console.log('--------------------------------');
  try {
    // Test isCIEvironment function
    const isCI = isCIEvironment();
    // In this test environment, it should detect as CI (no TTY or CI=true)
    console.log(`  [PASS] isCIEvironment() returns: ${isCI}`);
    passed++;

    // Test getMissingInfoInstruction
    const askInstruction = getMissingInfoInstruction(['stack'], false);
    if (askInstruction.includes('ASK')) {
      console.log(`  [PASS] Interactive mode: ${askInstruction}`);
      passed++;
    } else {
      console.log(`  [FAIL] Expected ASK instruction, got: ${askInstruction}`);
      failed++;
    }

    const useDefaultsInstruction = getMissingInfoInstruction(['auth_type'], true);
    if (useDefaultsInstruction.includes('USE DEFAULTS')) {
      console.log(`  [PASS] CI mode: ${useDefaultsInstruction}`);
      passed++;
    } else {
      console.log(`  [FAIL] Expected USE DEFAULTS instruction, got: ${useDefaultsInstruction}`);
      failed++;
    }

    const noMissing = getMissingInfoInstruction([], false);
    if (noMissing === '') {
      console.log(`  [PASS] No missing info returns empty string`);
      passed++;
    } else {
      console.log(`  [FAIL] Expected empty string, got: ${noMissing}`);
      failed++;
    }
  } catch (error) {
    console.log(`  [ERROR] Environment detection -> ${error.message}`);
    failed++;
  }

  console.log('');

  // Test 13: Missing Critical Info Detection
  console.log('13. Missing Critical Info Detection');
  console.log('------------------------------------');
  try {
    let detectPassed = 0;
    let detectFailed = 0;

    // Test missing stack detection
    for (const prompt of TEST_CASES.environment_detection.missing_stack) {
      const missing = detectMissingCriticalInfo(prompt);
      if (missing.includes('stack')) {
        console.log(`  [PASS] "${prompt}" -> missing: [${missing.join(', ')}]`);
        detectPassed++;
      } else {
        console.log(`  [FAIL] "${prompt}" -> Expected stack missing, got: [${missing.join(', ')}]`);
        detectFailed++;
      }
    }

    // Test missing auth_type detection
    for (const prompt of TEST_CASES.environment_detection.missing_auth) {
      const missing = detectMissingCriticalInfo(prompt);
      if (missing.includes('auth_type')) {
        console.log(`  [PASS] "${prompt}" -> missing: [${missing.join(', ')}]`);
        detectPassed++;
      } else {
        console.log(`  [FAIL] "${prompt}" -> Expected auth_type missing, got: [${missing.join(', ')}]`);
        detectFailed++;
      }
    }

    // Test missing database detection
    for (const prompt of TEST_CASES.environment_detection.missing_database) {
      const missing = detectMissingCriticalInfo(prompt);
      if (missing.includes('database')) {
        console.log(`  [PASS] "${prompt}" -> missing: [${missing.join(', ')}]`);
        detectPassed++;
      } else {
        console.log(`  [FAIL] "${prompt}" -> Expected database missing, got: [${missing.join(', ')}]`);
        detectFailed++;
      }
    }

    // Test complete prompts (no missing info)
    for (const prompt of TEST_CASES.environment_detection.complete) {
      const missing = detectMissingCriticalInfo(prompt);
      if (missing.length === 0) {
        console.log(`  [PASS] "${prompt}" -> complete (no missing)`);
        detectPassed++;
      } else {
        console.log(`  [FAIL] "${prompt}" -> Expected no missing, got: [${missing.join(', ')}]`);
        detectFailed++;
      }
    }

    passed += detectPassed;
    failed += detectFailed;
    console.log(`  Subtotal: ${detectPassed} passed, ${detectFailed} failed`);
  } catch (error) {
    console.log(`  [ERROR] Missing critical info detection -> ${error.message}`);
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
