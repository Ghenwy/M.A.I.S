#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Framework - MCP Server Setup Script
 * Cross-platform installation for Playwright + Desktop Commander MCP
 *
 * Supports: Windows, Linux, WSL, macOS
 *
 * Usage:
 *   node mcp-setup.js              # Install all MCPs
 *   node mcp-setup.js --check      # Check status only
 *   node mcp-setup.js --install    # Force install
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Colors for terminal
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(msg, color = 'reset') {
  console.log(`${colors[color] || colors.reset}${msg}${colors.reset}`);
}

function detectPlatform() {
  const platform = os.platform();
  const isWSL = fs.existsSync('/proc/version') &&
                fs.readFileSync('/proc/version', 'utf8').toLowerCase().includes('microsoft');

  if (isWSL) return 'wsl';
  if (platform === 'win32') return 'windows';
  if (platform === 'darwin') return 'macos';
  if (platform === 'linux') return 'linux';
  return 'unknown';
}

function getClaudeConfigPath() {
  const platform = detectPlatform();
  const home = os.homedir();

  switch (platform) {
    case 'windows':
      return path.join(home, '.claude.json');
    case 'macos':
    case 'linux':
    case 'wsl':
      return path.join(home, '.claude.json');
    default:
      return path.join(home, '.claude.json');
  }
}

function checkClaudeInstalled() {
  try {
    const result = execSync('claude --version', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 30000 });
    return { installed: true, version: result.trim() };
  } catch (e) {
    return { installed: false, error: e.message };
  }
}

function checkNodeInstalled() {
  try {
    const nodeVersion = execSync('node --version', { encoding: 'utf8', timeout: 30000 }).trim();
    const npmVersion = execSync('npm --version', { encoding: 'utf8', timeout: 30000 }).trim();
    return { installed: true, node: nodeVersion, npm: npmVersion };
  } catch (e) {
    return { installed: false, error: e.message };
  }
}

function checkNpxAvailable() {
  try {
    execSync('npx --version', { encoding: 'utf8', stdio: 'pipe', timeout: 30000 });
    return true;
  } catch (e) {
    return false;
  }
}

function readClaudeConfig() {
  const configPath = getClaudeConfigPath();
  if (!fs.existsSync(configPath)) {
    return { mcpServers: {} };
  }
  try {
    const content = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(content);
  } catch (e) {
    return { mcpServers: {}, parseError: e.message };
  }
}

function writeClaudeConfig(config) {
  const configPath = getClaudeConfigPath();
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  return configPath;
}

function listInstalledMCPs() {
  const config = readClaudeConfig();
  const servers = config.mcpServers || {};
  return Object.keys(servers);
}

function getMCPCommand(mcpName, platform) {
  // mais MCP uses the global wrapper (installed by register.js).
  // Path is always ~/.mais/mcp/server.js regardless of clone location.
  const globalWrapperPath = path.join(os.homedir(), '.mais', 'mcp', 'server.js');
  const mcpConfigs = {
    playwright: {
      windows: {
        command: 'cmd',
        args: ['/c', 'npx', '-y', '@playwright/mcp@latest']
      },
      unix: {
        command: 'npx',
        args: ['-y', '@playwright/mcp@latest']
      }
    },
    mais: {
      windows: {
        command: 'node',
        args: [globalWrapperPath]
      },
      unix: {
        command: 'node',
        args: [globalWrapperPath]
      }
    }
  };

  const mcp = mcpConfigs[mcpName];
  if (!mcp) return null;

  return platform === 'windows' ? mcp.windows : mcp.unix;
}

// User scope writes the root `mcpServers` of ~/.claude.json, the place the checks read.
// Without it `claude mcp add` registers the server for the current folder only.
function addMCPViaCLI(mcpName, platform) {
  const mcpCommand = getMCPCommand(mcpName, platform);
  if (!mcpCommand) {
    log(`  [X] Unknown MCP: ${mcpName}`, 'red');
    return false;
  }

  try {
    // Build the command based on platform
    let cmd;
    if (platform === 'windows') {
      // Windows: use PowerShell to call claude CLI
      const argsStr = mcpCommand.args.map(a => `"${a}"`).join(' ');
      cmd = `powershell -Command "& 'claude' mcp add --scope user --transport stdio ${mcpName} -- ${mcpCommand.command} ${argsStr}"`;
    } else {
      // Unix: direct call
      const argsStr = mcpCommand.args.join(' ');
      cmd = `claude mcp add --scope user --transport stdio ${mcpName} -- ${mcpCommand.command} ${argsStr}`;
    }

    log(`  [>] Running: ${cmd}`, 'cyan');
    execSync(cmd, { encoding: 'utf8', stdio: 'pipe', timeout: 30000 });
    log(`  [OK] ${mcpName} registered via CLI`, 'green');
    return true;
  } catch (e) {
    log(`  [!] CLI method failed, trying direct config edit...`, 'yellow');
    return addMCPDirect(mcpName, platform);
  }
}

function addMCPDirect(mcpName, platform) {
  const mcpCommand = getMCPCommand(mcpName, platform);
  if (!mcpCommand) return false;

  try {
    const config = readClaudeConfig();
    if (!config.mcpServers) config.mcpServers = {};

    config.mcpServers[mcpName] = {
      command: mcpCommand.command,
      args: mcpCommand.args,
      transport: 'stdio'
    };

    const configPath = writeClaudeConfig(config);
    log(`  [OK] ${mcpName} added to ${configPath}`, 'green');
    return true;
  } catch (e) {
    log(`  [X] Failed to add ${mcpName}: ${e.message}`, 'red');
    return false;
  }
}

function removeMCP(mcpName) {
  try {
    const { execFileSync } = require('child_process');
    execFileSync('claude', ['mcp', 'remove', mcpName], { encoding: 'utf8', stdio: 'pipe' });
    return true;
  } catch (e) {
    // Try direct config edit
    const config = readClaudeConfig();
    if (config.mcpServers && config.mcpServers[mcpName]) {
      delete config.mcpServers[mcpName];
      writeClaudeConfig(config);
      return true;
    }
    return false;
  }
}

function checkMCPStatus() {
  log('\n========================================', 'blue');
  log('  MAIS+ Framework - MCP Status Check', 'blue');
  log('========================================\n', 'blue');

  // Platform detection
  const platform = detectPlatform();
  log(`Platform: ${platform}`, 'cyan');
  log(`Config: ${getClaudeConfigPath()}`, 'cyan');

  // Check prerequisites
  log('\n[Prerequisites]', 'yellow');

  const claude = checkClaudeInstalled();
  if (claude.installed) {
    log(`  [OK] Claude CLI: ${claude.version}`, 'green');
  } else {
    log(`  [X] Claude CLI: NOT INSTALLED`, 'red');
    log(`      Install: npm i -g @anthropic-ai/claude-code`, 'yellow');
  }

  const node = checkNodeInstalled();
  if (node.installed) {
    log(`  [OK] Node.js: ${node.node}`, 'green');
    log(`  [OK] npm: ${node.npm}`, 'green');
  } else {
    log(`  [X] Node.js: NOT INSTALLED`, 'red');
  }

  const npx = checkNpxAvailable();
  log(`  [${npx ? 'OK' : 'X'}] npx: ${npx ? 'available' : 'NOT AVAILABLE'}`, npx ? 'green' : 'red');

  // Check installed MCPs
  log('\n[MCP Servers]', 'yellow');
  const installed = listInstalledMCPs();

  const required = ['playwright', 'mais'];

  for (const mcp of required) {
    if (installed.includes(mcp)) {
      log(`  [OK] ${mcp}: installed`, 'green');
    } else {
      log(`  [X] ${mcp}: NOT INSTALLED`, 'red');
    }
  }

  // List any additional MCPs
  const additional = installed.filter(m => !required.includes(m));
  if (additional.length > 0) {
    log(`\n  Additional: ${additional.join(', ')}`, 'cyan');
  }

  // Summary
  const allInstalled = required.every(m => installed.includes(m));
  log('\n[Summary]', 'yellow');
  if (allInstalled) {
    log('  All required MCPs are installed.', 'green');
    return true;
  } else {
    log('  Some MCPs are missing. Run: node mcp-setup.js --install', 'yellow');
    return false;
  }
}

function installMCPs() {
  log('\n========================================', 'blue');
  log('  MAIS+ Framework - MCP Installation', 'blue');
  log('========================================\n', 'blue');

  const platform = detectPlatform();
  log(`Platform detected: ${platform}`, 'cyan');

  // Check prerequisites
  const claude = checkClaudeInstalled();
  if (!claude.installed) {
    log('[X] Claude CLI is required. Install with: npm i -g @anthropic-ai/claude-code', 'red');
    process.exit(1);
  }

  const node = checkNodeInstalled();
  if (!node.installed) {
    log('[X] Node.js is required. Install from: https://nodejs.org/', 'red');
    process.exit(1);
  }

  log('\n[Installing MCP Servers]\n', 'yellow');

  // Install Playwright MCP. An existing entry is left alone: it may be customized.
  log('[1/2] Playwright MCP (UI testing)', 'cyan');
  const installedBefore = listInstalledMCPs();
  if (installedBefore.includes('playwright')) {
    log('  [OK] playwright: already registered', 'green');
  } else {
    addMCPViaCLI('playwright', platform);
  }

  // Install MAIS MCP — install global wrapper first, then register
  log('\n[2/2] MAIS MCP (framework memory/health/context/state)', 'cyan');
  const registerScript = path.join(__dirname, '../../software/MaisMcp/scripts/register.js');
  try {
    const register = require(registerScript);
    register.registerMaisMcp();
  } catch (e) {
    log('  [WARN] register.js failed: ' + e.message, 'yellow');
    log('  Falling back to direct registration...', 'yellow');
    addMCPViaCLI('mais', platform);
  }

  // Final status
  log('\n[Verification]', 'yellow');
  checkMCPStatus();

  log('\n[Next Steps]', 'cyan');
  log('  1. Restart Claude Code (CLI or Desktop)', 'cyan');
  log('  2. Verify MCPs appear in Tools panel', 'cyan');
  log('  3. Test: ask Claude to open a URL with Playwright', 'cyan');
}

// Main
const args = process.argv.slice(2);
const command = args[0] || '--check';

switch (command) {
  case '--check':
  case '-c':
    const ok = checkMCPStatus();
    process.exit(ok ? 0 : 1);
    break;

  case '--install':
  case '-i':
    installMCPs();
    break;

  case '--help':
  case '-h':
    log('\nMAIS+ Framework - MCP Setup Script', 'blue');
    log('\nUsage:', 'cyan');
    log('  node mcp-setup.js --check      Check MCP status');
    log('  node mcp-setup.js --install    Install required MCPs');
    log('  node mcp-setup.js --help       Show this help');
    log('\nRequired MCPs:', 'cyan');
    log('  - playwright         UI testing and validation');
    log('  - mais               Framework memory, health, context and state');
    break;

  default:
    log(`Unknown command: ${command}`, 'red');
    log('Use --help for usage information', 'yellow');
    process.exit(1);
}
