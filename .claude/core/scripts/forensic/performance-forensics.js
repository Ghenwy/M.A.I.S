#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Forensic Audit - Phase 6: Performance Forensics
 *
 * Performance bottleneck analysis: bundle, memory, framework accumulation.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

/**
 * Count lines in a file
 */
function countLines(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return content.split('\n').filter(line => line.trim()).length;
  } catch (e) {
    return 0;
  }
}

/**
 * Get directory size recursively
 */
function getDirectorySize(dirPath) {
  let totalSize = 0;
  let fileCount = 0;

  const stack = [dirPath];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        try {
          const stats = fs.statSync(full);
          totalSize += stats.size;
          fileCount++;
        } catch (e) {
          // Skip files that can't be read
        }
      }
    }
  }

  return { size: totalSize, fileCount };
}

/**
 * Format bytes to human readable
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Find large scripts (>600 LOC)
 */
function findLargeScripts() {
  const largeScripts = [];
  const scriptDir = path.resolve(PROJECT_ROOT, '.claude/core/scripts');

  if (!fs.existsSync(scriptDir)) return largeScripts;

  const stack = [scriptDir];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(current, entry.name);

      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile() && entry.name.endsWith('.js')) {
        const loc = countLines(full);
        if (loc > 600) {
          largeScripts.push({
            file: path.relative(PROJECT_ROOT, full),
            loc
          });
        }
      }
    }
  }

  return largeScripts.sort((a, b) => b.loc - a.loc);
}

/**
 * Analyze Framework accumulation
 */
function analyzeFrameworkAccumulation() {
  const frameworkDir = path.resolve(PROJECT_ROOT, '.claude/Framework');

  if (!fs.existsSync(frameworkDir)) {
    return { totalSize: 0, fileCount: 0, subdirs: 0, breakdown: {} };
  }

  const { size, fileCount } = getDirectorySize(frameworkDir);

  // Count subdirectories
  let subdirs = 0;
  const stack = [frameworkDir];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(current, entry.name);

      if (entry.isDirectory()) {
        subdirs++;
        stack.push(full);
      }
    }
  }

  // Breakdown by subdirectory
  const breakdown = {};
  const topLevelDirs = fs.readdirSync(frameworkDir, { withFileTypes: true })
    .filter(e => e.isDirectory() && !e.name.startsWith('.'));

  for (const dir of topLevelDirs) {
    const dirPath = path.join(frameworkDir, dir.name);
    const { size: dirSize } = getDirectorySize(dirPath);
    breakdown[dir.name] = {
      size: dirSize,
      sizeFormatted: formatBytes(dirSize)
    };
  }

  return {
    totalSize: size,
    totalSizeFormatted: formatBytes(size),
    fileCount,
    subdirs,
    breakdown
  };
}

/**
 * Analyze memory files
 */
function analyzeMemoryFiles() {
  const memoryDir = path.resolve(PROJECT_ROOT, '.claude/Memory');

  if (!fs.existsSync(memoryDir)) {
    return { totalSize: 0, fileCount: 0, largestFiles: [] };
  }

  const { size, fileCount } = getDirectorySize(memoryDir);

  // Find largest memory files
  const files = [];
  const stack = [memoryDir];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(current, entry.name);

      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        try {
          const stats = fs.statSync(full);
          files.push({
            file: path.relative(PROJECT_ROOT, full),
            size: stats.size,
            sizeFormatted: formatBytes(stats.size)
          });
        } catch (e) {
          // Skip files that can't be read
        }
      }
    }
  }

  files.sort((a, b) => b.size - a.size);
  const largestFiles = files.slice(0, 10);

  return {
    totalSize: size,
    totalSizeFormatted: formatBytes(size),
    fileCount,
    largestFiles
  };
}

/**
 * Analyze node_modules
 */
function analyzeNodeModules() {
  const nodeModulesDir = path.resolve(PROJECT_ROOT, 'node_modules');

  if (!fs.existsSync(nodeModulesDir)) {
    return { totalSize: 0, packageCount: 0, largestPackages: [] };
  }

  const { size, fileCount } = getDirectorySize(nodeModulesDir);

  // Find largest packages (by top-level directory)
  const packageDirs = fs.readdirSync(nodeModulesDir, { withFileTypes: true })
    .filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== '.bin');

  const packages = [];
  for (const pkg of packageDirs) {
    const pkgPath = path.join(nodeModulesDir, pkg.name);
    try {
      const { size: pkgSize } = getDirectorySize(pkgPath);
      packages.push({
        name: pkg.name,
        size: pkgSize,
        sizeFormatted: formatBytes(pkgSize)
      });
    } catch (e) {
      // Skip packages that can't be read
    }
  }

  packages.sort((a, b) => b.size - a.size);
  const largestPackages = packages.slice(0, 10);

  return {
    totalSize: size,
    totalSizeFormatted: formatBytes(size),
    packageCount: packages.length,
    largestPackages
  };
}

/**
 * Analyze WebOS bundle
 */
function analyzeWebOSBundle() {
  const webosDir = path.resolve(PROJECT_ROOT, 'webos');

  if (!fs.existsSync(webosDir)) {
    return { totalSize: 0, fileCount: 0, sourceFiles: 0 };
  }

  const { size, fileCount } = getDirectorySize(webosDir);

  // Count source files
  let sourceFiles = 0;
  const stack = [webosDir];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;

      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name);
        if (['.js', '.ts', '.tsx', '.svelte', '.css', '.html'].includes(ext)) {
          sourceFiles++;
        }
      }
    }
  }

  return {
    totalSize: size,
    totalSizeFormatted: formatBytes(size),
    fileCount,
    sourceFiles
  };
}

/**
 * Main performance forensics function
 */
function runPerformanceForensics() {



  const audit = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    project_root: PROJECT_ROOT,
    framework_accumulation: {},
    memory_files: {},
    node_modules: {},
    webos_bundle: {},
    large_scripts: [],
    recommendations: []
  };


  audit.framework_accumulation = analyzeFrameworkAccumulation();


  audit.memory_files = analyzeMemoryFiles();


  audit.node_modules = analyzeNodeModules();


  audit.webos_bundle = analyzeWebOSBundle();


  audit.large_scripts = findLargeScripts();

  // Generate recommendations
  if (audit.framework_accumulation.subdirs > 600) {
    audit.recommendations.push({
      severity: 'MEDIUM',
      category: 'Framework Accumulation',
      finding: `${audit.framework_accumulation.subdirs} Framework subdirectories detected`,
      recommendation: 'Consider archiving old artifacts and implementing cleanup policies'
    });
  }

  if (audit.memory_files.fileCount > 50) {
    audit.recommendations.push({
      severity: 'LOW',
      category: 'Memory Files',
      finding: `${audit.memory_files.fileCount} memory files consuming ${audit.memory_files.totalSizeFormatted}`,
      recommendation: 'Review and compress old memory files'
    });
  }

  if (audit.large_scripts.length > 0) {
    audit.recommendations.push({
      severity: 'MEDIUM',
      category: 'Code Size',
      finding: `${audit.large_scripts.length} scripts exceed 600 LOC`,
      recommendation: 'Refactor large scripts into smaller, focused modules'
    });
  }

  if (audit.webos_bundle.sourceFiles > 200) {
    audit.recommendations.push({
      severity: 'LOW',
      category: 'Bundle Size',
      finding: `${audit.webos_bundle.sourceFiles} WebOS source files (${audit.webos_bundle.totalSizeFormatted})`,
      recommendation: 'Monitor bundle size and implement code splitting'
    });
  }

  return audit;
}

// Run audit
try {
  const audit = runPerformanceForensics();























  for (const script of audit.large_scripts.slice(0, 5)) {

  }



  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-latest';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_06_performance_forensics.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(audit, null, 2));

  // Write Markdown report
  let markdown = '# MAIS+ Performance Forensics\n\n';
  markdown += `**Generated**: ${audit.timestamp}\n`;
  markdown += `**Framework Version**: ${audit.framework_version}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Framework Subdirectories**: ${audit.framework_accumulation.subdirs}\n`;
  markdown += `- **Memory Files**: ${audit.memory_files.fileCount} (${audit.memory_files.totalSizeFormatted})\n`;
  markdown += `- **node_modules**: ${audit.node_modules.packageCount} packages (${audit.node_modules.totalSizeFormatted})\n`;
  markdown += `- **WebOS Bundle**: ${audit.webos_bundle.sourceFiles} source files (${audit.webos_bundle.totalSizeFormatted})\n`;
  markdown += `- **Large Scripts**: ${audit.large_scripts.length} files >600 LOC\n`;
  markdown += `- **Recommendations**: ${audit.recommendations.length}\n\n`;

  markdown += `## Framework Accumulation\n\n`;
  markdown += `| Directory | Size |\n`;
  markdown += `|----------|------|\n`;
  for (const [name, data] of Object.entries(audit.framework_accumulation.breakdown)) {
    markdown += `| ${name} | ${data.sizeFormatted} |\n`;
  }

  if (audit.large_scripts.length > 0) {
    markdown += `\n## Large Scripts (>600 LOC)\n\n`;
    markdown += `| File | LOC |\n`;
    markdown += `|------|-----|\n`;
    for (const script of audit.large_scripts) {
      markdown += `| ${script.file} | ${script.loc} |\n`;
    }
    markdown += `\n> **Action**: Refactor large scripts into smaller, focused modules.\n`;
  }

  if (audit.recommendations.length > 0) {
    markdown += `\n## Recommendations\n\n`;
    markdown += `| Severity | Category | Finding | Recommendation |\n`;
    markdown += `|----------|----------|---------|----------------|\n`;
    for (const rec of audit.recommendations) {
      markdown += `| ${rec.severity} | ${rec.category} | ${rec.finding} | ${rec.recommendation} |\n`;
    }
  }

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_06_performance_forensics.md');
  fs.writeFileSync(mdPath, markdown);




  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
