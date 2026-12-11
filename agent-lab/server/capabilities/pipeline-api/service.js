import { spawn } from 'child_process';
import { resolve } from 'path';
import { appendHistory, loadPipelineHistory, persistPipelineRun } from '../history-repository/service.js';
import { collectStreamResult, resolveBudgetUsd, spawnClaudeStream } from '../../../claude-runner.js';

function runBenchmarkJson(runtime, agent) {
  return new Promise((resolve, reject) => {
    const child = spawn('node', ['benchmark-runner.js', '--agent', agent, '--output', 'json'], {
      cwd: runtime.appRoot,
      env: runtime.cleanEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(stderr.trim() || `benchmark-runner exited with code ${code}`));
        return;
      }

      try {
        resolve(JSON.parse(stdout));
      } catch (error) {
        reject(error);
      }
    });
  });
}

/**
 * A benchmark row only counts when the agent really answered the task.
 * DOC_ONLY rows mean the harness failed (no claude binary, not signed in, timeout).
 */
function isRealRun(result) {
  return Boolean(result) && result.mode === 'REAL';
}

function describeHarnessFailure(result) {
  if (!result) return 'no benchmark result';
  return result.harness_error || `benchmark mode is ${result.mode}`;
}

function abortPipeline(eventsGateway, terminalGateway, agent, loop, reason) {
  terminalGateway.broadcastTerminal(`[PIPELINE] ABORT: ${reason} — cannot proceed\r\n`);
  eventsGateway.broadcastSSE({
    type: 'pipeline:done',
    data: { agent, baselineScore: 0, finalScore: 0, delta: 0, loops: loop, status: 'NO_IMPROVEMENT', reason },
    timestamp: new Date().toISOString(),
  });
}

function restoreAgent(runtime, terminalGateway, agentFilePath, agentBackup, why) {
  if (agentBackup === null) return;
  terminalGateway.broadcastTerminal(`[PIPELINE:4] ${why} — reverting agent to pre-RSI state\r\n`);
  try {
    runtime.writeTextFile(agentFilePath, agentBackup);
    terminalGateway.broadcastTerminal('[PIPELINE:4] Agent reverted OK\r\n');
  } catch (error) {
    terminalGateway.broadcastTerminal(`[PIPELINE:4] ERROR: could not revert agent — ${error.message}\r\n`);
  }
}

export function getPipelineHistory() {
  return loadPipelineHistory();
}

export async function runPipeline(runtime, eventsGateway, terminalGateway, agent) {
  const MAX_LOOPS = 3;
  let loop = 0;
  let baselineScore = null;

  terminalGateway.broadcastTerminal(`\r\n[PIPELINE] Starting 5-step pipeline for ${agent}\r\n`);
  eventsGateway.broadcastSSE({ type: 'pipeline:start', data: { agent }, timestamp: new Date().toISOString() });

  while (loop < MAX_LOOPS) {
    loop += 1;
    terminalGateway.broadcastTerminal(`\r\n[PIPELINE] Loop ${loop}/${MAX_LOOPS}\r\n`);

    terminalGateway.broadcastTerminal('\r\n[PIPELINE:1] ANALYZE — running real benchmark...\r\n');
    eventsGateway.broadcastSSE({ type: 'pipeline:step', data: { step: 1, name: 'ANALYZE', loop }, timestamp: new Date().toISOString() });

    let analyzeResult = null;
    try {
      const parsed = await runBenchmarkJson(runtime, agent);
      analyzeResult = parsed.agents && parsed.agents[0];
      if (baselineScore === null) baselineScore = analyzeResult?.task_score ?? 0;
      terminalGateway.broadcastTerminal(`[PIPELINE:1] task_score=${analyzeResult?.task_score} doc_score=${analyzeResult?.doc_score} elapsed=${analyzeResult?.task_evidence?.elapsed_ms}ms\r\n`);
      eventsGateway.broadcastSSE({ type: 'pipeline:analyze', data: { agent, result: analyzeResult }, timestamp: new Date().toISOString() });
      if (isRealRun(analyzeResult)) {
        appendHistory({
          agents: [
            {
              agent: analyzeResult.agent ?? agent,
              tier: analyzeResult.tier ?? 'unknown',
              sc: 0,
              cq: 0,
              td: 0,
              total: analyzeResult.task_score ?? 0,
              phase: 'pre-rsi',
              loop,
            },
          ],
        });
      }
    } catch (error) {
      terminalGateway.broadcastTerminal(`[PIPELINE:1] ERROR: benchmark failed — ${error.message}\r\n`);
    }

    if (!isRealRun(analyzeResult)) {
      // A harness failure says nothing about the agent: never diagnose or patch on it.
      abortPipeline(eventsGateway, terminalGateway, agent, loop, describeHarnessFailure(analyzeResult));
      return;
    }

    terminalGateway.broadcastTerminal('\r\n[PIPELINE:2] DIAGNOSE — root cause analysis...\r\n');
    eventsGateway.broadcastSSE({ type: 'pipeline:step', data: { step: 2, name: 'DIAGNOSE', loop }, timestamp: new Date().toISOString() });

    const missed = analyzeResult?.task_evidence?.patterns_missed ?? [];
    const antiFound = analyzeResult?.task_evidence?.anti_found ?? [];
    const evidence = analyzeResult?.task_evidence?.evidence ?? '';
    const diagnosis = {
      agent,
      patterns_missed: missed,
      anti_found: antiFound,
      evidence_preview: evidence.slice(0, 500),
      root_causes: missed.map((pattern) => `Pattern "${pattern}" not produced — agent .md may lack explicit instruction or example for this pattern`),
    };
    terminalGateway.broadcastTerminal(`[PIPELINE:2] missed=${missed.length} patterns, anti=${antiFound.length}\r\n`);
    eventsGateway.broadcastSSE({ type: 'pipeline:diagnose', data: { agent, diagnosis }, timestamp: new Date().toISOString() });

    terminalGateway.broadcastTerminal('\r\n[PIPELINE:3] RSI — patching agent based on diagnosis...\r\n');
    eventsGateway.broadcastSSE({ type: 'pipeline:step', data: { step: 3, name: 'RSI', loop }, timestamp: new Date().toISOString() });

    const agentFilePath = resolve(runtime.projectRoot, '.claude', 'agents', `${agent}.md`);
    let agentBackup = null;
    try {
      if (runtime.existsSync(agentFilePath)) {
        agentBackup = runtime.readTextFile(agentFilePath);
        terminalGateway.broadcastTerminal(`[PIPELINE:3] Agent backup saved (${agentBackup.length} chars)\r\n`);
      }
    } catch {
      // non-fatal
    }

    if (missed.length > 0 || antiFound.length > 0) {
      const pipelinePromptPath = resolve(runtime.promptsDir, 'rsi-pipeline-prompt.md');
      const fallbackPromptPath = resolve(runtime.promptsDir, 'rsi-prompt.md');
      const rawTemplate =
        runtime.readTextFile(pipelinePromptPath) ??
        runtime.readTextFile(fallbackPromptPath) ??
        'Run RSI cycle.';
      const promptTemplate = rawTemplate.replace(/\{target_agent\}/g, agent);
      const fullPrompt = promptTemplate + JSON.stringify({
        target_agent: agent,
        patterns_missed: missed,
        anti_found: antiFound,
        evidence: evidence.slice(0, 1200),
      });

      const child = spawnClaudeStream({
        claudeBin: runtime.claudeBin,
        prompt: fullPrompt,
        allowedTools: ['Read', 'Edit', 'Write', 'Bash'],
        cwd: runtime.projectRoot,
        env: runtime.cleanEnv,
        maxBudgetUsd: resolveBudgetUsd(runtime.cleanEnv),
      });
      const patchOutcomePromise = collectStreamResult(child);
      eventsGateway.streamToTerminalAndParseIter(child, false);
      const patchOutcome = await patchOutcomePromise;

      if (!patchOutcome.ok) {
        // The patch step itself failed: whatever it left behind is not a measured patch.
        restoreAgent(runtime, terminalGateway, agentFilePath, agentBackup, `PATCH STEP FAILED: ${patchOutcome.failure}`);
        abortPipeline(eventsGateway, terminalGateway, agent, loop, `patch step did not complete: ${patchOutcome.failure}`);
        return;
      }
    } else {
      terminalGateway.broadcastTerminal('[PIPELINE:3] No patterns missed — skipping RSI patch\r\n');
    }

    terminalGateway.broadcastTerminal('\r\n[PIPELINE:4] RE-EVAL — same benchmark suite...\r\n');
    eventsGateway.broadcastSSE({ type: 'pipeline:step', data: { step: 4, name: 'RE-EVAL', loop }, timestamp: new Date().toISOString() });

    let reEvalResult = null;
    try {
      const parsedRe = await runBenchmarkJson(runtime, agent);
      reEvalResult = parsedRe.agents && parsedRe.agents[0];
      terminalGateway.broadcastTerminal(`[PIPELINE:4] re-eval task_score=${reEvalResult?.task_score}\r\n`);
      eventsGateway.broadcastSSE({ type: 'pipeline:reeval', data: { agent, result: reEvalResult }, timestamp: new Date().toISOString() });

      const reEvalScore = reEvalResult?.task_score ?? 0;
      const analyzeScore = analyzeResult?.task_score ?? 0;
      if (isRealRun(reEvalResult) && reEvalScore < analyzeScore) {
        restoreAgent(runtime, terminalGateway, agentFilePath, agentBackup, `REGRESSION: ${analyzeScore} -> ${reEvalScore}`);
      }

      if (isRealRun(reEvalResult)) {
        appendHistory({
          agents: [
            {
              agent: reEvalResult.agent ?? agent,
              tier: reEvalResult.tier ?? 'unknown',
              sc: 0,
              cq: 0,
              td: 0,
              total: reEvalResult.task_score ?? 0,
              phase: 'post-rsi',
              loop,
            },
          ],
        });
      }
    } catch (error) {
      terminalGateway.broadcastTerminal(`[PIPELINE:4] WARN: re-eval failed — ${error.message}\r\n`);
    }

    if (!isRealRun(reEvalResult)) {
      // The patch could not be verified: an unverified patch is not kept.
      const reason = describeHarnessFailure(reEvalResult);
      restoreAgent(runtime, terminalGateway, agentFilePath, agentBackup, `UNVERIFIED PATCH (${reason})`);
      abortPipeline(eventsGateway, terminalGateway, agent, loop, `re-eval unavailable: ${reason}`);
      return;
    }

    terminalGateway.broadcastTerminal('\r\n[PIPELINE:5] GATE — evaluating improvement...\r\n');
    eventsGateway.broadcastSSE({ type: 'pipeline:step', data: { step: 5, name: 'GATE', loop }, timestamp: new Date().toISOString() });

    const scoreBefore = analyzeResult?.task_score ?? 0;
    const scoreAfter = reEvalResult?.task_score ?? 0;
    const delta = scoreAfter - scoreBefore;
    const newAnti = (reEvalResult?.task_evidence?.anti_found ?? []).length;
    const degradedBelowBaseline = scoreAfter < (baselineScore ?? 0);
    const passed = delta > 0 && newAnti === 0 && !degradedBelowBaseline;

    terminalGateway.broadcastTerminal(`[PIPELINE:5] before=${scoreBefore} after=${scoreAfter} delta=${delta > 0 ? '+' : ''}${delta} anti=${newAnti} → ${passed ? 'PASS' : 'FAIL'}\r\n`);
    eventsGateway.broadcastSSE({ type: 'pipeline:gate', data: { agent, scoreBefore, scoreAfter, delta, newAnti, passed, loop }, timestamp: new Date().toISOString() });

    if (passed) {
      terminalGateway.broadcastTerminal(`\r\n[PIPELINE] DONE — ${agent} improved +${delta} points after ${loop} loop(s)\r\n`);
      eventsGateway.broadcastSSE({ type: 'pipeline:done', data: { agent, baselineScore, finalScore: scoreAfter, delta: scoreAfter - baselineScore, loops: loop, status: 'IMPROVED' }, timestamp: new Date().toISOString() });
      persistPipelineRun({
        timestamp: new Date().toISOString(),
        agent,
        loop,
        baselineScore,
        finalScore: scoreAfter,
        delta: scoreAfter - (baselineScore ?? 0),
        status: 'IMPROVED',
        task_evidence: reEvalResult?.task_evidence ?? null,
      });
      return;
    }

    if (loop >= MAX_LOOPS) {
      terminalGateway.broadcastTerminal(`\r\n[PIPELINE] MAX LOOPS reached — no improvement after ${MAX_LOOPS} attempts\r\n`);
      eventsGateway.broadcastSSE({ type: 'pipeline:done', data: { agent, baselineScore, finalScore: scoreAfter, delta: scoreAfter - (baselineScore ?? 0), loops: loop, status: 'NO_IMPROVEMENT' }, timestamp: new Date().toISOString() });
      persistPipelineRun({
        timestamp: new Date().toISOString(),
        agent,
        loop,
        baselineScore,
        finalScore: scoreAfter ?? baselineScore,
        delta: (scoreAfter ?? baselineScore ?? 0) - (baselineScore ?? 0),
        status: 'NO_IMPROVEMENT',
        task_evidence: reEvalResult?.task_evidence ?? null,
      });
      return;
    }

    terminalGateway.broadcastTerminal(`[PIPELINE:5] FAIL — looping back to DIAGNOSE (attempt ${loop + 1}/${MAX_LOOPS})\r\n`);
  }
}
