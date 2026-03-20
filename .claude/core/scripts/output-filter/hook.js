'use strict';
// hook.js -- PreToolUse stdin handler for Claude Code.
// Reads JSON from stdin, finds a matching filter, rewrites command via run.js.
// Writes JSON to stdout. Never crashes.

var fs = require('fs');
var path = require('path');

var CATALOG_DIR = path.resolve(__dirname, 'catalog');
var RUN_JS = path.resolve(__dirname, 'run.js');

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
        // Use readFileSync + JSON.parse to avoid require() cache issues during testing
        var content = fs.readFileSync(path.join(CATALOG_DIR, f), 'utf8');
        var defs = JSON.parse(content);
        if (Array.isArray(defs)) {
          filters = filters.concat(defs);
        }
      } catch (_e) {
        // Skip unreadable catalog files
      }
    });
  } catch (_e) {
    // CATALOG_DIR unreadable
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
      // Invalid regex -- skip
    }
  }
  return null;
}

/**
 * Escape a command string for safe embedding in single-quoted shell argument.
 * Replaces each single quote with '\'' (end quote, literal quote, re-open quote).
 * @param {string} cmd
 * @returns {string}
 */
function escapeForSingleQuote(cmd) {
  return cmd.replace(/'/g, "'\\''");
}

/**
 * Passthrough guards. Returns true if the hook should pass through without modification.
 * @param {string} command
 * @returns {boolean}
 */
function isPassthrough(command) {
  if (command.includes('<<')) return true;                        // heredoc
  if (command.includes(' | ')) return true;                       // pipe
  if (command.includes(' > ')) return true;                       // redirect
  if (command.includes(' && ')) return true;                      // compound commands
  if (command.includes(' ; ')) return true;                       // sequential commands
  if (command.includes('$(')) return true;                        // subshell $()
  if (command.includes('`')) return true;                         // subshell backtick
  if (command.startsWith('node .claude/core/scripts/output-filter/')) return true; // recursion guard
  if (command.startsWith('node .claude/')) return true;           // MAIS scripts passthrough
  // Quoted multi-word args: splitting by whitespace would mangle them.
  // e.g. git commit -m "fix: something with spaces"
  if (/"[^"]*\s[^"]*"/.test(command)) return true;
  // --json flag: Claude needs the full structured JSON to parse it. Never truncate.
  if (/ --json/.test(command)) return true;
  return false;
}

/**
 * Read stdin fully as a string.
 * @returns {Promise<string>}
 */
function readStdin() {
  return new Promise(function (resolve) {
    var chunks = [];
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', function (chunk) { chunks.push(chunk); });
    process.stdin.on('end', function () { resolve(chunks.join('')); });
    process.stdin.on('error', function () { resolve(''); });
  });
}

/**
 * Main hook logic.
 */
function main() {
  readStdin().then(function (raw) {
    try {
      var parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (_e) {
        process.stdout.write('{}');
        return;
      }

      // Guard 1: not a Bash tool call
      if (parsed.tool_name !== 'Bash') {
        process.stdout.write('{}');
        return;
      }

      // Guard 2: no tool_input or no command
      if (!parsed.tool_input || !parsed.tool_input.command) {
        process.stdout.write('{}');
        return;
      }

      var command = parsed.tool_input.command;

      // Guards 3-7: passthrough conditions
      if (isPassthrough(command)) {
        process.stdout.write('{}');
        return;
      }

      // Load catalog and find matching filter
      var filters = loadCatalog();
      var filter = findFilter(filters, command);

      if (!filter) {
        process.stdout.write('{}');
        return;
      }

      // Build rewritten command: node /abs/path/run.js -- <original command>
      var escapedCommand = escapeForSingleQuote(command);
      var rewritten = 'node ' + RUN_JS + " -- '" + escapedCommand + "'";

      var output = {
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'allow',
          updatedInput: {
            command: rewritten
          }
        }
      };

      process.stdout.write(JSON.stringify(output));
    } catch (err) {
      process.stderr.write('hook.js error: ' + err.message + '\n');
      process.stdout.write('{}');
    }
  });
}

main();
