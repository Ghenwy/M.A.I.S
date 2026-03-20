'use strict';
// run.js -- CLI proxy. Usage: node run.js -- <cmd> <args...>
// Spawns command, applies filter from catalog, prints filtered output + footer.

var fs = require('fs');
var path = require('path');
var childProcess = require('child_process');
var filterEngine = require('./filter-engine.js');
var analytics = require('./analytics.js');

var CATALOG_DIR = path.resolve(__dirname, 'catalog');

/**
 * Load all JSON catalog files and return a flat array of filter definitions.
 * @returns {Object[]}
 */
function loadCatalog() {
  var filters = [];
  try {
    var files = fs.readdirSync(CATALOG_DIR).filter(function (f) { return f.endsWith('.json'); });
    files.forEach(function (f) {
      try {
        var defs = require(path.join(CATALOG_DIR, f));
        if (Array.isArray(defs)) {
          filters = filters.concat(defs);
        }
      } catch (_e) {
        // Skip unreadable catalog files
      }
    });
  } catch (_e) {
    // CATALOG_DIR unreadable -- return empty
  }
  return filters;
}

/**
 * Find the first filter whose match_command regex matches the full command string.
 * @param {Object[]} filters
 * @param {string} fullCommand
 * @returns {Object|null}
 */
function findFilter(filters, fullCommand) {
  for (var i = 0; i < filters.length; i++) {
    var f = filters[i];
    if (!f.match_command) continue;
    try {
      if (new RegExp(f.match_command).test(fullCommand)) return f;
    } catch (_e) {
      // Invalid regex in catalog -- skip
    }
  }
  return null;
}

/**
 * Main entry point.
 */
function main() {
  // Parse argv: find '--' separator
  var argv = process.argv.slice(2);
  var sepIdx = argv.indexOf('--');
  if (sepIdx === -1 || sepIdx === argv.length - 1) {
    process.stderr.write('Usage: node run.js -- <cmd> <args...>\n');
    process.exit(1);
  }

  var cmdArgs = argv.slice(sepIdx + 1);

  // hook.js wraps the original command in single quotes so the shell passes it
  // as ONE argv string (e.g. "git status --porcelain"). Split it back into tokens.
  if (cmdArgs.length === 1 && cmdArgs[0].indexOf(' ') !== -1) {
    cmdArgs = cmdArgs[0].split(/\s+/);
  }

  var cmd = cmdArgs[0];
  var args = cmdArgs.slice(1);

  if (!cmd) {
    process.stderr.write('Error: no command provided after --\n');
    process.exit(1);
  }

  // Load catalog and find filter
  var filters = loadCatalog();
  var fullCommand = cmd + (args.length > 0 ? ' ' + args.join(' ') : '');
  var filter = findFilter(filters, fullCommand);

  // Spawn command -- shell: false (security rule: no shell=true)
  var result;
  try {
    result = childProcess.spawnSync(cmd, args, {
      encoding: 'utf8',
      shell: false,
      maxBuffer: 10 * 1024 * 1024
    });
  } catch (err) {
    process.stderr.write('Error spawning command: ' + err.message + '\n');
    process.exit(1);
  }

  if (result.error) {
    process.stderr.write('Error: ' + result.error.message + '\n');
    process.exit(1);
  }

  // Merge stdout + stderr
  var stdout = result.stdout || '';
  var stderr = result.stderr || '';
  var combined = stdout + (stderr.length > 0 ? '\n' + stderr : '');
  var origLines = combined.split('\n');

  var outputLines;
  var shortCircuited = false;

  if (filter) {
    var filterResult = filterEngine.applyFilter(origLines, filter);
    outputLines = filterResult.lines;
    shortCircuited = filterResult.short_circuited;

    var origCount = origLines.length;
    var filtCount = outputLines.length;
    var pct = origCount > 0 ? Math.round((1 - filtCount / origCount) * 100) : 0;

    process.stdout.write(outputLines.join('\n') + '\n');
    process.stdout.write('[MAIS-FILTER: ' + origCount + ' -> ' + filtCount + ' lines, -' + pct + '%]\n');

    analytics.append({
      ts: new Date().toISOString(),
      cmd: cmd,
      orig_lines: origCount,
      filt_lines: filtCount,
      pct: pct,
      short_circuited: shortCircuited
    });
  } else {
    // No filter matched -- print as-is
    process.stdout.write(combined);
    if (combined.length > 0 && combined[combined.length - 1] !== '\n') {
      process.stdout.write('\n');
    }
  }

  process.exit(result.status !== null ? result.status : 0);
}

main();
