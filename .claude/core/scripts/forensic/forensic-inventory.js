#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Forensic Audit - Phase 1: Atomic Inventory
 * Generates quantified snapshot of project structure.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

/**
 * Count lines of code in a file
 */
function countLines(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return content.split('\n').length;
  } catch (e) {
    return 0;
  }
}

/**
 * List all files recursively in a directory
 */
function listFilesRecursive(baseDir, options = {}) {
  const {
    extensions = null,
    includeHidden = false
  } = options;

  const fullBase = path.resolve(PROJECT_ROOT, baseDir);
  if (!fs.existsSync(fullBase)) return [];

  const out = [];
  const stack = [fullBase];

  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      if (!includeHidden && entry.name.startsWith('.')) continue;
      const full = path.join(current, entry.name);

      if (entry.isDirectory()) {
        stack.push(full);
        continue;
      }

      if (entry.isFile()) {
        if (extensions && !extensions.includes(path.extname(entry.name))) continue;
        out.push(full);
      }
    }
  }

  return out;
}

/**
 * Count all subdirectories recursively
 */
function countDirectories(baseDir, includeHidden = false) {
  const fullBase = path.resolve(PROJECT_ROOT, baseDir);
  if (!fs.existsSync(fullBase)) return 0;

  let count = 0;
  const stack = [fullBase];

  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      if (!includeHidden && entry.name.startsWith('.')) continue;
      const full = path.join(current, entry.name);

      if (entry.isDirectory()) {
        count++;
        stack.push(full);
      }
    }
  }

  return count;
}

/**
 * Main inventory function
 */
function generateInventory() {



  const inventory = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    project_root: PROJECT_ROOT,
    files: {
      by_type: {},
      by_language: {}
    },
    directories: {
      framework_subdirs: 0,
      scripts: 0,
      templates: 0,
      memory_files: 0
    },
    loc: {
      javascript: 0,
      typescript: 0,
      python: 0,
      total: 0
    }
  };

  // File extensions to analyze
  const extensions = {
    '.js': 'javascript',
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.py': 'python',
    '.md': 'markdown',
    '.json': 'json',
    '.yaml': 'yaml',
    '.yml': 'yaml',
    '.toon': 'toon',
    '.svelte': 'svelte',
    '.css': 'css',
    '.html': 'html'
  };

  // Count files by type

  const allFiles = listFilesRecursive('.', { includeHidden: false });

  for (const file of allFiles) {
    const ext = path.extname(file);
    if (extensions[ext]) {
      const lang = extensions[ext];
      inventory.files.by_type[ext] = (inventory.files.by_type[ext] || 0) + 1;

      if (!inventory.files.by_language[lang]) {
        inventory.files.by_language[lang] = { count: 0, loc: 0 };
      }
      inventory.files.by_language[lang].count++;
    }
  }

  // Count LOC by language

  const langExtensions = {
    javascript: ['.js'],
    typescript: ['.ts', '.tsx'],
    python: ['.py']
  };

  for (const [lang, exts] of Object.entries(langExtensions)) {
    let totalLoc = 0;
    const files = listFilesRecursive('.', { extensions: exts, includeHidden: false });

    for (const file of files) {
      // Exclude node_modules and similar
      if (file.includes('node_modules')) continue;
      if (file.includes('.git')) continue;

      totalLoc += countLines(file);
    }

    inventory.loc[lang] = totalLoc;
  }

  inventory.loc.total = inventory.loc.javascript + inventory.loc.typescript + inventory.loc.python;

  // Count Framework subdirectories

  inventory.directories.framework_subdirs = countDirectories('.claude/Framework', false);

  // Count scripts

  const scriptFiles = listFilesRecursive('.claude/core/scripts', {
    extensions: ['.js'],
    includeHidden: false
  });
  inventory.directories.scripts = scriptFiles.length;

  // Count templates
  const templateFiles = listFilesRecursive('.claude/templates', {
    extensions: ['.md', '.json', '.yaml', '.yml'],
    includeHidden: false
  });
  inventory.directories.templates = templateFiles.length;

  // Count memory files

  const memoryFiles = listFilesRecursive('.claude/Memory', {
    includeHidden: false
  });
  inventory.directories.memory_files = memoryFiles.length;

  return inventory;
}

// Run inventory
try {
  const inventory = generateInventory();





  for (const [ext, count] of Object.entries(inventory.files.by_type)) {

  }













  // Write output
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-latest';
  const outputPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_01_project_xray.json');

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(inventory, null, 2));


  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
