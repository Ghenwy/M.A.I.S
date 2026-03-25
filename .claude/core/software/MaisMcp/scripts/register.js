'use strict';
/**
 * Registers MaisMcp in ~/.claude.json
 * Idempotent: safe to re-run
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const CLAUDE_JSON_PATH = path.join(os.homedir(), '.claude.json');
const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SERVER_PATH = path.join(PROJECT_ROOT, '.claude/core/software/MaisMcp/src/server/server.js');

function registerMaisMcp() {
  let config = {};

  try {
    const raw = fs.readFileSync(CLAUDE_JSON_PATH, 'utf8');
    config = JSON.parse(raw);
  } catch (_err) {
    // File missing or invalid JSON -- start with empty config
  }

  if (!config.mcpServers) {
    config.mcpServers = {};
  }

  config.mcpServers.mais = {
    command: 'node',
    args: [SERVER_PATH],
    transport: 'stdio'
  };

  const serialized = JSON.stringify(config, null, 2);
  fs.writeFileSync(CLAUDE_JSON_PATH, serialized);

  process.stdout.write('[REGISTER] MaisMcp registered in ' + CLAUDE_JSON_PATH + '\n');
  process.stdout.write('[REGISTER] Server path: ' + SERVER_PATH + '\n');
  process.stdout.write('[REGISTER] Restart Claude Code to activate\n');
}

registerMaisMcp();
