#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * Temp File Location Enforcer - MAIS+ Framework
 * Enforces .claude/Framework/temp/agents/ location for temp files
 *
 * MR3 from 10x Analysis session-1
 *
 * Usage:
 *   node temp-enforcer.js --check           # Check for root temp files
 *   node temp-enforcer.js --clean           # Clean root temp files
 *   node temp-enforcer.js --path            # Get canonical temp path
 *   node temp-enforcer.js --quota           # Check temp usage quota
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = process.cwd();
const FRAMEWORK_TEMP = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp');
const AGENTS_TEMP = path.join(FRAMEWORK_TEMP, 'agents');

const LIMITS = {
  maxFileSize: 100 * 1024 * 1024, // 100MB per file
  maxDirSize: 500 * 1024 * 1024,  // 500MB total
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  forbiddenPatterns: [
    /^tmpclaude-/i,
    /^tmp_/i,
    /^temp_/i,
    /^debug_/i,
    /^test_/i,
    /\.tmp$/i,
    /\.temp$/i
  ]
};

function ensureTempDir() {
  if (!fs.existsSync(AGENTS_TEMP)) {
    fs.mkdirSync(AGENTS_TEMP, { recursive: true });
  }
  return AGENTS_TEMP;
}

function findRootTempFiles() {
  const rootFiles = fs.readdirSync(PROJECT_ROOT);
  const violations = [];

  for (const file of rootFiles) {
    const isMatch = LIMITS.forbiddenPatterns.some(pattern => pattern.test(file));
    if (isMatch) {
      const filePath = path.join(PROJECT_ROOT, file);
      const stat = fs.statSync(filePath);
      violations.push({
        path: filePath,
        name: file,
        size: stat.size,
        modified: stat.mtimeMs,
        type: stat.isDirectory() ? 'directory' : 'file'
      });
    }
  }

  return violations;
}

function getTempUsage() {
  ensureTempDir();

  const usage = {
    path: AGENTS_TEMP,
    totalSize: 0,
    fileCount: 0,
    oldestFile: null,
    byExtension: {},
    violations: []
  };

  function scanDir(dir) {
    if (!fs.existsSync(dir)) return;

    const files = fs.readdirSync(dir);
    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        scanDir(filePath);
      } else {
        usage.totalSize += stat.size;
        usage.fileCount++;

        if (!usage.oldestFile || stat.mtimeMs < usage.oldestFile.modified) {
          usage.oldestFile = { path: filePath, modified: stat.mtimeMs };
        }

        const ext = path.extname(file) || 'no-ext';
        usage.byExtension[ext] = (usage.byExtension[ext] || 0) + stat.size;

        if (stat.size > LIMITS.maxFileSize) {
          usage.violations.push({
            path: filePath,
            issue: 'oversized',
            size: stat.size
          });
        }

        if (Date.now() - stat.mtimeMs > LIMITS.maxAge) {
          usage.violations.push({
            path: filePath,
            issue: 'expired',
            age: Date.now() - stat.mtimeMs
          });
        }
      }
    }
  }

  scanDir(AGENTS_TEMP);
  usage.quotaPercent = (usage.totalSize / LIMITS.maxDirSize * 100).toFixed(1);

  return usage;
}

function cleanRootTempFiles(dryRun = true) {
  const violations = findRootTempFiles();
  const results = { moved: [], errors: [], skipped: [] };

  if (violations.length === 0) {
    return results;
  }

  ensureTempDir();

  for (const violation of violations) {
    try {
      if (dryRun) {
        results.skipped.push(violation.path);
        continue;
      }

      const destPath = path.join(AGENTS_TEMP, violation.name);
      fs.renameSync(violation.path, destPath);
      results.moved.push({ from: violation.path, to: destPath });
    } catch (error) {
      results.errors.push({ path: violation.path, error: error.message });
    }
  }

  return results;
}

function cleanExpiredFiles(dryRun = true) {
  const usage = getTempUsage();
  const expired = usage.violations.filter(v => v.issue === 'expired');
  const results = { deleted: [], errors: [] };

  for (const file of expired) {
    try {
      if (dryRun) {
        continue;
      }
      fs.unlinkSync(file.path);
      results.deleted.push(file.path);
    } catch (error) {
      results.errors.push({ path: file.path, error: error.message });
    }
  }

  return results;
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)}MB`;
}

function main() {
  const args = process.argv.slice(2);

  if (args.includes('--path')) {
    console.log(ensureTempDir());
    process.exit(0);
  }

  if (args.includes('--check')) {
    const violations = findRootTempFiles();
    console.log('=== ROOT TEMP FILE CHECK ===');

    if (violations.length === 0) {
      console.log('[OK] No temp files in root');
    } else {
      console.log(`[WARN] Found ${violations.length} temp file(s) in root:`);
      for (const v of violations) {
        console.log(`  - ${v.name} (${formatSize(v.size)})`);
      }
      console.log('\nRun with --clean to move to framework temp');
    }
    process.exit(violations.length > 0 ? 1 : 0);
  }

  if (args.includes('--quota')) {
    const usage = getTempUsage();
    console.log('=== TEMP USAGE QUOTA ===');
    console.log(`Path: ${usage.path}`);
    console.log(`Files: ${usage.fileCount}`);
    console.log(`Total: ${formatSize(usage.totalSize)} (${usage.quotaPercent}% of ${formatSize(LIMITS.maxDirSize)} limit)`);

    if (usage.oldestFile) {
      const age = Date.now() - usage.oldestFile.modified;
      const days = Math.floor(age / (24 * 60 * 60 * 1000));
      console.log(`Oldest: ${days} days`);
    }

    if (Object.keys(usage.byExtension).length > 0) {
      console.log('\nBy Extension:');
      for (const [ext, size] of Object.entries(usage.byExtension).sort((a, b) => b[1] - a[1]).slice(0, 5)) {
        console.log(`  ${ext}: ${formatSize(size)}`);
      }
    }

    if (usage.violations.length > 0) {
      console.log(`\n[WARN] ${usage.violations.length} violations found`);
    }
    process.exit(0);
  }

  if (args.includes('--clean')) {
    const dryRun = !args.includes('--force');

    console.log('=== TEMP CLEANUP ===');
    console.log(`Mode: ${dryRun ? 'DRY RUN (--force to execute)' : 'EXECUTING'}`);

    // Clean root temp files
    const rootResults = cleanRootTempFiles(dryRun);
    if (rootResults.moved.length > 0) {
      console.log('\nMoved from root:');
      rootResults.moved.forEach(m => console.log(`  ${m.from} -> ${m.to}`));
    } else if (rootResults.skipped.length > 0) {
      console.log(`\nWould move ${rootResults.skipped.length} files from root`);
    }

    // Clean expired files
    const expiredResults = cleanExpiredFiles(dryRun);
    if (expiredResults.deleted.length > 0) {
      console.log('\nDeleted expired:');
      expiredResults.deleted.forEach(p => console.log(`  ${p}`));
    }

    if (rootResults.errors.length > 0 || expiredResults.errors.length > 0) {
      console.log('\nErrors:');
      [...rootResults.errors, ...expiredResults.errors].forEach(e => {
        console.log(`  ${e.path}: ${e.error}`);
      });
    }

    process.exit(0);
  }

  // Default: show help
  console.log(`
Temp File Location Enforcer - MAIS+ Framework

Usage:
  node temp-enforcer.js --check    Check for root temp files
  node temp-enforcer.js --clean    Clean root temp files (dry run)
  node temp-enforcer.js --clean --force   Actually clean
  node temp-enforcer.js --path     Get canonical temp path
  node temp-enforcer.js --quota    Check temp usage quota

Canonical temp path: ${AGENTS_TEMP}
`);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error('[ERROR]', error.message);
    process.exit(1);
  }
}
