'use strict';
/**
 * Registers MaisMcp global wrapper in ~/.claude.json
 * Installs ~/.mais/mcp/server.js (project-agnostic entry point).
 * Idempotent: safe to re-run from any project.
 *
 * Discovery order at runtime (not install-time):
 *   1. MAIS_PROJECT_ROOT env var
 *   2. ~/projects/M.A.I.S (standard location)
 *   3. Scan ~/projects/ for dir containing .claude/CLAUDE.md + MaisMcp
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const CLAUDE_JSON_PATH = path.join(os.homedir(), '.claude.json');
const GLOBAL_MCP_DIR = path.join(os.homedir(), '.mais', 'mcp');
const GLOBAL_WRAPPER_PATH = path.join(GLOBAL_MCP_DIR, 'server.js');
const WRAPPER_SOURCE = path.join(__dirname, 'global-wrapper.js');

const WRAPPER_CONTENT = `'use strict';
/**
 * ~/.mais/mcp/server.js -- Global MAIS+ MCP Entry Point
 * Delegates to MAIS_PROJECT_ROOT MaisMcp server.
 * Discovery: MAIS_PROJECT_ROOT env var -> ~/projects/M.A.I.S -> scan ~/projects/
 */
const path = require('path');
const fs = require('fs');
const os = require('os');

function discoverMaisRoot() {
  if (process.env.MAIS_PROJECT_ROOT) return process.env.MAIS_PROJECT_ROOT;
  const standard = path.join(os.homedir(), 'projects', 'M.A.I.S');
  if (fs.existsSync(path.join(standard, '.claude', 'CLAUDE.md'))) return standard;
  const searchBase = path.join(os.homedir(), 'projects');
  if (fs.existsSync(searchBase)) {
    for (const entry of fs.readdirSync(searchBase, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(searchBase, entry.name);
      const hasMcp = fs.existsSync(path.join(candidate, '.claude', 'core', 'software', 'MaisMcp', 'src', 'server', 'server.js'));
      if (fs.existsSync(path.join(candidate, '.claude', 'CLAUDE.md')) && hasMcp) return candidate;
    }
  }
  throw new Error('MAIS_NOT_FOUND: Set MAIS_PROJECT_ROOT or place M.A.I.S at ~/projects/M.A.I.S');
}

const maisRoot = discoverMaisRoot();
const server = require(path.join(maisRoot, '.claude', 'core', 'software', 'MaisMcp', 'src', 'server', 'server.js'));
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

registerMaisMcp();
