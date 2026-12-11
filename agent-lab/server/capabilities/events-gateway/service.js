import { normalizeClaudeResult } from '../../../claude-runner.js';

/**
 * @param {(data: string) => void} broadcastTerminal
 */
export function createEventsGateway(broadcastTerminal) {
  const sseClients = new Set();
  const RSI_PHASE_ORDER = ['OBSERVE', 'REFLECT', 'JUDGE', 'WRITE', 'VERIFY', 'LEARN'];

  function broadcastSSE(event) {
    const data = JSON.stringify(event);
    for (const res of sseClients) {
      res.write(`data: ${data}\n\n`);
    }
  }

  function handleEventsRoute(req, res) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`);
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
  }

  function parseClaudeStreamLine(line) {
    if (!line.trim()) return null;
    try {
      const obj = JSON.parse(line);
      if (obj.type === 'assistant' && obj.message?.content) {
        const parts = [];
        for (const block of obj.message.content) {
          if (block.type === 'text' && block.text) {
            parts.push(block.text);
          } else if (block.type === 'tool_use') {
            parts.push(`\r\n[TOOL:${block.name}] ${JSON.stringify(block.input).slice(0, 120)}\r\n`);
          }
        }
        return parts.join('') || null;
      }
      if (obj.type === 'result') {
        const outcome = normalizeClaudeResult(obj);
        const cost = outcome.cost_usd !== null ? ` ($${outcome.cost_usd.toFixed(4)})` : '';
        if (!outcome.ok) {
          return `\r\n[CLAUDE ERROR] ${outcome.failure}${cost}\r\n`;
        }
        return `\r\n[CLAUDE DONE]${cost}\r\n`;
      }
    } catch {
      return `${line}\r\n`;
    }
    return null;
  }

  function streamToTerminalAndParseIter(child, evalMode = false) {
    let buffer = '';
    let currentRsiIter = 0;

    child.stdout.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const text = parseClaudeStreamLine(line);
        if (!text) continue;

        broadcastTerminal(text);

        if (evalMode) {
          const iterStart = text.match(/\[ITER:(\d+)\/4\]/);
          if (iterStart) {
            broadcastSSE({ type: 'iter:start', data: { iteration: parseInt(iterStart[1], 10) }, timestamp: new Date().toISOString() });
          }
          const iterDone = text.match(/\[ITER:(\d+)\/4\s+complete\]/i);
          if (iterDone) {
            broadcastSSE({ type: 'iter:done', data: { iteration: parseInt(iterDone[1], 10), status: 'done' }, timestamp: new Date().toISOString() });
          }
        }

        const rsiPhase = text.match(/\[RSI:([A-Z]+)\]/);
        if (rsiPhase) {
          broadcastSSE({ type: 'progress', data: text.trim(), timestamp: new Date().toISOString() });
          const phaseIdx = RSI_PHASE_ORDER.indexOf(rsiPhase[1]) + 1;
          if (phaseIdx > 0) {
            if (currentRsiIter > 0) {
              broadcastSSE({ type: 'iter:done', data: { iteration: currentRsiIter, status: 'done' }, timestamp: new Date().toISOString() });
            }
            currentRsiIter = phaseIdx;
            broadcastSSE({ type: 'iter:start', data: { iteration: phaseIdx }, timestamp: new Date().toISOString() });
          }
        }

        const taskStart = text.match(/\[TASK:([^\]:]+)\](?!:done)/);
        if (taskStart) {
          broadcastSSE({ type: 'task:start', data: { agent: taskStart[1] }, timestamp: new Date().toISOString() });
        }
        const taskDone = text.match(/\[TASK:([^:]+):done score=(\d+)\]/);
        if (taskDone) {
          broadcastSSE({ type: 'task:done', data: { agent: taskDone[1], task_score: parseInt(taskDone[2], 10) }, timestamp: new Date().toISOString() });
        }
      }
    });

    child.stderr.on('data', (chunk) => {
      broadcastTerminal(`\r\n[STDERR] ${chunk.toString().trim()}\r\n`);
    });

    // Without this listener a claude binary that cannot start takes the server down.
    child.on('error', (error) => {
      broadcastTerminal(`\r\n[CLAUDE ERROR] claude could not start: ${error.message}\r\n`);
    });

    child.on('close', (code) => {
      if (currentRsiIter > 0) {
        broadcastSSE({ type: 'iter:done', data: { iteration: currentRsiIter, status: code === 0 ? 'done' : 'error' }, timestamp: new Date().toISOString() });
      }
      broadcastSSE({ type: 'done', data: { exitCode: code }, timestamp: new Date().toISOString() });
      broadcastTerminal(`\r\n[PROCESS EXITED: ${code ?? 0}]\r\n`);
    });
  }

  return {
    broadcastSSE,
    handleEventsRoute,
    parseClaudeStreamLine,
    streamToTerminalAndParseIter,
  };
}
