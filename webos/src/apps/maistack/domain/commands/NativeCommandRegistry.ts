/**
 * NativeCommandRegistry — pure domain data module.
 * No I/O, no Svelte imports, no circular dependencies.
 * Defines the static list of native Claude Code slash commands.
 */

export interface NativeCommand {
  name: string;
  description: string;
}

export const NATIVE_COMMANDS: NativeCommand[] = [
  { name: 'compact', description: 'Compact conversation context to reduce token usage' },
  { name: 'clear', description: 'Clear conversation history and start fresh' },
  { name: 'help', description: 'Show available commands and usage information' },
  { name: 'config', description: 'View or modify Claude Code configuration' },
  { name: 'context', description: 'Show current context files and token usage' },
  { name: 'init', description: 'Initialize Claude Code in the current project' },
  { name: 'login', description: 'Authenticate with your Anthropic account' },
  { name: 'logout', description: 'Sign out of your Anthropic account' },
  { name: 'status', description: 'Show current session and authentication status' },
  { name: 'doctor', description: 'Diagnose and fix common Claude Code issues' },
  { name: 'permissions', description: 'Manage tool and file access permissions' },
  { name: 'terminal-setup', description: 'Configure terminal integration settings' },
  { name: 'listen', description: 'Listen for external events or webhooks' },
  { name: 'mcp', description: 'Manage Model Context Protocol servers' },
  { name: 'memory', description: 'View or edit persistent memory (CLAUDE.md)' },
  { name: 'review', description: 'Review recent changes or pull requests' },
  { name: 'cost', description: 'Show token usage and estimated costs' },
];

export function getNativeCommands(): NativeCommand[] {
  return NATIVE_COMMANDS;
}
