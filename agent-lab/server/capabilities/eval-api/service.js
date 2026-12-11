import { resolve } from 'path';
import { loadEvalBaseline, loadEvalBenchmark, loadEvalReport, appendHistory } from '../history-repository/service.js';
import { runNodeScript } from '../../runtime.js';
import { resolveBudgetUsd, spawnClaudeStream } from '../../../claude-runner.js';

export function getEvalBenchmark() {
  const data = loadEvalBenchmark();
  if (data) {
    appendHistory(data);
  }
  return data;
}

export function getEvalBaseline() {
  return loadEvalBaseline();
}

export function getEvalReport() {
  return loadEvalReport();
}

export function startEvalRun(runtime, eventsGateway, terminalGateway) {
  const scriptPath = resolve(runtime.hardeningDir, 'agent-eval-autopilot.js');
  const promptPath = resolve(runtime.promptsDir, 'eval-prompt.md');
  const executeNodeScript = runtime.runNodeScript ?? runNodeScript;

  let staticData = '{}';
  try {
    staticData = executeNodeScript(runtime, scriptPath, ['--output', 'json'], { timeout: 30_000 });
  } catch (error) {
    terminalGateway.broadcastTerminal(`\r\n[WARN] Static analysis failed: ${error.message}\r\n`);
  }

  const promptTemplate = runtime.readTextFile(promptPath) ?? 'Evaluate MAIS+ agents.';
  const fullPrompt = `${promptTemplate}\n\nSTATIC DATA:\n${staticData}`;

  const child = spawnClaudeStream({
    claudeBin: runtime.claudeBin,
    prompt: fullPrompt,
    allowedTools: ['Read', 'Edit', 'Write'],
    cwd: runtime.projectRoot,
    env: runtime.cleanEnv,
    maxBudgetUsd: resolveBudgetUsd(runtime.cleanEnv),
  });

  terminalGateway.broadcastTerminal('\r\n[EVAL] Claude evaluation started...\r\n');
  eventsGateway.streamToTerminalAndParseIter(child, true);
}
