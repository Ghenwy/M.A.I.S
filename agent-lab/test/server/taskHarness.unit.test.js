/**
 * Unit tests: task-harness sandbox run options (what a scenario run may see).
 */

import { describe, expect, it } from 'vitest';
import { sandboxRunOptions } from '../../task-harness.js';

function optionsFor(env) {
  return sandboxRunOptions({
    agentName: 'mais_backend',
    taskPrompt: 'Fix it.',
    sandboxDir: '/tmp/mais-rsi-test',
    timeoutMs: 300000,
    claudeBin: '/usr/local/bin/claude',
    env
  });
}

describe('sandboxRunOptions', () => {
  it('should give the agent file tools and a shell, as the only tools in the session, all allowed', () => {
    const options = optionsFor({});

    expect(options.tools).toEqual(['Read', 'Edit', 'Write', 'Glob', 'Grep', 'Bash']);
    expect(options.allowedTools).toEqual(['Read', 'Edit', 'Write', 'Glob', 'Grep', 'Bash']);
  });

  it('should run the shell only inside the OS sandbox, with no network and no prompts', () => {
    const options = optionsFor({});

    expect(options.settings.sandbox).toEqual({
      enabled: true,
      failIfUnavailable: true,
      allowUnsandboxedCommands: false,
      autoAllowBashIfSandboxed: true,
      network: { allowedDomains: [] }
    });
    expect(options.permissionPrompts).toBe('none');
  });

  it('should load project settings only and no MCP server', () => {
    const options = optionsFor({});

    expect(options.settingSources).toEqual(['project']);
    expect(options.strictMcpConfig).toBe(true);
  });

  it('should turn off auto memory and claude.ai connectors and drop CLAUDECODE', () => {
    const options = optionsFor({ CLAUDECODE: '1', PATH: '/usr/bin', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '0' });

    expect(options.env).toEqual({ PATH: '/usr/bin', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1', ENABLE_CLAUDEAI_MCP_SERVERS: 'false' });
  });

  it('should run as the agent in the sandbox with the spending cap from the environment', () => {
    const options = optionsFor({ AGENT_LAB_MAX_BUDGET_USD: '0.5' });

    expect(options.agent).toBe('mais_backend');
    expect(options.cwd).toBe('/tmp/mais-rsi-test');
    expect(options.permissionMode).toBe('acceptEdits');
    expect(options.maxBudgetUsd).toBe(0.5);
  });
});
