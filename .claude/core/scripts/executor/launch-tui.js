#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ TUI Launcher - Cross-platform
 * Opens TUI Dashboard in new terminal window (default) or inline mode
 *
 * Usage:
 *   node launch-tui.js          # New window
 *   MAIS_TUI_INLINE=1 node launch-tui.js  # Inline mode
 *   /tui                        # Via command
 */

const { spawn, exec } = require('child_process');
const path = require('path');
const os = require('os');

// Configuration
const TUI_SCRIPT = path.join(__dirname, 'tui-dashboard.js');
const INLINE_MODE = process.env.MAIS_TUI_INLINE === '1';

// Platform detection
const platform = process.platform; // 'win32' | 'darwin' | 'linux'
const isWindows = platform === 'win32';
const isMac = platform === 'darwin';
const isLinux = platform === 'linux';

/**
 * @owner mais_ops_docs_one
 * Launch TUI in new window (detached)
 */
function launchDetached() {
  const nodeCmd = process.execPath || 'node';
  const args = [TUI_SCRIPT];

  let command;
  let detached = true;

  if (isWindows) {
    // Windows: PowerShell - escape paths with spaces properly
    const escapedNode = nodeCmd.replace(/'/g, "''");
    const escapedScript = TUI_SCRIPT.replace(/'/g, "''");
    const psCmd = `& '${escapedNode}' '${escapedScript}'`;

    exec(`powershell -NoExit -Command "${psCmd}"`, (err) => {
      if (err) {
        console.error('Failed to launch TUI:', err.message);
        process.exit(1);
      }
    });
    return;
  }

  if (isMac) {
    // macOS: osascript to open Terminal.app
    const script = `tell application "Terminal" to do script "${nodeCmd} '${TUI_SCRIPT}'"`;
    exec(`osascript -e '${script}'`, (err) => {
      if (err) {
        console.error('Failed to launch TUI:', err.message);
        process.exit(1);
      }
    });
    return;
  }

  if (isLinux) {
    // Linux: try common terminals (comprehensive list)
    const terminals = [
      // Debian/Ubuntu alternatives system
      { cmd: 'x-terminal-emulator', args: ['-e', `${nodeCmd} ${TUI_SCRIPT}`] },
      // GNOME
      { cmd: 'gnome-terminal', args: ['--', nodeCmd, TUI_SCRIPT] },
      // KDE
      { cmd: 'konsole', args: ['-e', `${nodeCmd} ${TUI_SCRIPT}`] },
      // XFCE
      { cmd: 'xfce4-terminal', args: ['-e', `${nodeCmd} ${TUI_SCRIPT}`] },
      // Modern terminals
      { cmd: 'alacritty', args: ['-e', nodeCmd, TUI_SCRIPT] },
      { cmd: 'kitty', args: [nodeCmd, TUI_SCRIPT] },
      { cmd: 'wezterm', args: ['start', '--', nodeCmd, TUI_SCRIPT] },
      { cmd: 'foot', args: [nodeCmd, TUI_SCRIPT] },
      // Traditional
      { cmd: 'xterm', args: ['-e', `${nodeCmd} ${TUI_SCRIPT}`] },
      { cmd: 'terminator', args: ['-e', `${nodeCmd} ${TUI_SCRIPT}`] },
      { cmd: 'urxvt', args: ['-e', nodeCmd, TUI_SCRIPT] },
      { cmd: 'st', args: ['-e', nodeCmd, TUI_SCRIPT] },
      // Tilix
      { cmd: 'tilix', args: ['-e', `${nodeCmd} ${TUI_SCRIPT}`] },
      // Mate
      { cmd: 'mate-terminal', args: ['-e', `${nodeCmd} ${TUI_SCRIPT}`] }
    ];

    // Try each terminal
    let terminalIndex = 0;
    function tryNextTerminal() {
      if (terminalIndex >= terminals.length) {
        console.error('Error: No suitable terminal emulator found');
        console.error('Try inline mode: MAIS_TUI_INLINE=1 /tui');
        process.exit(1);
        return;
      }

      const term = terminals[terminalIndex];
      const proc = spawn(term.cmd, term.args, {
        detached: true,
        stdio: 'ignore'
      });

      proc.on('error', () => {
        terminalIndex++;
        tryNextTerminal();
      });

      proc.unref();
    }

    tryNextTerminal();
    return;
  }

  console.error(`Platform ${platform} not supported for detached mode`);
  console.error('Try inline mode: MAIS_TUI_INLINE=1 /tui');
  process.exit(1);
}

/**
 * @owner mais_ops_docs_one
 * Launch TUI inline (blocks current terminal)
 */
function launchInline() {
  const proc = spawn(process.execPath || 'node', [TUI_SCRIPT, '--inline'], {
    stdio: 'inherit'
  });

  proc.on('exit', (code) => {
    process.exit(code || 0);
  });
}

// Main
if (INLINE_MODE) {
  launchInline();
} else {
  launchDetached();
}
