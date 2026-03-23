#!/usr/bin/env node
/**
 * MAIS+ Project Structure Analyzer
 * Scans directory tree to identify pillar directories needing CLAUDE.md.
 * Used by mais-cascade-checker.js for contextual CLAUDE.md placement suggestions.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const SOURCE_EXTENSIONS = new Set(['.ts', '.js', '.svelte', '.py', '.go', '.java', '.rs', '.php', '.tsx', '.jsx']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.claude', 'coverage', '__pycache__', '.next', 'target', 'vendor']);
const MAX_DEPTH = 4;
const DENSITY_THRESHOLD = 10;

function analyzeProjectStructure(projectRoot) {
  const pillars = [];
  let totalDirsScanned = 0;

  function scanDir(dirPath, depth) {
    if (depth > MAX_DEPTH) return;

    let entries;
    try {
      entries = fs.readdirSync(dirPath, { withFileTypes: true });
    } catch {
      return;
    }

    totalDirsScanned++;
    let sourceFiles = 0;
    let totalFiles = 0;
    let subdirCount = 0;

    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) {
          subdirCount++;
          scanDir(path.join(dirPath, entry.name), depth + 1);
        }
      } else if (entry.isFile()) {
        totalFiles++;
        const ext = path.extname(entry.name).toLowerCase();
        if (SOURCE_EXTENSIONS.has(ext)) {
          sourceFiles++;
        }
      }
    }

    const density = sourceFiles * 2 + subdirCount * 1.5;
    if (density >= DENSITY_THRESHOLD) {
      const relPath = path.relative(projectRoot, dirPath);
      const claudePath = path.join(dirPath, 'CLAUDE.md');
      const hasCLAUDE = fs.existsSync(claudePath);
      pillars.push({
        path: relPath,
        absolutePath: dirPath,
        sourceFiles,
        totalFiles,
        subdirCount,
        density: Math.round(density),
        hasCLAUDE,
      });
    }
  }

  scanDir(projectRoot, 0);
  pillars.sort((a, b) => b.density - a.density);

  const pillarsWithCLAUDE = pillars.filter(p => p.hasCLAUDE).length;
  return {
    pillars,
    summary: {
      totalDirsScanned,
      pillarsFound: pillars.length,
      pillarsWithCLAUDE,
      pillarsNeedingCLAUDE: pillars.length - pillarsWithCLAUDE,
    },
  };
}

function suggestCLAUDEPlacements(analysis) {
  return analysis.pillars
    .filter(p => !p.hasCLAUDE)
    .map(p => ({
      directory: p.path,
      sourceFiles: p.sourceFiles,
      density: p.density,
      suggestion: `Directory has ${p.sourceFiles} source files (density: ${p.density}) -- consider adding CLAUDE.md`,
    }));
}

function scaffoldCLAUDEFile(dirPath, opts = {}) {
  const dirName = path.basename(dirPath);
  const projectName = opts.projectName || 'MAIS+ Project';
  const date = new Date().toISOString().split('T')[0];

  return `# CLAUDE.md -- ${dirName}

## Purpose

[Describe the purpose of this module/directory]

## Key Files

[List the most important files and their roles]

## Architecture Notes

[Key architectural decisions or patterns used here]

---
*${projectName} | Scaffolded ${date}*
`;
}

if (require.main === module) {
  const projectRoot = process.argv[2] || process.cwd();

  if (!fs.existsSync(projectRoot)) {
    console.error(`Project root does not exist: ${projectRoot}`);
    process.exit(1);
  }

  const analysis = analyzeProjectStructure(projectRoot);
  const suggestions = suggestCLAUDEPlacements(analysis);

  console.log('\nProject Structure Analysis');
  console.log(`  Pillars found: ${analysis.summary.pillarsFound}`);
  console.log(`  With CLAUDE.md: ${analysis.summary.pillarsWithCLAUDE}`);
  console.log(`  Needing CLAUDE.md: ${analysis.summary.pillarsNeedingCLAUDE}\n`);

  if (suggestions.length > 0) {
    console.log('Suggestions:');
    suggestions.forEach(s => console.log(`  [INFO] ${s.suggestion}: ${s.directory}`));
  } else {
    console.log('  All pillar directories have CLAUDE.md');
  }
}

module.exports = { analyzeProjectStructure, suggestCLAUDEPlacements, scaffoldCLAUDEFile };
