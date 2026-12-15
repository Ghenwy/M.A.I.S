'use strict';
/**
 * Registers MaisMcp global wrapper in ~/.claude.json
 * Installs ~/.mais/mcp/server.js (project-agnostic entry point).
 * Idempotent: safe to re-run from any project.
 *
 * Discovery order at runtime (not install-time):
 *   1. The working directory Claude Code starts the server in, or any parent of it
 *   2. MAIS_PROJECT_ROOT env var
 *   3. ~/projects/M.A.I.S (standard location)
 *   4. Scan ~/projects/ for dir containing .claude/CLAUDE.md + MaisMcp
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const CLAUDE_JSON_PATH = path.join(os.homedir(), '.claude.json');
const GLOBAL_MCP_DIR = path.join(os.homedir(), '.mais', 'mcp');
const GLOBAL_WRAPPER_PATH = path.join(GLOBAL_MCP_DIR, 'server.js');

const WRAPPER_CONTENT = `'use strict';
/**
 * ~/.mais/mcp/server.js -- Global MAIS+ MCP Entry Point
 * Starts the MaisMcp server of the M.A.I.S clone it finds.
 * Discovery: working directory and its parents -> MAIS_PROJECT_ROOT -> ~/projects/M.A.I.S
 * -> scan ~/projects/
 */
const path = require('path');
const fs = require('fs');
const os = require('os');

const SERVER_RELATIVE_PATH = path.join('.claude', 'core', 'software', 'MaisMcp', 'src', 'server', 'server.js');

function isMaisRoot(dir) {
  const claudeMdPath = path.join(dir, '.claude', 'CLAUDE.md');
  const serverPath = path.join(dir, SERVER_RELATIVE_PATH);
  const hasClaudeMd = fs.existsSync(claudeMdPath);
  const hasServer = fs.existsSync(serverPath);
  return hasClaudeMd && hasServer;
}

// The clone the session works in wins over a global setting, so each clone serves its own memory.
function findMaisRootUpwards(startDir) {
  let dir = path.resolve(startDir);
  for (;;) {
    if (isMaisRoot(dir)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function scanProjectsDir() {
  const searchBase = path.join(os.homedir(), 'projects');
  if (!fs.existsSync(searchBase)) return null;
  const entries = fs.readdirSync(searchBase, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(searchBase, entry.name);
    if (isMaisRoot(candidate)) return candidate;
  }
  return null;
}

function discoverMaisRoot() {
  const fromWorkingDir = findMaisRootUpwards(process.cwd());
  if (fromWorkingDir) return fromWorkingDir;
  if (process.env.MAIS_PROJECT_ROOT) return process.env.MAIS_PROJECT_ROOT;
  const standard = path.join(os.homedir(), 'projects', 'M.A.I.S');
  if (fs.existsSync(path.join(standard, '.claude', 'CLAUDE.md'))) return standard;
  const scanned = scanProjectsDir();
  if (scanned) return scanned;
  throw new Error('MAIS_NOT_FOUND: start Claude Code inside a M.A.I.S clone, set MAIS_PROJECT_ROOT, or place M.A.I.S at ~/projects/M.A.I.S');
}

const maisRoot = discoverMaisRoot();
const serverPath = path.join(maisRoot, SERVER_RELATIVE_PATH);
const server = require(serverPath);
server.start();
`;

function installWrapper() {
  if (!fs.existsSync(GLOBAL_MCP_DIR)) {
    fs.mkdirSync(GLOBAL_MCP_DIR, { recursive: true });
  }
  fs.writeFileSync(GLOBAL_WRAPPER_PATH, WRAPPER_CONTENT);
  process.stdout.write('[REGISTER] Wrapper installed: ' + GLOBAL_WRAPPER_PATH + '\n');
}

function registerMaisMcp() {
  installWrapper();

  let config = {};
  try {
    config = JSON.parse(fs.readFileSync(CLAUDE_JSON_PATH, 'utf8'));
  } catch (_err) { /* missing or invalid ~/.claude.json: start from an empty config */ }

  if (!config.mcpServers) config.mcpServers = {};

  config.mcpServers.mais = {
    command: 'node',
    args: [GLOBAL_WRAPPER_PATH],
    transport: 'stdio'
  };

  fs.writeFileSync(CLAUDE_JSON_PATH, JSON.stringify(config, null, 2));

  process.stdout.write('[REGISTER] MaisMcp registered in ' + CLAUDE_JSON_PATH + '\n');
  process.stdout.write('[REGISTER] Entry: ' + GLOBAL_WRAPPER_PATH + '\n');
  process.stdout.write('[REGISTER] Restart Claude Code to activate\n');
}

module.exports = { WRAPPER_CONTENT, installWrapper, registerMaisMcp };

if (require.main === module) {
  registerMaisMcp();
}
