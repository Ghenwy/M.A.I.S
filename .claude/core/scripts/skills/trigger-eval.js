#!/usr/bin/env node
'use strict';

/**
 * @owner mais_tech_excell
 * trigger-eval.js — Evaluates whether Claude correctly triggers a skill
 * for a given query using `claude -p` with stream-json output.
 *
 * Usage: node trigger-eval.js --skill <name> [--query <text>] [--timeout <ms>]
 *        node trigger-eval.js --skill mais-prod-ready --eval-file path/to/trigger-eval.json
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const TIMEOUT_MS = parseInt(process.env.TRIGGER_EVAL_TIMEOUT || '45000', 10);
const PROJECT_ROOT = path.resolve(__dirname, '../../../../');

function parseArgs() {
  const args = process.argv.slice(2);
  const result = { timeout: TIMEOUT_MS };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--skill' && args[i + 1]) result.skill = args[++i];
    else if (args[i] === '--query' && args[i + 1]) result.query = args[++i];
    else if (args[i] === '--eval-file' && args[i + 1]) result.evalFile = args[++i];
    else if (args[i] === '--timeout' && args[i + 1]) result.timeout = parseInt(args[++i], 10);
    else if (args[i] === '--json') result.json = true;
  }
  return result;
}

function runClaudeQuery(query, timeoutMs) {
  return new Promise((resolve) => {
    const env = { ...process.env };
    delete env.CLAUDECODE;

    const proc = spawn('claude', [
      '-p', query,
      '--output-format', 'stream-json',
      '--verbose',
      '--max-turns', '1'
    ], {
      cwd: PROJECT_ROOT,
      env,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';
    let resolved = false;

    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        proc.kill('SIGTERM');
        resolve({ triggered: null, skillName: null, toolName: null, error: 'TIMEOUT', stdout, stderr });
      }
    }, timeoutMs);

    proc.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    proc.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

    proc.on('close', () => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timer);
      resolve(parseStreamOutput(stdout));
    });

    proc.on('error', (err) => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timer);
      resolve({ triggered: null, skillName: null, toolName: null, error: err.message, stdout, stderr });
    });
  });
}

function parseStreamOutput(raw) {
  const lines = raw.split('\n').filter(Boolean);
  let skillTriggered = false;
  let detectedSkill = null;
  let firstToolName = null;

  for (const line of lines) {
    let event;
    try { event = JSON.parse(line); } catch { continue; }

    // Claude Code CLI stream-json format:
    // {"type":"assistant","message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"name"}}]}}
    if (event.type === 'assistant' && event.message && Array.isArray(event.message.content)) {
      for (const block of event.message.content) {
        if (block.type === 'tool_use') {
          if (!firstToolName) firstToolName = block.name;
          if (block.name === 'Skill') {
            skillTriggered = true;
            if (block.input && block.input.skill) {
              detectedSkill = block.input.skill;
            }
          }
        }
      }
    }

    // Also handle result events that confirm tool execution
    // {"type":"result","subtype":"tool_result","tool_use_id":"...","name":"Skill"}
    if (event.type === 'result' && event.subtype === 'tool_result' && event.name === 'Skill') {
      skillTriggered = true;
    }
  }

  // Fallback: scan full output for Skill tool call pattern
  if (!detectedSkill && skillTriggered) {
    const fullMatch = raw.match(/"name"\s*:\s*"Skill"[\s\S]*?"skill"\s*:\s*"([^"]+)"/);
    if (fullMatch) detectedSkill = fullMatch[1];
  }

  return {
    triggered: skillTriggered,
    skillName: detectedSkill,
    toolName: firstToolName,
    error: null
  };
}

function evaluateResult(result, skillName, shouldTrigger) {
  if (result.error) {
    return { pass: false, reason: `Error: ${result.error}` };
  }

  if (shouldTrigger) {
    if (!result.triggered) {
      return { pass: false, reason: `Expected Skill tool but got: ${result.toolName || 'no tool'}` };
    }
    // Check if the correct skill was triggered
    if (result.skillName && result.skillName !== skillName) {
      return { pass: false, reason: `Wrong skill: expected '${skillName}' but got '${result.skillName}'` };
    }
    return { pass: true, reason: 'Correctly triggered' };
  } else {
    // should_trigger=false: pass if Skill was NOT called, OR if a different skill was called
    if (!result.triggered) {
      return { pass: true, reason: 'Correctly did not trigger Skill' };
    }
    if (result.skillName === skillName) {
      return { pass: false, reason: `Incorrectly triggered '${skillName}' (false positive)` };
    }
    return { pass: true, reason: `Triggered different skill '${result.skillName}' (acceptable)` };
  }
}

async function runSingleQuery(skill, query, shouldTrigger, timeout) {
  const start = Date.now();
  const result = await runClaudeQuery(query, timeout);
  const elapsed = Date.now() - start;
  const evaluation = evaluateResult(result, skill, shouldTrigger);

  return {
    query: query.substring(0, 120) + (query.length > 120 ? '...' : ''),
    should_trigger: shouldTrigger,
    actual_triggered: result.triggered,
    actual_skill: result.skillName,
    first_tool: result.toolName,
    pass: evaluation.pass,
    reason: evaluation.reason,
    elapsed_ms: elapsed,
    error: result.error
  };
}

async function main() {
  const opts = parseArgs();
  if (!opts.skill) {
    console.error('Usage: node trigger-eval.js --skill <name> [--query <text>] [--eval-file <path>]');
    process.exit(1);
  }

  let queries = [];

  if (opts.query) {
    queries.push({ query: opts.query, should_trigger: true });
  } else if (opts.evalFile) {
    queries = JSON.parse(fs.readFileSync(opts.evalFile, 'utf8'));
  } else {
    // Default: look for evals in skill directory
    const evalPath = path.join(PROJECT_ROOT, '.claude/skills', opts.skill, 'evals/trigger-eval.json');
    if (!fs.existsSync(evalPath)) {
      console.error(`No eval file found at: ${evalPath}`);
      process.exit(1);
    }
    queries = JSON.parse(fs.readFileSync(evalPath, 'utf8'));
  }

  console.error(`[trigger-eval] Skill: ${opts.skill} | Queries: ${queries.length} | Timeout: ${opts.timeout}ms`);

  const results = [];
  for (let i = 0; i < queries.length; i++) {
    const q = queries[i];
    console.error(`  [${i + 1}/${queries.length}] ${q.should_trigger ? 'TRUE ' : 'FALSE'} "${q.query.substring(0, 60)}..."`);
    const r = await runSingleQuery(opts.skill, q.query, q.should_trigger, opts.timeout);
    results.push(r);
    console.error(`    -> ${r.pass ? 'PASS' : 'FAIL'} (${r.elapsed_ms}ms) ${r.reason}`);
  }

  const passed = results.filter(r => r.pass).length;
  const total = results.length;
  const rate = total > 0 ? Math.round((passed / total) * 100) : 0;

  const report = {
    skill: opts.skill,
    timestamp: new Date().toISOString(),
    total: total,
    passed: passed,
    failed: total - passed,
    pass_rate: rate,
    grade: rate >= 80 ? 'GREEN' : rate >= 50 ? 'YELLOW' : 'RED',
    results: results
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n${report.grade} ${opts.skill}: ${passed}/${total} (${rate}%)`);
    const failures = results.filter(r => !r.pass);
    if (failures.length > 0) {
      console.log('\nFailures:');
      for (const f of failures) {
        console.log(`  [${f.should_trigger ? 'TRUE' : 'FALSE'}] ${f.reason}`);
        console.log(`    Query: ${f.query}`);
      }
    }
  }

  // Write report to temp
  const reportDir = path.join(PROJECT_ROOT, '.claude/Framework/temp');
  if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });
  const reportPath = path.join(reportDir, `trigger-eval-${opts.skill}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.error(`\nReport: ${reportPath}`);

  process.exit(report.grade === 'RED' ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal:', err.message);
  process.exit(2);
});
