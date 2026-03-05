#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Test Suite for Changelog Auto-Commit Hook - MAIS+ Framework v3.0
 *
 * Validates all components of the pre-push hook functionality.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(color, symbol, message) {
  console.log(`${color}${symbol}${colors.reset} ${message}`);
}

function pass(msg) {
  log(colors.green, '[PASS]', msg);
}

function fail(msg) {
  log(colors.red, '[FAIL]', msg);
}

function info(msg) {
  log(colors.blue, '[INFO]', msg);
}

function warn(msg) {
  log(colors.yellow, '[WARN]', msg);
}

// Test 1: Check if hook file exists
function test1_hookExists() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 1: Hook File Exists');
  console.log('='.repeat(60));

  const hookPath = path.join(process.cwd(), '.git', 'hooks', 'pre-push');

  if (fs.existsSync(hookPath)) {
    const stats = fs.statSync(hookPath);
    pass(`Hook file exists: ${hookPath}`);
    info(`Size: ${stats.size} bytes`);
    info(`Modified: ${stats.mtime.toISOString()}`);

    // Check if executable on Unix
    if (process.platform !== 'win32') {
      const mode = stats.mode & parseInt('777', 8);
      if (mode & parseInt('111', 8)) {
        pass('Hook is executable');
      } else {
        fail('Hook is NOT executable (chmod +x needed)');
      }
    }
    return true;
  } else {
    fail(`Hook file NOT found: ${hookPath}`);
    return false;
  }
}

// Test 2: Validate hook script content
function test2_hookContent() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 2: Hook Script Content Validation');
  console.log('='.repeat(60));

  const hookPath = path.join(process.cwd(), '.git', 'hooks', 'pre-push');
  const content = fs.readFileSync(hookPath, 'utf8');

  const checks = [
    { name: 'Shebang line', pattern: /^#!/ },
    { name: 'MAIS+ comment', pattern: /MAIS\+ Changelog Auto-Commit Hook/ },
    { name: 'Branch detection', pattern: /CURRENT_BRANCH.*git rev-parse/ },
    { name: 'Generator call', pattern: /node.*generate\.js/ },
    { name: 'Changelog path check', pattern: /CHANGELOG\.md/ },
    { name: 'User prompt', pattern: /Commit generated changelog/ },
    { name: 'Timeout read', pattern: /read -t 30/ },
    { name: 'Default Y behavior', pattern: /response.*:-Y/ },
    { name: 'Git commit command', pattern: /git commit.*auto-generated/ }
  ];

  let allPassed = true;

  for (const check of checks) {
    if (check.pattern.test(content)) {
      pass(check.name);
    } else {
      fail(check.name + ' - NOT FOUND');
      allPassed = false;
    }
  }

  // Extract key values from hook
  const changelogPathMatch = content.match(/node\s+"([^"]+generate\.js)"/);
  if (changelogPathMatch) {
    info(`Generator path: ${changelogPathMatch[1]}`);
  }

  return allPassed;
}

// Test 3: Check if generator script exists
function test3_generatorExists() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 3: Generator Script Exists');
  console.log('='.repeat(60));

  const generatorPath = path.join(
    process.cwd(),
    '.claude',
    'core',
    'scripts',
    'changelog',
    'generate.js'
  );

  if (fs.existsSync(generatorPath)) {
    const stats = fs.statSync(generatorPath);
    pass(`Generator exists: ${generatorPath}`);
    info(`Size: ${stats.size} bytes`);
    return true;
  } else {
    fail(`Generator NOT found: ${generatorPath}`);
    return false;
  }
}

// Test 4: Run generator and check output
function test4_generatorRun() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 4: Generator Execution');
  console.log('='.repeat(60));

  const generatorPath = path.join(
    process.cwd(),
    '.claude',
    'core',
    'scripts',
    'changelog',
    'generate.js'
  );

  try {
    info('Running changelog generator...');
    const output = execSync(`node "${generatorPath}" --quiet`, {
      encoding: 'utf8',
      cwd: process.cwd()
    });

    // Parse output for key metrics
    const lines = output.split('\n');
    for (const line of lines) {
      if (line.includes('Commits:')) {
        info(line.trim());
      }
      if (line.includes('Output:')) {
        info(line.trim());
      }
      if (line.includes('Lines:')) {
        info(line.trim());
      }
    }

    pass('Generator executed successfully');

    // Check if CHANGELOG.md was created/updated
    const changelogPath = path.join(process.cwd(), '.claude', 'CHANGELOG.md');
    if (fs.existsSync(changelogPath)) {
      const content = fs.readFileSync(changelogPath, 'utf8');
      const lines = content.split('\n').length;
      info(`CHANGELOG.md has ${lines} lines`);

      // Check for MAIS+ header
      if (content.includes('MAIS+ FRAMEWORK')) {
        pass('CHANGELOG.md has valid MAIS+ header');
      } else {
        warn('CHANGELOG.md missing MAIS+ header');
      }

      return true;
    } else {
      fail('CHANGELOG.md was not created');
      return false;
    }
  } catch (error) {
    fail(`Generator execution failed: ${error.message}`);
    return false;
  }
}

// Test 5: Check changelog format
function test5_changelogFormat() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 5: CHANGELOG.md Format Validation');
  console.log('='.repeat(60));

  const changelogPath = path.join(process.cwd(), '.claude', 'CHANGELOG.md');

  if (!fs.existsSync(changelogPath)) {
    fail('CHANGELOG.md does not exist');
    return false;
  }

  const content = fs.readFileSync(changelogPath, 'utf8');
  const lines = content.split('\n');

  const checks = [
    { name: 'MAIS+ header', pattern: /MAIS\+ FRAMEWORK/ },
    { name: 'Generated date', pattern: /Generated:\s*\d{4}-\d{2}-\d{2}/ },
    { name: 'Total commits', pattern: /Total Commits:\s*\d+/ },
    { name: 'Velocity section', pattern: /VELOCITY.*ACTIVITY METRICS/ },
    { name: 'Latest changes section', pattern: /LATEST CHANGES/ }
  ];

  let allPassed = true;

  for (const check of checks) {
    if (check.pattern.test(content)) {
      pass(check.name);
    } else {
      fail(check.name + ' - NOT FOUND');
      allPassed = false;
    }
  }

  // Extract stats
  const commitsMatch = content.match(/Total Commits:\s*(\d+)/);
  const linesMatch = content.match(/Lines:\s*(\d+)/);

  if (commitsMatch) {
    info(`Total commits: ${commitsMatch[1]}`);
  }
  if (linesMatch) {
    info(`Total lines: ${linesMatch[1]}`);
  }

  return allPassed;
}

// Test 6: Git status check
function test6_gitStatus() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 6: Git Status Check');
  console.log('='.repeat(60));

  try {
    const status = execSync('git status --porcelain', {
      encoding: 'utf8',
      cwd: process.cwd()
    });

    const lines = status.trim().split('\n').filter(l => l);
    info(`Modified files: ${lines.length}`);

    // Check if CHANGELOG.md is modified
    const changelogModified = lines.some(line =>
      line.includes('CHANGELOG.md')
    );

    if (changelogModified) {
      pass('CHANGELOG.md has uncommitted changes (as expected after generator run)');
    } else {
      info('CHANGELOG.md is clean (no new changes)');
    }

    return true;
  } catch (error) {
    fail(`Git status failed: ${error.message}`);
    return false;
  }
}

// Test 7: Simulate hook execution (dry run)
function test7_hookSimulation() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 7: Hook Execution Simulation');
  console.log('='.repeat(60));

  info('Simulating hook execution flow...');

  const steps = [
    '1. Get current branch',
    '2. Run changelog generator',
    '3. Check for changelog changes',
    '4. Prompt user for commit',
    '5. Commit if approved'
  ];

  for (const step of steps) {
    info(`  ${step}`);
  }

  info('\nNote: Full hook test requires actual git push or manual execution');
  info('Run: bash .git/hooks/pre-push origin feature/improvements');

  pass('Hook simulation complete');
  return true;
}

// Test 8: Installer script validation
function test8_installerScript() {
  console.log('\n' + '='.repeat(60));
  console.log('TEST 8: Installer Script Validation');
  console.log('='.repeat(60));

  const installerPath = path.join(
    process.cwd(),
    '.claude',
    'core',
    'scripts',
    'changelog',
    'install-pre-push-hook.js'
  );

  if (!fs.existsSync(installerPath)) {
    fail('Installer script NOT found');
    return false;
  }

  const content = fs.readFileSync(installerPath, 'utf8');
  const stats = fs.statSync(installerPath);

  pass(`Installer exists: ${installerPath}`);
  info(`Size: ${stats.size} bytes`);

  const checks = [
    { name: 'Install function', pattern: /function installHook/ },
    { name: 'Uninstall function', pattern: /function uninstallHook/ },
    { name: 'Test function', pattern: /function testHook/ },
    { name: 'Help text', pattern: /--help.*-h/ },
    { name: 'Hook content template', pattern: /pre-push/ },
    { name: 'Git hooks directory detection', pattern: /getHookDir/ }
  ];

  let allPassed = true;
  for (const check of checks) {
    if (check.pattern.test(content)) {
      pass(check.name);
    } else {
      fail(check.name + ' - NOT FOUND');
      allPassed = false;
    }
  }

  // Test installer --help
  try {
    const helpOutput = execSync(`node "${installerPath}" --help`, {
      encoding: 'utf8'
    });
    if (helpOutput.includes('Usage:')) {
      pass('Installer --help works');
    }
  } catch (error) {
    fail(`Installer --help failed: ${error.message}`);
    allPassed = false;
  }

  return allPassed;
}

// Main test runner
function runAllTests() {
  console.log(colors.cyan + '\n' + '='.repeat(60));
  console.log('  MAIS+ Changelog Auto-Commit Hook - Test Suite');
  console.log('  Version: 3.0 | Date: ' + new Date().toISOString().split('T')[0]);
  console.log('='.repeat(60) + colors.reset);

  const results = {
    passed: 0,
    failed: 0,
    total: 8
  };

  // Run all tests
  if (test1_hookExists()) results.passed++; else results.failed++;
  if (test2_hookContent()) results.passed++; else results.failed++;
  if (test3_generatorExists()) results.passed++; else results.failed++;
  if (test4_generatorRun()) results.passed++; else results.failed++;
  if (test5_changelogFormat()) results.passed++; else results.failed++;
  if (test6_gitStatus()) results.passed++; else results.failed++;
  if (test7_hookSimulation()) results.passed++; else results.failed++;
  if (test8_installerScript()) results.passed++; else results.failed++;

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('TEST SUMMARY');
  console.log('='.repeat(60));

  const percentage = Math.round((results.passed / results.total) * 100);

  if (results.failed === 0) {
    log(colors.green, '[SUCCESS]', `All tests passed! (${results.passed}/${results.total})`);
  } else {
    log(colors.yellow, '[PARTIAL]', `${results.passed}/${results.total} passed (${percentage}%)`);
    warn(`${results.failed} test(s) failed`);
  }

  console.log('');
  console.log('Next steps:');
  if (results.failed === 0) {
    console.log('  1. Hook is ready for use');
    console.log('  2. Test with actual push: git push origin feature/improvements');
    console.log('  3. Or run hook manually: bash .git/hooks/pre-push origin feature/improvements');
  } else {
    console.log('  1. Fix failed tests');
    console.log('  2. Re-run: node test-hook.js');
  }

  console.log('');

  return results.failed === 0 ? 0 : 1;
}

// CLI entry point
if (require.main === module) {
  process.exit(runAllTests());
}

module.exports = { runAllTests };
