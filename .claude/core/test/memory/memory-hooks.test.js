#!/usr/bin/env node
'use strict';

/**
 * Memory hook tests.
 *
 * These run the real hook scripts the way Claude Code does (a child process,
 * JSON on stdin, JSON on stdout) against a temporary project root, and check
 * the settings template against what Claude Code accepts:
 * - context reaches the model only through hookSpecificOutput.additionalContext
 * - SessionStart and SubagentStart do not support "prompt" hooks
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const CLAUDE_DIR = path.resolve(__dirname, '../../..');
const REPO_ROOT = path.resolve(CLAUDE_DIR, '..');
const SCRIPTS_DIR = path.join(CLAUDE_DIR, 'core', 'scripts');
const CASCADE_HOOK = path.join(CLAUDE_DIR, 'core', 'context', 'cascade-hook.js');
const NOTIFICATION_HOOK = path.join(SCRIPTS_DIR, 'notifications', 'notification-hook.js');
const TEMPLATE_PATH = path.join(CLAUDE_DIR, 'settings.template.json');
const memoryUtils = require(path.join(SCRIPTS_DIR, 'operativa/memory-utils'));
const memoryWriters = require(path.join(SCRIPTS_DIR, 'operativa/memory-writers'));
const normalizers = require(path.join(SCRIPTS_DIR, 'shared/memory-normalizers'));
const { DIGEST_LIMITS } = require(path.join(CLAUDE_DIR, 'core', 'context', 'memory-digest.js'));

const EVENTS_WITHOUT_PROMPT_HOOKS = ['SessionStart', 'SubagentStart'];

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed += 1;
    process.stdout.write(`[PASS] ${message}\n`);
    return;
  }
  failed += 1;
  process.stdout.write(`[FAIL] ${message}\n`);
}

function makeRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-memory-hooks-'));
  fs.mkdirSync(path.join(root, '.claude', 'Memory'), { recursive: true });
  return root;
}

function removeRoot(root) {
  fs.rmSync(root, { recursive: true, force: true });
}

function runHook(root, hookPath, args, stdinData) {
  const env = { ...process.env, FRAMEWORK_ROOT: root };
  delete env.CLAUDE_PROJECT_DIR;
  try {
    const stdout = execFileSync(process.execPath, [hookPath, ...args], {
      env,
      cwd: REPO_ROOT,
      input: JSON.stringify(stdinData || {}),
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout: 20000
    });
    return { exitCode: 0, stdout };
  } catch (error) {
    const stdout = typeof error.stdout === 'string' ? error.stdout : '';
    return { exitCode: error.status, stdout };
  }
}

function parseHookOutput(stdout) {
  try {
    return JSON.parse(stdout);
  } catch (_error) {
    return null;
  }
}

function longDetails(label) {
  return `Decision: ${label} must go through the canonical writer because raw file writes skip the quality gate in this project.`;
}

// ---------------------------------------------------------------------------
// cascade-hook prints what Claude Code accepts, with the memory digest
// ---------------------------------------------------------------------------

{
  const root = makeRoot();
  try {
    const negative = memoryWriters.writeMaisMemory(root, 'negative', longDetails('the xylograph step'), 'writing by hand', 'Use the writer CLI', {}, 'technical');
    const knowledge = memoryWriters.writeFrameworkMemory(root, longDetails('the framework fact'), 'hook test', 'inject through the digest', {});

    const session = runHook(root, CASCADE_HOOK, ['session_start'], { hook_event_name: 'SessionStart', source: 'startup' });
    const sessionOutput = parseHookOutput(session.stdout);
    assert(session.exitCode === 0 && sessionOutput !== null, 'SessionStart hook exits 0 and prints one JSON document');
    const sessionSpecific = sessionOutput ? sessionOutput.hookSpecificOutput : null;
    assert(Boolean(sessionSpecific) && sessionSpecific.hookEventName === 'SessionStart', 'SessionStart output names its event inside hookSpecificOutput');
    const sessionContext = sessionSpecific ? String(sessionSpecific.additionalContext || '') : '';
    assert(sessionContext.includes(negative.pattern_id), 'SessionStart context carries stored maisMemory patterns');
    assert(sessionContext.includes(knowledge.entry_id), 'SessionStart context carries stored framework knowledge');
    const readList = sessionContext.split('MAIS+ Navigation Map')[0];
    assert(!/Memory\/(agent|framework|mais)Memory\.json/.test(readList),
      'the SessionStart read list no longer includes the three memory JSON files');

    const subagent = runHook(root, CASCADE_HOOK, ['tool_call:Task'], { hook_event_name: 'SubagentStart', agent_type: 'mais_back_one' });
    const subagentOutput = parseHookOutput(subagent.stdout);
    const subagentSpecific = subagentOutput ? subagentOutput.hookSpecificOutput : null;
    assert(Boolean(subagentSpecific) && subagentSpecific.hookEventName === 'SubagentStart', 'SubagentStart output names its event inside hookSpecificOutput');
    const subagentContext = subagentSpecific ? String(subagentSpecific.additionalContext || '') : '';
    assert(subagentContext.includes(negative.pattern_id), 'SubagentStart context carries stored maisMemory patterns');
  } catch (error) {
    assert(false, `cascade hook tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

{
  const root = makeRoot();
  try {
    const empty = runHook(root, CASCADE_HOOK, ['session_start'], {});
    const emptyOutput = parseHookOutput(empty.stdout);
    assert(empty.exitCode === 0 && Boolean(emptyOutput && emptyOutput.hookSpecificOutput), 'SessionStart hook works with no memory files');
    assert(!String(emptyOutput.hookSpecificOutput.additionalContext).includes('Memory digest'), 'no digest is injected when nothing is stored');

    fs.writeFileSync(path.join(root, '.claude', 'Memory', 'maisMemory.json'), '{ not json', 'utf8');
    const corrupt = runHook(root, CASCADE_HOOK, ['session_start'], {});
    const corruptOutput = parseHookOutput(corrupt.stdout);
    assert(corrupt.exitCode === 0 && Boolean(corruptOutput && corruptOutput.hookSpecificOutput), 'SessionStart hook survives a corrupt memory file');
  } catch (error) {
    assert(false, `cascade hook edge tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

{
  const root = makeRoot();
  try {
    const identity = memoryWriters.writeMaisMemory(root, 'positive', longDetails('the identity rule'), 'identity', 'always apply the identity rule', {}, 'identity');
    for (let index = 1; index <= 40; index += 1) {
      memoryWriters.writeMaisMemory(root, 'negative', longDetails(`bulk pattern number ${index}`), `trigger-${index}`, `bulk rule number ${index};`, {}, 'technical');
    }
    const session = runHook(root, CASCADE_HOOK, ['tool_call:Task'], {});
    const context = String(parseHookOutput(session.stdout).hookSpecificOutput.additionalContext);
    const digest = context.slice(context.indexOf('**MAIS+ Memory digest**'));
    assert(digest.length <= DIGEST_LIMITS.maxChars + 2, 'the digest stays under its size limit with a full memory');
    assert(digest.includes(identity.pattern_id), 'the digest always includes identity patterns');
    assert(digest.includes('bulk rule number 40;') && !digest.includes('bulk rule number 1;'), 'the digest prefers the newest patterns');
    assert(digest.includes('trigger-40 -> bulk rule number 40;'), 'the digest shows each lesson as trigger -> rule');
  } catch (error) {
    assert(false, `digest bound tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

{
  const root = makeRoot();
  try {
    const { buildMemoryDigest } = require(path.join(CLAUDE_DIR, 'core', 'context', 'memory-digest.js'));
    const identityIds = [];
    for (let index = 1; index <= 14; index += 1) {
      const written = memoryWriters.writeMaisMemory(root, 'positive', longDetails(`identity rule number ${index} with enough text to fill its digest line completely`), `identity-${index}`, `always apply identity rule ${index}`, {}, 'identity');
      identityIds.push(written.pattern_id);
    }
    const language = memoryWriters.writeMaisMemory(root, 'positive', longDetails('the language preference'), 'language', 'answer in the stored language', {}, 'language');
    const technical = memoryWriters.writeMaisMemory(root, 'negative', longDetails('a technical mistake'), 'technical', 'avoid it', {}, 'technical');
    const digest = buildMemoryDigest(root);
    const missingIdentity = identityIds.filter((id) => !digest.includes(`[${id}]`));
    assert(missingIdentity.length === 0, 'the digest keeps every identity pattern when they exceed the budget');
    assert(digest.includes(`[${language.pattern_id}]`), 'the digest keeps language patterns when identity fills the budget');
    assert(!digest.includes(`[${technical.pattern_id}]`), 'non-protected patterns give way when protected ones use the budget');
    assert(digest.includes('mais_memory_search'), 'the digest keeps its search hint when the budget is used up');
  } catch (error) {
    assert(false, `protected digest tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

// ---------------------------------------------------------------------------
// SubagentStop records what the subagent did, from the fields it really sends
// ---------------------------------------------------------------------------

{
  const root = makeRoot();
  try {
    const stopData = {
      hook_event_name: 'SubagentStop',
      session_id: 'hook-test',
      agent_id: 'agent-123',
      agent_type: 'mais_backend',
      last_assistant_message: 'Added the health endpoint and its test.\nTwo files changed and the suite passes.'
    };
    const stop = runHook(root, NOTIFICATION_HOOK, ['subagent-stop'], stopData);
    assert(stop.exitCode === 0, 'SubagentStop hook exits 0');
    const memory = memoryUtils.loadMemory(root, '.claude/Memory/agentMemory.json');
    const entries = normalizers.listAgentMemoryEntries(memory);
    const entry = entries.find((candidate) => candidate.metrics.agent_id === 'agent-123');
    assert(Boolean(entry), 'SubagentStop writes one agentMemory entry');
    assert(Boolean(entry) && /^MB-\d{6}$/.test(entry.id), 'the entry gets an MB- id from the shared writer');
    assert(Boolean(entry) && entry.agent === 'mais_backend', 'the entry keeps the agent type as the agent name');
    assert(Boolean(entry) && entry.scope === 'added-the-health-endpoint-and-its-test.', 'the entry scope is the first line of the closing message');
    assert(Boolean(entry) && entry.notes.includes('Two files changed'), 'the entry notes keep the closing message');
    assert(Boolean(entry) && entry.metrics.duration_sec === undefined, 'the entry does not invent a duration');

    const again = runHook(root, NOTIFICATION_HOOK, ['subagent-stop'], stopData);
    const afterRepeat = normalizers.listAgentMemoryEntries(memoryUtils.loadMemory(root, '.claude/Memory/agentMemory.json'));
    assert(again.exitCode === 0 && afterRepeat.length === entries.length, 'a repeated SubagentStop for the same agent is not stored twice');
    assert(again.stdout.trim() === '', 'the SubagentStop hook writes nothing to stdout');

    for (let index = 0; index < 40; index += 1) {
      runHook(root, NOTIFICATION_HOOK, ['subagent-stop'], { ...stopData, agent_id: `agent-bulk-${index}` });
    }
    const bulk = normalizers.listAgentMemoryEntries(memoryUtils.loadMemory(root, '.claude/Memory/agentMemory.json'));
    const archive = memoryUtils.loadMemory(root, '.claude/Memory/agentMemoryLD.json');
    assert(bulk.length < memoryUtils.CONFIG.maxEntries && Boolean(archive), 'SubagentStop entries are compacted into the archive like any other');

    const taskData = { hook_event_name: 'TaskCompleted', task_subject: 'Ship it', task_description: 'Decision: always run the suite because it catches regressions in this project.' };
    runHook(root, NOTIFICATION_HOOK, ['task-completed'], taskData);
    const knowledge = memoryUtils.loadMemory(root, '.claude/Memory/frameworkMemory.json');
    assert(knowledge === null, 'TaskCompleted writes nothing to frameworkMemory');
  } catch (error) {
    assert(false, `subagent-stop tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

// ---------------------------------------------------------------------------
// The settings template only declares hooks Claude Code can run
// ---------------------------------------------------------------------------

{
  try {
    const template = JSON.parse(fs.readFileSync(TEMPLATE_PATH, 'utf8'));
    const hooks = template.hooks || {};
    for (const eventName of EVENTS_WITHOUT_PROMPT_HOOKS) {
      const blocks = hooks[eventName] || [];
      const entries = blocks.flatMap((block) => block.hooks || []);
      const promptEntries = entries.filter((entry) => entry.type === 'prompt');
      assert(promptEntries.length === 0, `${eventName} declares no prompt hooks (the event does not support them)`);
    }
    const allEntries = Object.values(hooks).flatMap((blocks) => blocks.flatMap((block) => block.hooks || []));
    const memoryReadPrompts = allEntries.filter((entry) => entry.type === 'prompt' && /Memory/.test(entry.prompt || ''));
    assert(memoryReadPrompts.length === 0, 'no prompt hook is used to make the model read or save memory');

    const missingScripts = [];
    for (const entry of allEntries) {
      if (entry.type !== 'command') continue;
      const match = /^node (\S+\.js)/.exec(entry.command || '');
      if (!match) continue;
      const scriptPath = path.join(REPO_ROOT, match[1]);
      if (!fs.existsSync(scriptPath)) missingScripts.push(match[1]);
    }
    assert(missingScripts.length === 0, `every hook command in the template points to a script that exists${missingScripts.length ? `: ${missingScripts.join(', ')}` : ''}`);
  } catch (error) {
    assert(false, `settings template tests threw: ${error.message}`);
  }
}

process.stdout.write(`\nSummary: passed=${passed} failed=${failed}\n`);
process.exit(failed === 0 ? 0 : 1);
