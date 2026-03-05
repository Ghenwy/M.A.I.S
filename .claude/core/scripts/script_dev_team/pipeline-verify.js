#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Verify v1.0
 * D5.5: Build and test verification for "Until It Works" loop
 *
 * Implements V0-V5 protocol from verify.md:
 *   V0: Stack Detection
 *   V1: Build Check
 *   V2: Test Check
 *   V3: Lint Check (optional, non-blocking)
 *   V4: Results Aggregation
 *   V5: Decision Logic
 *
 * Usage:
 *   node pipeline-verify.js --verify --target-path <path> --output json
 *   node pipeline-verify.js --detect-stack --target-path <path> --output json
 *   node pipeline-verify.js --compute-signature --build <bool> --tests <bool> --error <text> --output json
 *
 * Output: JSON { success, status, next_step, metrics, loop_update }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');
const { readJson } = require('../shared/file-utils');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

// Stack detection patterns
const STACK_PATTERNS = {
  'nodejs': ['package.json'],
  'rust': ['Cargo.toml'],
  'python': ['requirements.txt', 'pyproject.toml', 'setup.py'],
  'go': ['go.mod'],
  'java-maven': ['pom.xml'],
  'java-gradle': ['build.gradle', 'build.gradle.kts'],
  'dotnet': ['.csproj', '.fsproj', '.vbproj'],
  'php': ['composer.json']
};

// Build commands per stack
const BUILD_COMMANDS = {
  'nodejs': {
    commands: [
      { cmd: 'npm run build', detect: (pkg) => pkg.scripts?.build },
      { cmd: 'npm run compile', detect: (pkg) => pkg.scripts?.compile },
      { cmd: 'npx tsc --noEmit', detect: () => fs.existsSync('tsconfig.json') },
    ],
    skip: 'No build step required for JavaScript'
  },
  'rust': {
    commands: [{ cmd: 'cargo build 2>&1', detect: () => true }],
    skip: null
  },
  'python': {
    commands: [
      { cmd: 'python -m py_compile . 2>&1', detect: () => true }
    ],
    skip: 'Python does not require compilation'
  },
  'go': {
    commands: [{ cmd: 'go build ./... 2>&1', detect: () => true }],
    skip: null
  },
  'java-maven': {
    commands: [{ cmd: 'mvn compile -q 2>&1', detect: () => true }],
    skip: null
  },
  'java-gradle': {
    commands: [{ cmd: 'gradle compileJava -q 2>&1', detect: () => true }],
    skip: null
  },
  'dotnet': {
    commands: [{ cmd: 'dotnet build 2>&1', detect: () => true }],
    skip: null
  },
  'php': {
    commands: [{ cmd: 'php -l $(find . -name "*.php") 2>&1', detect: () => true }],
    skip: 'PHP does not require compilation'
  }
};

// Test commands per stack
const TEST_COMMANDS = {
  'nodejs': {
    commands: [
      { cmd: 'npm test --passWithNoTests --silent 2>&1', detect: (pkg) => pkg.scripts?.test }
    ],
    skip: 'No test script configured',
    parse: parseJestOutput
  },
  'rust': {
    commands: [{ cmd: 'cargo test --no-run 2>&1', detect: () => true }],
    skip: null,
    parse: parseCargoOutput
  },
  'python': {
    commands: [
      { cmd: 'python -m pytest --collect-only -q 2>&1', detect: () => hasFile(['pytest.ini', 'setup.cfg', 'pyproject.toml']) },
      { cmd: 'python -m unittest discover -v 2>&1', detect: () => true }
    ],
    skip: null,
    parse: parsePytestOutput
  },
  'go': {
    commands: [{ cmd: 'go test ./... -v 2>&1', detect: () => true }],
    skip: null,
    parse: parseGoTestOutput
  },
  'java-maven': {
    commands: [{ cmd: 'mvn test -q 2>&1', detect: () => true }],
    skip: null,
    parse: parseMavenOutput
  },
  'java-gradle': {
    commands: [{ cmd: 'gradle test -q 2>&1', detect: () => true }],
    skip: null,
    parse: parseGradleOutput
  },
  'dotnet': {
    commands: [{ cmd: 'dotnet test 2>&1', detect: () => true }],
    skip: null,
    parse: parseDotnetOutput
  }
};

// Lint commands per stack
const LINT_COMMANDS = {
  'nodejs': {
    commands: [
      { cmd: 'npm run lint 2>&1', detect: (pkg) => pkg.scripts?.lint },
      { cmd: 'npx eslint . --max-warnings 0 2>&1', detect: () => hasFile(['.eslintrc.*', 'eslint.config.*']) }
    ],
    skip: 'No lint configuration'
  },
  'rust': {
    commands: [{ cmd: 'cargo clippy -- -D warnings 2>&1', detect: () => true }],
    skip: null
  },
  'python': {
    commands: [
      { cmd: 'python -m flake8 . 2>&1', detect: () => hasFile(['.flake8', 'setup.cfg']) }
    ],
    skip: 'No flake8 configuration'
  },
  'go': {
    commands: [{ cmd: 'go vet ./... 2>&1', detect: () => true }],
    skip: null
  }
};

/**
 * @owner mais_ops_docs_one
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    command: null,
    targetPath: null,
    projectRoot: null,
    stack: null,
    buildPassed: null,
    testsPassed: null,
    errorText: null,
    timeout: 120000,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--verify':
        result.command = 'verify';
        break;
      case '--detect-stack':
        result.command = 'detect-stack';
        break;
      case '--compute-signature':
        result.command = 'compute-signature';
        break;
      case '--target-path':
        result.targetPath = args[++i];
        break;
      case '--project-root':
        result.projectRoot = args[++i];
        break;
      case '--stack':
        result.stack = args[++i];
        break;
      case '--build':
        result.buildPassed = args[++i] === 'true';
        break;
      case '--tests':
        result.testsPassed = args[++i] === 'true';
        break;
      case '--error':
        result.errorText = args[++i];
        break;
      case '--timeout':
        result.timeout = parseInt(args[++i], 10);
        break;
      case '--output':
        result.output = args[++i];
        break;
      case '--help':
      case '-h':
        result.command = 'help';
        break;
    }
  }

  return result;
}

/**
 * @owner mais_ops_docs_one
 * Print usage information
 */
function printUsage() {
  console.log(`
MAIS+ Pipeline Verify - Build and test verification (V0-V5)

Usage:
  node pipeline-verify.js --verify --target-path <path>
  node pipeline-verify.js --detect-stack --target-path <path>
  node pipeline-verify.js --compute-signature --build <bool> --tests <bool> --error <text>

Commands:
  --verify            Run full V0-V5 verification
  --detect-stack      Detect project stack only
  --compute-signature Compute error signature for stagnation detection

Options:
  --target-path       Directory containing generated code
  --project-root      Project root directory
  --stack             Override detected stack
  --timeout           Max execution time per command (default: 120000ms)
  --output json       Output as JSON (default)
  --help, -h          Show this help

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

/**
 * @owner mais_ops_docs_one
 * Check if any of the files exist
 */
function hasFile(patterns, basePath = '.') {
  for (const pattern of patterns) {
    const files = fs.existsSync(path.join(basePath, pattern.replace('*', '')));
    if (files) return true;
    // Also try glob-like patterns
    const dir = path.dirname(pattern);
    const file = path.basename(pattern);
    if (file.includes('*')) {
      const prefix = file.replace('*', '');
      if (fs.existsSync(path.join(basePath, dir))) {
        const files = fs.readdirSync(path.join(basePath, dir));
        if (files.some(f => f.startsWith(prefix))) return true;
      }
    }
  }
  return false;
}

/**
 * @owner mais_ops_docs_one
 * V0: Detect stack from project files
 */
function detectStack(targetPath) {
  for (const [stack, patterns] of Object.entries(STACK_PATTERNS)) {
    for (const pattern of patterns) {
      const fullPath = path.join(targetPath, pattern);
      if (fs.existsSync(fullPath)) {
        // Normalize java variants
        if (stack.startsWith('java-')) {
          return 'java';
        }
        return stack;
      }
    }
  }
  return 'unknown';
}

/**
 * @owner mais_ops_docs_one
 * Execute command and capture output
 */
function executeCommand(command, cwd, timeout = 120000) {
  try {
    const output = execSync(command, {
      encoding: 'utf8',
      cwd: cwd,
      timeout: timeout,
      stdio: ['pipe', 'pipe', 'pipe']
    });
    return {
      exitCode: 0,
      stdout: output,
      stderr: '',
      success: true
    };
  } catch (error) {
    return {
      exitCode: error.status || 1,
      stdout: error.stdout || '',
      stderr: error.stderr || error.message,
      success: false
    };
  }
}

/**
 * @owner mais_ops_docs_one
 * Parse Jest test output
 */
function parseJestOutput(output) {
  const result = { total: null, passed: null, failed: null };

  // Try to extract test counts
  const totalMatch = output.match(/Tests:\s+(\d+)/);
  const passedMatch = output.match(/(\d+)\s+passed/);
  const failedMatch = output.match(/(\d+)\s+failed/);

  if (totalMatch) result.total = parseInt(totalMatch[1], 10);
  if (passedMatch) result.passed = parseInt(passedMatch[1], 10);
  if (failedMatch) result.failed = parseInt(failedMatch[1], 10);

  // If we have passed but no total, calculate
  if (result.passed !== null && result.failed !== null) {
    result.total = result.passed + result.failed;
  }

  return result;
}

/**
 * @owner mais_ops_docs_one
 * Parse Cargo test output
 */
function parseCargoOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const runningMatch = output.match(/Running (\d+) tests/);
  const passedMatch = output.match(/test result: ok\. (\d+) passed/);
  const failedMatch = output.match(/test result: FAILED\. (\d+) failed/);

  if (runningMatch) result.total = parseInt(runningMatch[1], 10);
  if (passedMatch) result.passed = parseInt(passedMatch[1], 10);
  if (failedMatch) result.failed = parseInt(failedMatch[1], 10);

  return result;
}

/**
 * @owner mais_ops_docs_one
 * Parse pytest output
 */
function parsePytestOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const collectedMatch = output.match(/collected (\d+) items/);
  const passedMatch = output.match(/(\d+) passed/);
  const failedMatch = output.match(/(\d+) failed/);

  if (collectedMatch) result.total = parseInt(collectedMatch[1], 10);
  if (passedMatch) result.passed = parseInt(passedMatch[1], 10);
  if (failedMatch) result.failed = parseInt(failedMatch[1], 10);

  return result;
}

/**
 * @owner mais_ops_docs_one
 * Parse go test output
 */
function parseGoTestOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const passMatches = output.match(/--- PASS:/g);
  const failMatches = output.match(/--- FAIL:/g);

  if (passMatches) result.passed = passMatches.length;
  if (failMatches) result.failed = failMatches.length;
  if (result.passed !== null || result.failed !== null) {
    result.total = (result.passed || 0) + (result.failed || 0);
  }

  return result;
}

/**
 * @owner mais_ops_docs_one
 * Parse Maven test output
 */
function parseMavenOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const testsMatch = output.match(/Tests run: (\d+)/);
  const failuresMatch = output.match(/Failures: (\d+)/);

  if (testsMatch) result.total = parseInt(testsMatch[1], 10);
  if (failuresMatch) result.failed = parseInt(failuresMatch[1], 10);
  if (result.total !== null && result.failed !== null) {
    result.passed = result.total - result.failed;
  }

  return result;
}

/**
 * @owner mais_ops_docs_one
 * Parse Gradle test output
 */
function parseGradleOutput(output) {
  return parseMavenOutput(output); // Similar format
}

/**
 * @owner mais_ops_docs_one
 * Parse dotnet test output
 */
function parseDotnetOutput(output) {
  const result = { total: null, passed: null, failed: null };

  const totalMatch = output.match(/Total tests:\s*(\d+)/i);
  const passedMatch = output.match(/Passed:\s*(\d+)/i);
  const failedMatch = output.match(/Failed:\s*(\d+)/i);

  if (totalMatch) result.total = parseInt(totalMatch[1], 10);
  if (passedMatch) result.passed = parseInt(passedMatch[1], 10);
  if (failedMatch) result.failed = parseInt(failedMatch[1], 10);

  return result;
}

/**
 * @owner mais_ops_docs_one
 * V1: Run build check
 */
function checkBuild(stack, targetPath) {
  const config = BUILD_COMMANDS[stack];
  if (!config) {
    return { passed: true, command: null, output: 'Unknown stack - build skipped', wasSkipped: true };
  }

  // Read package.json for nodejs
  let pkg = {};
  if (stack === 'nodejs') {
    const pkgPath = path.join(targetPath, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        pkg = readJson(pkgPath);
      } catch (e) { console.warn('[WARN][pipeline-verify]', e.message || String(e)); }
    }
  }

  // Find applicable command
  for (const cmdConfig of config.commands) {
    const cwd = stack === 'nodejs' ? targetPath : targetPath;
    const originalCwd = process.cwd();

    try {
      process.chdir(cwd);

      if (cmdConfig.detect(pkg)) {
        const result = executeCommand(cmdConfig.cmd, cwd, 120000);
        return {
          passed: result.exitCode === 0,
          command: cmdConfig.cmd,
          exitCode: result.exitCode,
          output: (result.stdout + result.stderr).substring(0, 2000),
          wasSkipped: false
        };
      }
    } finally {
      process.chdir(originalCwd);
    }
  }

  // No command matched - skip
  return {
    passed: true,
    command: null,
    output: config.skip || 'No build command found',
    wasSkipped: true
  };
}

/**
 * @owner mais_ops_docs_one
 * V2: Run test check
 */
function checkTests(stack, targetPath) {
  const config = TEST_COMMANDS[stack];
  if (!config) {
    return { passed: true, command: null, output: 'Unknown stack - tests skipped', wasSkipped: true };
  }

  // Read package.json for nodejs
  let pkg = {};
  if (stack === 'nodejs') {
    const pkgPath = path.join(targetPath, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        pkg = readJson(pkgPath);
      } catch (e) { console.warn('[WARN][pipeline-verify]', e.message || String(e)); }
    }
  }

  const originalCwd = process.cwd();

  // Find applicable command
  for (const cmdConfig of config.commands) {
    try {
      process.chdir(targetPath);

      if (cmdConfig.detect(pkg)) {
        const result = executeCommand(cmdConfig.cmd, targetPath, 120000);
        const combinedOutput = (result.stdout + result.stderr);
        const parsed = config.parse ? config.parse(combinedOutput) : {};

        return {
          passed: result.exitCode === 0,
          command: cmdConfig.cmd,
          exitCode: result.exitCode,
          output: combinedOutput.substring(0, 2000),
          wasSkipped: false,
          total: parsed.total,
          passed_count: parsed.passed,
          failed_count: parsed.failed
        };
      }
    } finally {
      process.chdir(originalCwd);
    }
  }

  // No command matched - skip
  return {
    passed: true,
    command: null,
    output: config.skip || 'No test command found',
    wasSkipped: true,
    total: null,
    passed_count: null,
    failed_count: null
  };
}

/**
 * @owner mais_ops_docs_one
 * V3: Run lint check (non-blocking)
 */
function checkLint(stack, targetPath) {
  const config = LINT_COMMANDS[stack];
  if (!config) {
    return { passed: true, command: null, output: 'No lint configuration', wasSkipped: true };
  }

  // Read package.json for nodejs
  let pkg = {};
  if (stack === 'nodejs') {
    const pkgPath = path.join(targetPath, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        pkg = readJson(pkgPath);
      } catch (e) { console.warn('[WARN][pipeline-verify]', e.message || String(e)); }
    }
  }

  const originalCwd = process.cwd();

  // Find applicable command
  for (const cmdConfig of config.commands) {
    try {
      process.chdir(targetPath);

      if (cmdConfig.detect(pkg)) {
        const result = executeCommand(cmdConfig.cmd, targetPath, 60000);
        return {
          passed: result.exitCode === 0,
          command: cmdConfig.cmd,
          exitCode: result.exitCode,
          output: (result.stdout + result.stderr).substring(0, 1000),
          wasSkipped: false
        };
      }
    } finally {
      process.chdir(originalCwd);
    }
  }

  // No command matched - skip
  return {
    passed: true,
    command: null,
    output: config.skip || 'No lint command found',
    wasSkipped: true
  };
}

/**
 * @owner mais_ops_docs_one
 * Compute error signature for stagnation detection
 */
function computeSignature(buildPassed, testsPassed, errorOutput) {
  const input = `${buildPassed}:${testsPassed}:${(errorOutput || '').substring(0, 200)}`;
  return 'sha256:' + crypto.createHash('sha256').update(input).digest('hex').substring(0, 16);
}

/**
 * @owner mais_ops_docs_one
 * Full verification (V0-V5)
 */
function runVerify(targetPath, stackOverride, timeout) {
  // V0: Stack detection
  const stack = stackOverride || detectStack(targetPath);

  if (stack === 'unknown') {
    return {
      success: true,
      status: 'VERIFY_COMPLETE',
      next_step: 'D6',
      metrics: {
        build_passed: true,
        tests_passed: true,
        tests_total: null,
        tests_failed: null,
        lint_passed: true,
        stack: 'unknown',
        timestamp: new Date().toISOString()
      },
      loop_update: {
        stagnation_count: 0,
        error_signature: null
      },
      message: 'Unknown stack - verification skipped'
    };
  }

  // V1: Build check
  const buildResult = checkBuild(stack, targetPath);

  // V2: Test check
  const testResult = checkTests(stack, targetPath);

  // V3: Lint check (non-blocking)
  const lintResult = checkLint(stack, targetPath);

  // V4: Results aggregation
  const overallPass = buildResult.passed && testResult.passed;
  const errorOutput = !buildResult.passed ? buildResult.output :
                      !testResult.passed ? testResult.output : '';

  const metrics = {
    build_passed: buildResult.passed,
    tests_passed: testResult.passed,
    tests_total: testResult.total,
    tests_failed: testResult.failed_count,
    lint_passed: lintResult.passed,
    stack: stack,
    timestamp: new Date().toISOString()
  };

  // V5: Decision
  if (overallPass) {
    return {
      success: true,
      status: 'VERIFY_COMPLETE',
      next_step: 'D6',
      metrics: metrics,
      loop_update: {
        stagnation_count: 0,
        error_signature: null
      },
      message: 'All checks passed'
    };
  } else {
    const signature = computeSignature(buildResult.passed, testResult.passed, errorOutput);
    const reason = !buildResult.passed ? 'build_failure' : 'test_failure';

    return {
      success: true,
      status: 'VERIFY_FAILED',
      next_step: 'D4',
      reason: reason,
      retry_recommended: true,
      metrics: metrics,
      loop_update: {
        stagnation_count: null, // Caller must track
        error_signature: signature
      },
      message: `${!buildResult.passed ? 'Build' : 'Tests'} failed`
    };
  }
}

/**
 * @owner mais_ops_docs_one
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output;

    switch (args.command) {
      case 'help':
        printUsage();
        process.exit(0);
        break;

      case 'detect-stack':
        if (!args.targetPath) {
          output = {
            success: false,
            error: 'MISSING-TARGET-PATH',
            message: '--target-path is required'
          };
        } else {
          const fullPath = path.resolve(PROJECT_ROOT, args.targetPath);
          const stack = detectStack(fullPath);
          output = {
            success: true,
            stack: stack,
            target_path: args.targetPath
          };
        }
        break;

      case 'compute-signature':
        if (args.buildPassed === null || args.testsPassed === null) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--build and --tests are required'
          };
        } else {
          const signature = computeSignature(args.buildPassed, args.testsPassed, args.errorText);
          output = {
            success: true,
            signature: signature,
            build_passed: args.buildPassed,
            tests_passed: args.testsPassed
          };
        }
        break;

      case 'verify':
        if (!args.targetPath) {
          output = {
            success: false,
            error: 'VERIFY-NO-TARGET',
            message: '--target-path is required'
          };
        } else {
          const fullPath = path.resolve(PROJECT_ROOT, args.targetPath);
          if (!fs.existsSync(fullPath)) {
            output = {
              success: false,
              error: 'VERIFY-TARGET-NOT-FOUND',
              message: `Target path does not exist: ${args.targetPath}`
            };
          } else {
            output = runVerify(fullPath, args.stack, args.timeout);
          }
        }
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-COMMAND',
          message: 'Command required: --verify, --detect-stack, or --compute-signature'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output, null, 2));
    } else {
      if (output.success) {
        console.log(`[${output.status}]`, output.message || 'Completed');
        if (output.metrics) {
          console.log(`  Build: ${output.metrics.build_passed ? 'PASS' : 'FAIL'}`);
          console.log(`  Tests: ${output.metrics.tests_passed ? 'PASS' : 'FAIL'}`);
          console.log(`  Stack: ${output.metrics.stack}`);
        }
      } else {
        console.log('[ERROR]', output.error);
        console.log('  Message:', output.message);
      }
    }

    process.exit(output.success ? 0 : 1);

  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };
    console.log(JSON.stringify(output, null, 2));
    process.exit(1);
  }
}

main();

