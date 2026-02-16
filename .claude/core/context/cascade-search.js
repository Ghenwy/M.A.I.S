/**
 * Cascade v2.0 - Module Search
 *
 * Search for modules containing specific keywords.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0
 */

const fs = require('fs');
const path = require('path');
const { CASCADE_CONFIG } = require('./cascade-config.js');

/**
 * Search modules by query
 */
function searchModules(query) {
  const results = [];
  const queryLower = query.toLowerCase();

  for (const [key, module] of Object.entries(CASCADE_CONFIG.modules)) {
    const searchable = [
      key,
      module.description || '',
      module.path || '',
      module.hint || '',
      ...(module.read_when || [])
    ].join(' ').toLowerCase();

    if (searchable.includes(queryLower)) {
      // Check if file exists
      const fullPath = path.resolve(module.path);
      const exists = fs.existsSync(fullPath);

      // Find matching text
      let match = '';
      if (key.toLowerCase().includes(queryLower)) {
        match = key;
      } else if (module.description?.toLowerCase().includes(queryLower)) {
        match = module.description;
      } else if (module.hint?.toLowerCase().includes(queryLower)) {
        match = module.hint;
      }

      results.push({
        module: key,
        path: module.path,
        description: module.description || '',
        priority: module.priority || 'NORMAL',
        exists,
        match
      });
    }
  }

  return results;
}

/**
 * Search within module files for content
 */
function searchModuleContent(query, limit = 100) {
  const results = [];
  const queryLower = query.toLowerCase();

  for (const [key, module] of Object.entries(CASCADE_CONFIG.modules)) {
    const fullPath = path.resolve(module.path);
    if (!fs.existsSync(fullPath)) continue;

    try {
      const content = fs.readFileSync(fullPath, 'utf8');
      const lines = content.split('\n');

      for (let i = 0; i < lines.length && results.length < limit; i++) {
        if (lines[i].toLowerCase().includes(queryLower)) {
          results.push({
            module: key,
            path: module.path,
            line: i + 1,
            text: lines[i].trim().slice(0, 100)
          });
        }
      }
    } catch (e) {
      // Skip unreadable files
    }
  }

  return results;
}

/**
 * Get module info
 */
function getModuleInfo(moduleKey) {
  const module = CASCADE_CONFIG.modules[moduleKey];
  if (!module) return null;

  const fullPath = path.resolve(module.path);
  const exists = fs.existsSync(fullPath);

  let lineCount = 0;
  let size = 0;

  if (exists) {
    try {
      const stats = fs.statSync(fullPath);
      size = stats.size;
      const content = fs.readFileSync(fullPath, 'utf8');
      lineCount = content.split('\n').length;
    } catch (e) {
      // Ignore
    }
  }

  // Find scenarios that use this module
  const usedIn = [];
  for (const [scenarioKey, scenario] of Object.entries(CASCADE_CONFIG.scenarios || {})) {
    if (scenario.read?.includes(moduleKey)) {
      usedIn.push(scenarioKey);
    }
  }

  return {
    key: moduleKey,
    path: module.path,
    description: module.description,
    priority: module.priority,
    hint: module.hint,
    exists,
    lineCount,
    size,
    usedIn
  };
}

/**
 * List all modules
 */
function listModules() {
  return Object.keys(CASCADE_CONFIG.modules).map(key => ({
    key,
    path: CASCADE_CONFIG.modules[key].path,
    description: CASCADE_CONFIG.modules[key].description || ''
  }));
}

// CLI
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help')) {
    console.log('Cascade Module Search CLI');
    console.log('');
    console.log('Commands:');
    console.log('  <query>              Search modules by keyword');
    console.log('  --content <query>    Search within module files');
    console.log('  --info <module>      Get detailed module info');
    console.log('  --list               List all modules');
    process.exit(0);
  }

  if (args.includes('--list')) {
    const modules = listModules();
    console.log('\nAvailable Modules:\n');
    modules.forEach((m, i) => {
      console.log(`${i + 1}. ${m.key}`);
      console.log(`   Path: ${m.path}`);
      console.log(`   Desc: ${m.description}`);
      console.log('');
    });
    console.log(`Total: ${modules.length} modules`);
  } else if (args.includes('--content')) {
    const idx = args.indexOf('--content');
    const query = args.slice(idx + 1).join(' ');
    if (!query) {
      console.log('Usage: --content <query>');
      process.exit(1);
    }
    const results = searchModuleContent(query);
    console.log(`\nContent search for "${query}" (${results.length} matches):\n`);
    results.forEach(r => {
      console.log(`[${r.module}:${r.line}] ${r.text}`);
    });
  } else if (args.includes('--info')) {
    const idx = args.indexOf('--info');
    const moduleKey = args[idx + 1];
    if (!moduleKey) {
      console.log('Usage: --info <module-key>');
      process.exit(1);
    }
    const info = getModuleInfo(moduleKey);
    if (!info) {
      console.log(`Module not found: ${moduleKey}`);
      process.exit(1);
    }
    console.log(`\nModule: ${info.key}\n`);
    console.log(`Path: ${info.path}`);
    console.log(`Description: ${info.description || 'N/A'}`);
    console.log(`Priority: ${info.priority || 'N/A'}`);
    console.log(`Hint: ${info.hint || 'N/A'}`);
    console.log(`Exists: ${info.exists ? 'Yes' : 'No'}`);
    console.log(`Lines: ${info.lineCount}`);
    console.log(`Size: ${info.size} bytes`);
    console.log(`Used in scenarios: ${info.usedIn.join(', ') || 'None'}`);
  } else {
    const query = args.join(' ');
    const results = searchModules(query);

    if (results.length === 0) {
      console.log(`No modules found matching: ${query}`);
    } else {
      console.log(`\nFound ${results.length} module(s) matching "${query}":\n`);
      results.forEach(r => {
        console.log(`[${r.module}]`);
        console.log(`  Path: ${r.path}`);
        console.log(`  Description: ${r.description}`);
        console.log(`  Exists: ${r.exists ? 'Yes' : 'No'}`);
        if (r.match) {
          console.log(`  Match: "${r.match}"`);
        }
        console.log('');
      });
    }
  }
}

module.exports = {
  searchModules,
  searchModuleContent,
  getModuleInfo,
  listModules
};
