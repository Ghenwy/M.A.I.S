#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Install Changelog Auto-Commit Hook - MAIS+ Framework v3.1
 *
 * Automatically generates and commits changelog before push.
 * CROSS-PLATFORM: Generates appropriate hook for Windows (.bat) and Unix (bash)
 *
 * Usage:
 *   node install-pre-push-hook.js         Install the hook
 *   node install-pre-push-hook.js -u      Uninstall the hook
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Cross-platform detection
const isWindows = process.platform === 'win32';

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

function getGenerateScriptPath() {
  return path.join(__dirname, 'generate.js');
}

function getChangelogPath() {
  return path.join(process.cwd(), '.claude', 'CHANGELOG.md');
}

function installHook() {
  try {
    const hookDir = getHookDir();
    const generateScriptPath = getGenerateScriptPath();
    const changelogPath = getChangelogPath();
    const hookPath = path.join(hookDir, 'pre-push');

    // Check generate script exists
    if (!fs.existsSync(generateScriptPath)) {
      console.error(`[X] Changelog generate script not found: ${generateScriptPath}`);
      return 1;
    }

    // Create hooks dir if needed
    fs.mkdirSync(hookDir, { recursive: true });

    // CROSS-PLATFORM: Generate appropriate hook
    if (isWindows) {
      // Windows: Create batch wrapper that calls node script
      const batHookContent = `@echo off
REM MAIS+ Changelog Auto-Commit Hook v3.1 (Windows)
REM This is a cross-platform wrapper - actual logic in node

node "${generateScriptPath}" --quiet --windows-hook
if %ERRORLEVEL% NEQ 0 exit /b 0

git diff --quiet "${changelogPath}"
if %ERRORLEVEL% EQU 0 (
    echo [MAIS+] No changelog changes detected
    exit /b 0
)

echo.
echo === CHANGELOG CHANGES ===
git diff --stat "${changelogPath}"
echo.

REM For Windows, auto-commit without prompt (Git Bash handles prompts)
git add "${changelogPath}"
git commit -m "chore: update changelog [auto-generated]" -m "Co-Authored-By: MAIS+ Framework ^<noreply@mais.ai^>" 2>nul
echo [MAIS+] Changelog committed (auto)
exit /b 0
`;
      fs.writeFileSync(hookPath, batHookContent);

    } else {
      // Unix/Linux/macOS: Create bash hook
      const hookContent = `#!/bin/bash
# MAIS+ Changelog Auto-Commit Hook v3.1 (Unix)

# Get the current branch
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
PUSH_BRANCH=$(printf "%s" "$1" | cut -d' ' -f1)

# Only run on pushes to current branch or master/main
if [[ "$PUSH_BRANCH" != "$CURRENT_BRANCH" && "$PUSH_BRANCH" != "master" && "$PUSH_BRANCH" != "main" ]]; then
  exit 0
fi

echo "[MAIS+] Checking changelog..."
node "${generateScriptPath}" --quiet

# Check if changelog was modified
if git diff --quiet "${changelogPath}"; then
  echo "[MAIS+] No changelog changes detected"
  exit 0
fi

# Show changes
echo ""
echo "=== CHANGELOG CHANGES ==="
git diff --stat "${changelogPath}"
echo ""
echo "Commit generated changelog? [Y/n]"

# Read user input (with timeout)
read -t 30 -r response
response=\${response:-Y}  # Default to Y

if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
  git add "${changelogPath}"
  git commit -m "chore: update changelog [auto-generated]

Co-Authored-By: MAIS+ Framework <noreply@mais.ai>"
  echo "[MAIS+] Changelog committed successfully"
else
  echo "[MAIS+] Skipping changelog commit"
  echo "[WARN] Push will continue without changelog update"
fi

exit 0
`;
      fs.writeFileSync(hookPath, hookContent, { mode: 0o755 });
      fs.chmodSync(hookPath, 0o755);

    }











    return 0;
  } catch (error) {
    console.error(`[X] Error: ${error.message}`);
    return 1;
  }
}

function uninstallHook() {
  try {
    const hookDir = getHookDir();
    const hookPath = path.join(hookDir, 'pre-push');

    // Backup before removing
    if (fs.existsSync(hookPath)) {
      const backupPath = `${hookPath}.backup.${Date.now()}`;
      fs.copyFileSync(hookPath, backupPath);
      fs.unlinkSync(hookPath);


    } else {

    }

    return 0;
  } catch (error) {
    console.error(`[X] Error: ${error.message}`);
    return 1;
  }
}

function testHook() {
  try {
    const changelogPath = getChangelogPath();
    const generateScriptPath = getGenerateScriptPath();


    execSync(`node "${generateScriptPath}"`, { stdio: 'inherit' });



    const hasChanges = execSync('git diff --quiet CHANGELOG.md 2>/dev/null; echo $?')
      .toString()
      .trim() !== '0';

    if (hasChanges) {

      execSync('git diff --stat CHANGELOG.md', { stdio: 'inherit' });
    } else {

    }

    return 0;
  } catch (error) {
    console.error(`[X] Test failed: ${error.message}`);
    return 1;
  }
}

function main() {
  const args = process.argv.slice(2);

  if (args.includes('--uninstall') || args.includes('-u')) {
    return uninstallHook();
  }

  if (args.includes('--test') || args.includes('-t')) {
    return testHook();
  }

  if (args.includes('--help') || args.includes('-h')) {












    return 0;
  }

  return installHook();
}

process.exit(main());
