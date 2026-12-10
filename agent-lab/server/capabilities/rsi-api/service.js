import { resolve } from 'path';
import { loadRsiDiagnosis, loadRsiHistory, loadTrendSessions } from '../history-repository/service.js';
import { runNodeScript } from '../../runtime.js';
import { resolveBudgetUsd, spawnClaudeStream } from '../../../claude-runner.js';

export function getHistoryTrends() {
  const sessions = loadTrendSessions();
  if (sessions.length === 0) {
    return { sessions: 0, agents: {}, improvements: {} };
  }

  const agentTrends = {};
  for (const session of sessions) {
    for (const agent of session.agents) {
      if (!agentTrends[agent.agent]) {
        agentTrends[agent.agent] = [];
      }
      agentTrends[agent.agent].push({
        ts: session.timestamp,
        sc: agent.scores.sc,
        cq: agent.scores.cq,
        td: agent.scores.td,
        total: agent.scores.total,
      });
    }
  }

  const improvements = {};
  for (const [agent, history] of Object.entries(agentTrends)) {
    improvements[agent] = {};
    for (const dimension of ['sc', 'cq', 'td', 'total']) {
      const values = history.map((item) => item[dimension]).filter((value) => value != null);
      if (values.length >= 3) {
        const last3 = values.slice(-3);
        improvements[agent][dimension] = last3[0] < last3[1] && last3[1] < last3[2];
      } else {
        improvements[agent][dimension] = false;
      }
    }
  }

  return { sessions: sessions.length, agents: agentTrends, improvements };
}

export function getRsiHistory() {
  return loadRsiHistory();
}

export function getRsiDiagnosis() {
  return loadRsiDiagnosis();
}

export function startRsiRun(runtime, eventsGateway, terminalGateway, mode, agent) {
  const scriptPath = resolve(runtime.hardeningDir, 'rsi-loop.js');
  const executeNodeScript = runtime.runNodeScript ?? runNodeScript;

  if (mode === 'diagnose') {
    const promptPath = resolve(runtime.promptsDir, 'diagnose-prompt.md');
    let staticDiag = '{}';
    try {
      staticDiag = executeNodeScript(runtime, scriptPath, ['--diagnose-only', '--all-eligible'], { timeout: 30_000 });
    } catch (error) {
      terminalGateway.broadcastTerminal(`\r\n[WARN] Static diagnosis failed: ${error.message}\r\n`);
    }

    const promptTemplate = runtime.readTextFile(promptPath) ?? 'Diagnose MAIS+ agents.';
    const fullPrompt = `${promptTemplate}\n\nSTATIC DIAGNOSIS:\n${staticDiag}`;
    const child = spawnClaudeStream({
      claudeBin: runtime.claudeBin,
      prompt: fullPrompt,
      allowedTools: ['Read', 'Write'],
      cwd: runtime.projectRoot,
      env: runtime.cleanEnv,
      maxBudgetUsd: resolveBudgetUsd(runtime.cleanEnv),
    });

    terminalGateway.broadcastTerminal('\r\n[DIAGNOSE] Claude diagnosis started...\r\n');
    eventsGateway.streamToTerminalAndParseIter(child, false);
    return;
  }

  const promptPath = resolve(runtime.promptsDir, 'rsi-prompt.md');
  const benchmark = runtime.readJsonFile(resolve(runtime.reportsDir, 'eval-benchmark.json'));
  const diagnosis = loadRsiDiagnosis() ?? {};
  const promptTemplate = runtime.readTextFile(promptPath) ?? 'Run RSI cycle on MAIS+ agents.';
  const agentConstraint = agent
    ? `\n\nCONSTRAINT: Only process the agent "${agent}". Ignore all other agents regardless of their scores.`
    : '';
  const fullPrompt = `${promptTemplate}${agentConstraint}\n\nDATA:\n${JSON.stringify({
    benchmark,
    diagnosis,
    target_agent: agent || null,
  })}`;

  const child = spawnClaudeStream({
    claudeBin: runtime.claudeBin,
    prompt: fullPrompt,
    allowedTools: ['Read', 'Edit', 'Write', 'Bash'],
    cwd: runtime.projectRoot,
    env: runtime.cleanEnv,
    maxBudgetUsd: resolveBudgetUsd(runtime.cleanEnv),
  });

  terminalGateway.broadcastTerminal('\r\n[RSI] Claude RSI cycle started...\r\n');
  eventsGateway.streamToTerminalAndParseIter(child, false);
}

export function reviewPatch(body) {
  const { agentName, proposedPatch, dryRun = true } = body || {};
  return {
    approved: false,
    reason: 'Manual review required -- automated approval not yet implemented',
    agentName,
    proposedPatch,
    dryRun,
    timestamp: new Date().toISOString(),
  };
}
