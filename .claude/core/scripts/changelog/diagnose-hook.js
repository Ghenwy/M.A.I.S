#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Hook Diagnostics - Troubleshoot why pre-push hook isn't running
 *
 * CROSS-PLATFORM: Works on Windows, Linux, macOS, WSL
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Cross-platform: use 'where' on Windows, 'which' on Unix
const isWindows = process.platform === 'win32';
const whichCmd = isWindows ? 'where' : 'which';

console.log('\n=== HOOK DIAGNOSTICS ===\n');
console.log(`Platform: ${process.platform} (${isWindows ? 'Windows' : 'Unix'})\n`);

// 1. Check hook file
const hookPath = path.join(process.cwd(), '.git', 'hooks', 'pre-push');
console.log('1. Hook File Check:');
console.log(`   Path: ${hookPath}`);
console.log(`   Exists: ${fs.existsSync(hookPath)}`);

if (fs.existsSync(hookPath)) {
  const stats = fs.statSync(hookPath);
  console.log(`   Size: ${stats.size} bytes`);
  console.log(`   Permissions: ${stats.mode.toString(8)}`);

  const content = fs.readFileSync(hookPath, 'utf8');
  console.log(`   Line count: ${content.split('\n').length}`);
  console.log(`   Shebang: ${content.split('\n')[0]}`);
}

// 2. Check Git config
console.log('\n2. Git Configuration:');
try {
  const hooksPath = execSync('git config --get core.hooksPath', {
    encoding: 'utf8'
  }).trim();
  console.log(`   hooksPath: ${hooksPath || '(default)'}`);
} catch (e) {
  console.log('   hooksPath: (default)');
}

// 3. Check if Git is configured to run hooks
console.log('\n3. Git Executable:');
try {
  const gitPath = execSync(`${whichCmd} git`, { encoding: 'utf8' }).trim().split('\n')[0];
  console.log(`   Git location: ${gitPath}`);
} catch (e) {
  console.log('   Could not find git');
}

// 4. Check shell
console.log('\n4. Shell Check:');
try {
  const bashPath = execSync(`${whichCmd} bash`, { encoding: 'utf8' }).trim();
  console.log(`   Bash location: ${bashPath}`);
} catch (e) {
  console.log('   Bash NOT found in PATH');
  console.log('   This is likely why the hook is not running!');
}

// 5. Test hook execution (with timeout)
console.log('\n5. Hook Execution Test:');
console.log('   Executing hook with 5s timeout...');

try {
  // Create a test that doesn't require user input
  const testScript = `
    export PATH="/usr/bin:/bin:$PATH"
    cd "${process.cwd().replace(/\\/g, '/')}"
    echo "origin feature/improvements" | timeout 5s bash .git/hooks/pre-push origin feature/improvements 2>&1 || echo "Exit: $?"
  `;

  const result = execSync(testScript, {
    encoding: 'utf8',
    stdio: 'pipe',
    shell: 'bash'
  });

  console.log('   Output:', result);
} catch (error) {
  console.log(`   Error: ${error.message}`);
}

// 6. Recommendation
console.log('\n=== RECOMMENDATION ===\n');

let bashExists = '';
try {
  bashExists = execSync(`${whichCmd} bash`, { encoding: 'utf8' }).trim();
} catch (e) {
  bashExists = '';
}

if (!bashExists || bashExists.includes('not found')) {
  console.log('PROBLEM: Bash is not installed or not in PATH');
  console.log('');
  console.log('SOLUTION: Git hooks require bash. Options:');
  console.log('  1. Install Git for Windows with Bash support');
  console.log('  2. Use Git Bash instead of CMD/PowerShell');
  console.log('  3. Create a .bat wrapper for the hook');
} else {
  console.log('Bash is available. The hook should work.');
  console.log('');
  console.log('If hook still not running, try:');
  console.log('  1. Push from Git Bash (not CMD/PowerShell)');
  console.log('  2. Check git config: git config core.hooksPath');
  console.log('  3. Verify hook permissions: chmod +x .git/hooks/pre-push');
}

console.log('');
