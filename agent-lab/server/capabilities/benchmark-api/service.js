import { spawn } from 'child_process';
import { loadBenchmarkReal } from '../history-repository/service.js';

export function getRealBenchmark() {
  return loadBenchmarkReal();
}

export function startRealBenchmark(runtime, eventsGateway, body) {
  const agentArg = body?.agent ? ['--agent', body.agent] : ['--all-eligible'];
  const child = spawn('node', ['benchmark-runner.js', ...agentArg, '--output', 'json'], {
    cwd: runtime.appRoot,
    env: runtime.cleanEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  eventsGateway.streamToTerminalAndParseIter(child, false);
}
