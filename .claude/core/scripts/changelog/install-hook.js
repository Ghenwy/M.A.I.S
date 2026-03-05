#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Install Commit Quality Gate Hook - MAIS+ Framework v3.0
 *
 * Usage:
 *   node install-hook.js         Install the hook
 *   node install-hook.js -u      Uninstall the hook
 */

const fs = require('fs');
const path = require('path');

function getHookDir() {
  let current = process.cwd();
  while (current !== path.dirname(current)) {
    const gitDir = path.join(current, '.git');
    if (fs.existsSync(gitDir) && fs.statSync(gitDir).isDirectory()) {
      return path.join(gitDir, 'hooks');
    }
    current = path.dirname(current);
  }
  throw new Error('Not in a git repository');
}

function getScriptPath() {
  return path.join(__dirname, 'commit-quality-gate.js');
}

function installHook() {
  try {
    const hookDir = getHookDir();
    const scriptPath = getScriptPath();
    const hookPath = path.join(hookDir, 'commit-msg');

    // Check script exists
    if (!fs.existsSync(scriptPath)) {
      console.error(`[X] Quality gate script not found: ${scriptPath}`);
      return 1;
    }

    // Create hooks dir if needed
    fs.mkdirSync(hookDir, { recursive: true });

    // Create hook script that calls our validator
    const hookContent = `#!/bin/sh
node "${scriptPath}" "$1"
exit $?
`;

    fs.writeFileSync(hookPath, hookContent, 'utf-8');

    // Make executable (Unix)
    if (process.platform !== 'win32') {
      fs.chmodSync(hookPath, 0o755);
    }

    console.log('[OK] Commit quality gate installed successfully!');
    console.log(`   Hook: ${hookPath}`);
    console.log('');
    console.log('Validations:');
    console.log('   - Conventional commit format (type: subject or type(scope): subject)');
    console.log('   - Subject length: 10-72 characters');
    console.log('   - Body line length: max 72 characters');
    console.log('   - No forbidden patterns (wip, tmp, xxxxx, etc.)');
    console.log('');
    console.log('[TIP] Try: git commit -m "feat: add new feature"');

    return 0;
  } catch (error) {
    console.error(`[X] Error: ${error.message}`);
    return 1;
  }
}

function uninstallHook() {
  try {
    const hookDir = getHookDir();
    const hookPath = path.join(hookDir, 'commit-msg');

    if (fs.existsSync(hookPath)) {
      fs.unlinkSync(hookPath);
      console.log('[OK] Commit quality gate uninstalled successfully!');
    } else {
      console.log('[WARN] Hook not installed (nothing to remove)');
    }

    return 0;
  } catch (error) {
    console.error(`[X] Error: ${error.message}`);
    return 1;
  }
}

function main() {
  const args = process.argv.slice(2);

  if (args.includes('--uninstall') || args.includes('-u')) {
    return uninstallHook();
  }

  if (args.includes('--help') || args.includes('-h')) {
    console.log('Commit Quality Gate Installer - MAIS+ Framework');
    console.log('');
    console.log('Usage:');
    console.log('  node install-hook.js         Install the hook');
    console.log('  node install-hook.js -u      Uninstall the hook');
    console.log('  node install-hook.js -h      Show this help');
    console.log('');
    console.log('After installation, the hook will validate every commit message.');
    return 0;
  }

  return installHook();
}

process.exit(main());
