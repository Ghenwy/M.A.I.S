#!/usr/bin/env node
/**
 * MAIS+ Framework - Integration Tests
 *
 * Tests de integracion para flujos completos del framework.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m'
};

let passed = 0, failed = 0, warnings = 0, skipped = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }
function skip(msg) { skipped++; console.log(`${colors.blue}[SKIP]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');

console.log(colors.cyan + '\n========================================');
console.log('  INTEGRATION - Test Suite');
console.log('========================================' + colors.reset);

// Test 1: Framework initialization flow
console.log('\n[TEST 1] Framework initialization flow');
try {
  // Check mais-start script
  const maisStartPath = path.join(PROJECT_ROOT, '.claude/core/scripts/setup/mais-start.js');
  if (fs.existsSync(maisStartPath)) {
    pass('mais-start.js exists');

    // Verify required directories are created by mais-start
    const requiredDirs = [
      '.claude/Memory',
      '.claude/Framework',
      '.claude/Framework/temp',
      '.claude/Framework/cache'
    ];

    let allDirsExist = true;
    for (const dir of requiredDirs) {
      if (!fs.existsSync(path.join(PROJECT_ROOT, dir))) {
        allDirsExist = false;
        warn(`Directory missing: ${dir}`);
      }
    }

    if (allDirsExist) {
      pass('All required directories exist');
    }
  } else {
    fail('mais-start.js not found');
  }
} catch (e) {
  fail(`Init flow check error: ${e.message}`);
}

// Test 2: Memory system flow
console.log('\n[TEST 2] Memory system flow');
try {
  const memoryDir = path.join(PROJECT_ROOT, '.claude/Memory');
  const memoryFiles = ['agentMemory.json', 'frameworkMemory.json', 'maisMemory.json'];

  let validMemory = true;
  for (const file of memoryFiles) {
    const filePath = path.join(memoryDir, file);
    if (fs.existsSync(filePath)) {
      try {
        const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        pass(`${file} exists and is valid JSON`);
      } catch (e) {
        fail(`${file} has invalid JSON`);
        validMemory = false;
      }
    } else {
      fail(`${file} missing`);
      validMemory = false;
    }
  }

  if (validMemory) {
    pass('Memory system is complete and valid');
  }
} catch (e) {
  fail(`Memory flow check error: ${e.message}`);
}

// Test 3: Cascade context flow
console.log('\n[TEST 3] Cascade context flow');
try {
  const contextDir = path.join(PROJECT_ROOT, '.claude/core/context');
  const indexPath = path.join(contextDir, 'index.js');

  if (fs.existsSync(indexPath)) {
    pass('Cascade index.js exists');

    // Try to load cascade module
    delete require.cache[require.resolve(indexPath)];
    const cascade = require(indexPath);

    if (cascade.CASCADE_CONFIG && cascade.detectScenario && cascade.generateCascadePrompt) {
      pass('Cascade module exports all required functions');
    } else {
      fail('Cascade module missing required exports');
    }

    // Test scenario detection
    const scenario = cascade.detectScenario('session_start', '');
    if (scenario === 'session_start') {
      pass('Cascade scenario detection works');
    } else {
      warn(`Cascade detection returned: ${scenario}`);
    }
  } else {
    fail('Cascade index.js not found');
  }
} catch (e) {
  fail(`Cascade flow check error: ${e.message}`);
}

// Test 4: Settings and hooks configuration
console.log('\n[TEST 4] Settings and hooks configuration');
try {
  const settingsPath = path.join(PROJECT_ROOT, '.claude/settings.local.json');

  if (fs.existsSync(settingsPath)) {
    pass('settings.local.json exists');

    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));

    if (settings.hooks) {
      pass('Settings has hooks configuration');

      // Check for SessionStart hook
      if (settings.hooks.SessionStart) {
        pass('SessionStart hook configured');

        // Verify hook script exists
        const hookConfig = settings.hooks.SessionStart;
        if (Array.isArray(hookConfig) && hookConfig.length > 0) {
          const hookScript = hookConfig[0];
          if (typeof hookScript === 'string' && hookScript.includes('.js')) {
            pass('SessionStart hook references a script');
          }
        }
      } else {
        warn('SessionStart hook not configured');
      }

      // Check for SubagentStart hook
      if (settings.hooks.SubagentStart) {
        pass('SubagentStart hook configured');
      } else {
        warn('SubagentStart hook not configured');
      }
    } else {
      warn('Settings missing hooks configuration');
    }
  } else {
    warn('settings.local.json not found (may be in .gitignore)');
  }
} catch (e) {
  warn(`Settings check: ${e.message}`);
}

// Test 5: Changelog system integration
console.log('\n[TEST 5] Changelog system integration');
try {
  const changelogDir = path.join(PROJECT_ROOT, '.claude/core/scripts/changelog');
  const generatePath = path.join(changelogDir, 'generate.js');

  if (fs.existsSync(generatePath)) {
    pass('changelog/generate.js exists');

    // Check CHANGELOG.md
    const changelogMdPath = path.join(PROJECT_ROOT, '.claude/CHANGELOG.md');
    if (fs.existsSync(changelogMdPath)) {
      const content = fs.readFileSync(changelogMdPath, 'utf8');
      if (content.length > 100 && content.includes('MAIS')) {
        pass('CHANGELOG.md exists with content');
      } else {
        warn('CHANGELOG.md may be empty or minimal');
      }
    } else {
      warn('CHANGELOG.md not found (run generate first)');
    }

    // Check git hooks
    const gitHooksDir = path.join(PROJECT_ROOT, '.git/hooks');
    if (fs.existsSync(gitHooksDir)) {
      const prePushPath = path.join(gitHooksDir, 'pre-push');
      if (fs.existsSync(prePushPath)) {
        pass('Git pre-push hook installed');
      } else {
        skip('Git pre-push hook not installed (optional)');
      }
    }
  } else {
    fail('changelog/generate.js not found');
  }
} catch (e) {
  warn(`Changelog integration check: ${e.message}`);
}

// Test 6: CLAUDE.md chain validation
console.log('\n[TEST 6] CLAUDE.md chain validation');
try {
  const mainClaudeMd = path.join(PROJECT_ROOT, '.claude/CLAUDE.md');

  if (fs.existsSync(mainClaudeMd)) {
    pass('Main CLAUDE.md exists');

    const content = fs.readFileSync(mainClaudeMd, 'utf8');

    // Check for Claude Cascade table
    if (content.includes('Claude Cascade') || content.includes('cascade')) {
      pass('CLAUDE.md references Claude Cascade');
    }

    // Check for component references
    const components = ['agents', 'skills', 'commands', 'Memory'];
    let foundComponents = 0;
    for (const comp of components) {
      if (content.toLowerCase().includes(comp.toLowerCase())) {
        foundComponents++;
      }
    }

    if (foundComponents >= 3) {
      pass(`CLAUDE.md references ${foundComponents}/${components.length} components`);
    } else {
      warn(`CLAUDE.md may lack component references (${foundComponents}/${components.length})`);
    }

    // Verify component CLAUDE.md files exist
    const componentClaudes = [
      '.claude/agents/CLAUDE.md',
      '.claude/skills/CLAUDE.md',
      '.claude/commands/CLAUDE.md',
      '.claude/Memory/CLAUDE.md'
    ];

    for (const compPath of componentClaudes) {
      if (fs.existsSync(path.join(PROJECT_ROOT, compPath))) {
        pass(`${compPath} exists`);
      } else {
        warn(`${compPath} missing`);
      }
    }
  } else {
    fail('Main CLAUDE.md not found');
  }
} catch (e) {
  fail(`CLAUDE.md chain check error: ${e.message}`);
}

// Test 7: MCP configuration
console.log('\n[TEST 7] MCP configuration');
try {
  const mcpSetupPath = path.join(PROJECT_ROOT, '.claude/core/scripts/setup/mcp-setup.js');

  if (fs.existsSync(mcpSetupPath)) {
    pass('mcp-setup.js exists');

    const content = fs.readFileSync(mcpSetupPath, 'utf8');
    if (content.includes('desktopCommander') && content.includes('playwright')) {
      pass('MCP setup handles required servers');
    } else {
      warn('MCP setup may not handle all required servers');
    }
  } else {
    warn('mcp-setup.js not found');
  }
} catch (e) {
  warn(`MCP configuration check: ${e.message}`);
}

// Summary
console.log('\n========================================');
console.log('  INTEGRATION TEST SUMMARY');
console.log('========================================');
console.log(`  Passed:   ${passed}`);
console.log(`  Failed:   ${failed}`);
console.log(`  Warnings: ${warnings}`);
console.log(`  Skipped:  ${skipped}`);

if (failed === 0) {
  console.log(colors.green + '\n[SUCCESS] All integration tests passed!' + colors.reset);
  process.exit(0);
} else {
  console.log(colors.red + '\n[FAILURE] Some tests failed' + colors.reset);
  process.exit(1);
}
