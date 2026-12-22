#!/usr/bin/env node
'use strict';
/**
 * MAIS+ Framework - Hooks Integration Tests
 *
 * Checks the committed settings template (every hook script exists, no retired
 * hook is installed) and that /mais_start removes retired hooks from an existing
 * settings.local.json without touching the user's own hooks.
 * Runs the same in CI and locally: it never reads the real settings.local.json.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const TEMPLATE_PATH = path.join(PROJECT_ROOT, '.claude/settings.template.json');
const CHECKER_PATH = path.join(PROJECT_ROOT, '.claude/core/scripts/setup/mais-cascade-checker.js');
const HOOK_SCRIPT_PATTERN = /(?:^|\s)(\.claude\/[^\s"']+\.(?:c|m)?js)/;

// Hooks retired from the template. An install made before must lose them on /mais_start.
const RETIRED_COMMANDS = [
  'node .claude/core/scripts/learning/pattern-extractor.js --from-session',
  'node .claude/core/scripts/memory/incremental-updater.js compact'
];
const OLD_SUBAGENT_PROMPT = 'MAIS+ Subagent Init:\n1. Read: .claude/rules/rules.md\n2. Read: .claude/CLAUDE.md\n3. Read: .claude/Memory/agentMemory.json\n7. Proceed.';
const OLD_TASK_PROMPT = 'Task done. Save learnings to memory if significant. `.claude/Memory`';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed += 1;
    process.stdout.write(`[PASS] ${message}\n`);
  } else {
    failed += 1;
    process.stdout.write(`[FAIL] ${message}\n`);
  }
}

function listCommands(hooks) {
  const commands = [];
  for (const blocks of Object.values(hooks || {})) {
    for (const block of (blocks || [])) {
      for (const entry of (block.hooks || [])) {
        if (entry.type === 'command') commands.push(entry.command);
      }
    }
  }
  return commands;
}

function listPrompts(hooks) {
  const prompts = [];
  for (const blocks of Object.values(hooks || {})) {
    for (const block of (blocks || [])) {
      for (const entry of (block.hooks || [])) {
        if (entry.type === 'prompt') prompts.push(entry.prompt);
      }
    }
  }
  return prompts;
}

// ---------------------------------------------------------------------------
// The template: every hook script exists, no retired hook
// ---------------------------------------------------------------------------

const template = JSON.parse(fs.readFileSync(TEMPLATE_PATH, 'utf8'));
const templateCommands = listCommands(template.hooks);
assert(templateCommands.length > 0, 'the settings template declares command hooks');

const missingScripts = templateCommands
  .map((command) => command.match(HOOK_SCRIPT_PATTERN))
  .filter(Boolean)
  .map((match) => match[1])
  .filter((scriptPath) => !fs.existsSync(path.join(PROJECT_ROOT, scriptPath)));
assert(missingScripts.length === 0, `every hook script in the template exists (missing: ${missingScripts.join(', ') || 'none'})`);

const retiredInTemplate = templateCommands.filter((command) => RETIRED_COMMANDS.includes(command));
assert(retiredInTemplate.length === 0, 'the template installs no retired hook');
assert(template.hooks.PreCompact === undefined, 'the template has no PreCompact hook');
assert(templateCommands.some((command) => command.includes('notification-hook.js subagent-stop')), 'SubagentStop still records finished subagents');

// ---------------------------------------------------------------------------
// /mais_start removes retired hooks from an existing install
// ---------------------------------------------------------------------------

const { applyTo, pruneRetiredHooks } = require(CHECKER_PATH);

{
  const userHook = { type: 'command', command: 'node scripts/my-own-hook.js' };
  const oldHooks = {
    SubagentStart: [{ matcher: '', hooks: [{ type: 'prompt', prompt: OLD_SUBAGENT_PROMPT }] }],
    TaskCompleted: [{ matcher: '', hooks: [{ type: 'prompt', prompt: OLD_TASK_PROMPT }, userHook] }],
    PreCompact: [{ matcher: '', hooks: [{ type: 'command', command: RETIRED_COMMANDS[0] }] }],
    SessionEnd: [{ matcher: '', hooks: [{ type: 'command', command: RETIRED_COMMANDS[1] }, { type: 'command', command: 'node .claude/core/scripts/context/tfidf-search.js --index' }] }]
  };
  const result = pruneRetiredHooks(oldHooks, PROJECT_ROOT);
  assert(result.removed.length === 4, 'pruning removes the two old prompts and the two retired scripts');
  assert(result.hooks.PreCompact === undefined && result.hooks.SubagentStart === undefined, 'an event left empty is dropped');
  assert(listCommands(result.hooks).includes(userHook.command), 'a hook the user wrote is kept');
  assert(listCommands(result.hooks).includes('node .claude/core/scripts/context/tfidf-search.js --index'), 'a framework hook whose script exists is kept');
}

{
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-hooks-'));
  try {
    const claudeDir = path.join(root, '.claude');
    fs.mkdirSync(claudeDir, { recursive: true });
    fs.copyFileSync(TEMPLATE_PATH, path.join(claudeDir, 'settings.template.json'));
    const local = JSON.parse(JSON.stringify(template));
    local.hooks.PreCompact = [{ matcher: '', hooks: [{ type: 'command', command: RETIRED_COMMANDS[0] }] }];
    local.hooks.SubagentStart = [{ matcher: '', hooks: [{ type: 'prompt', prompt: OLD_SUBAGENT_PROMPT }] }];
    fs.writeFileSync(path.join(claudeDir, 'settings.local.json'), JSON.stringify(local, null, 2));

    const instance = { warnings: [], errors: [], results: { checks: { passed: [] } }, log() {} };
    applyTo(instance, { CLAUDE_DIR: claudeDir, PROJECT_ROOT: root });
    instance.reconcileHooks();

    const reconciled = JSON.parse(fs.readFileSync(path.join(claudeDir, 'settings.local.json'), 'utf8'));
    const commands = listCommands(reconciled.hooks);
    const prompts = listPrompts(reconciled.hooks);
    // The temporary root holds no scripts, so every framework hook is pruned and then
    // re-added from the template. Retired hooks are not in the template: they stay out.
    assert(!commands.includes(RETIRED_COMMANDS[0]), 'reconcileHooks removes the retired PreCompact hook from settings.local.json');
    assert(prompts.length === 0, 'reconcileHooks removes the old SubagentStart prompt');
    assert(instance.errors.length === 0, 'reconcileHooks reports no error');
    assert(commands.includes('node .claude/core/scripts/notifications/notification-hook.js subagent-stop'), 'reconcileHooks keeps the template hooks');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

process.stdout.write(`\nSummary: passed=${passed} failed=${failed}\n`);
process.exit(failed === 0 ? 0 : 1);
