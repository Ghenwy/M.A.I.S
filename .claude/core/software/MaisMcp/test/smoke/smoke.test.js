'use strict';
/**
 * Smoke test -- MaisMcp server (Sprint 5 final)
 * Sequence:
 *   1. Boot: initialize response in < 5s
 *   2. tools/list: >= 9 tools, all required names present
 *   3. mais_settings call: succeeds with settings object
 *   4. mais_agent_lookup query: succeeds with agents array
 *   5. SIGTERM shutdown: clean exit within 3s
 * Total must complete in < 15s.
 * Exit 0 on PASS, exit 1 on FAIL.
 */

const { spawn } = require('child_process');
const path = require('path');

const SERVER_PATH = path.join(__dirname, '..', '..', 'src', 'server', 'server.js');
const SMOKE_TIMEOUT_MS = 15000;
const SHUTDOWN_TIMEOUT_MS = 4500;
const REQUIRED_TOOL_COUNT = 9;
const REQUIRED_TOOLS = [
  'mais_memory_search',
  'mais_memory_write',
  'mais_health_check',
  'mais_release_gate',
  'mais_context_search',
  'mais_state_sync',
  'mais_settings',
  'mais_agent_lookup',
  'mais_rag_query'
];

function fail(reason) {
  console.log('SMOKE FAIL: ' + reason);
  process.exit(1);
}

function pass() {
  console.log('SMOKE PASS');
  process.exit(0);
}

/**
 * Parse the first complete JSON line from an accumulated buffer.
 *
 * @param {string} buffer
 * @returns {object|null}
 */
function parseFirstJson(buffer) {
  const lines = buffer.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    try {
      return JSON.parse(trimmed);
    } catch (_e) {
      // Keep scanning
    }
  }

  return null;
}

/**
 * Send a message to the child process and await a response with the given id.
 *
 * @param {import('child_process').ChildProcess} child
 * @param {object} msg
 * @param {number} expectedId
 * @param {number} timeoutMs
 * @returns {Promise<object>}
 */
function sendAndReceive(child, msg, expectedId, timeoutMs) {
  return new Promise(function (resolve, reject) {
    let buffer = '';

    const timeoutHandle = setTimeout(function () {
      child.stdout.off('data', handler);
      reject(new Error('Timeout waiting for id=' + expectedId));
    }, timeoutMs);

    function handler(data) {
      buffer += data.toString();
      const lines = buffer.split('\n');

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) {
          continue;
        }
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed.id === expectedId) {
            clearTimeout(timeoutHandle);
            child.stdout.off('data', handler);
            resolve(parsed);
            return;
          }
        } catch (_e) {
          // Not yet complete
        }
      }
    }

    child.stdout.on('data', handler);
    child.stdin.write(JSON.stringify(msg) + '\n');
  });
}

async function runSmoke() {
  const globalStart = Date.now();

  const child = spawn('node', [SERVER_PATH], {
    stdio: ['pipe', 'pipe', 'ignore']
  });

  const globalTimeoutHandle = setTimeout(function () {
    if (!child.killed) {
      child.kill('SIGKILL');
    }
    fail('Total smoke timeout exceeded (' + SMOKE_TIMEOUT_MS + 'ms)');
  }, SMOKE_TIMEOUT_MS);

  child.on('error', function (err) {
    clearTimeout(globalTimeoutHandle);
    fail('Failed to spawn server: ' + err.message);
  });

  try {
    // Step 1: Boot -- initialize must respond within 5s
    const bootStart = Date.now();
    const initMsg = {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2024-11-05', capabilities: {} }
    };
    const initResponse = await sendAndReceive(child, initMsg, 1, 5000);
    const bootElapsed = Date.now() - bootStart;

    if (!initResponse.result) {
      fail('initialize response missing result field');
      return;
    }

    if (!initResponse.result.serverInfo || initResponse.result.serverInfo.name !== 'mais') {
      fail('serverInfo.name !== "mais", got: ' + JSON.stringify(initResponse.result.serverInfo));
      return;
    }

    if (!initResponse.result.capabilities) {
      fail('capabilities field missing from initialize response');
      return;
    }

    console.log('[OK] Boot: ' + bootElapsed + 'ms');

    // Step 2: tools/list -- check 9 tools
    const listMsg = {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list',
      params: {}
    };
    const listResponse = await sendAndReceive(child, listMsg, 2, 5000);

    if (!listResponse.result || !Array.isArray(listResponse.result.tools)) {
      fail('tools/list response missing result.tools array');
      return;
    }

    const toolNames = listResponse.result.tools.map(function (t) { return t.name; });

    if (listResponse.result.tools.length < REQUIRED_TOOL_COUNT) {
      fail(
        'Expected >= ' + REQUIRED_TOOL_COUNT + ' tools, got ' +
        listResponse.result.tools.length + ': ' + toolNames.join(', ')
      );
      return;
    }

    for (const requiredName of REQUIRED_TOOLS) {
      if (!toolNames.includes(requiredName)) {
        fail('Required tool not registered: ' + requiredName);
        return;
      }
    }

    console.log('[OK] tools/list: ' + listResponse.result.tools.length + ' tools registered');

    // Step 3: mais_settings call
    const settingsMsg = {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'mais_settings', arguments: { refresh: false } }
    };
    const settingsResponse = await sendAndReceive(child, settingsMsg, 3, 5000);

    if (!settingsResponse.result) {
      fail('mais_settings response missing result field');
      return;
    }

    const settingsContent = settingsResponse.result.content;
    if (!Array.isArray(settingsContent) || settingsContent.length === 0) {
      fail('mais_settings result.content must be a non-empty array');
      return;
    }

    const settingsParsed = JSON.parse(settingsContent[0].text);
    if (settingsResponse.result.isError !== false) {
      fail('mais_settings returned isError=true: ' + JSON.stringify(settingsParsed));
      return;
    }

    if (typeof settingsParsed.settings !== 'object' || settingsParsed.settings === null) {
      fail('mais_settings payload.settings must be an object. Got: ' + JSON.stringify(settingsParsed));
      return;
    }

    console.log('[OK] mais_settings: settings object returned');

    // Step 4: mais_agent_lookup query
    const agentMsg = {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'mais_agent_lookup', arguments: { operation: 'query', domain: 'back' } }
    };
    const agentResponse = await sendAndReceive(child, agentMsg, 4, 5000);

    if (!agentResponse.result) {
      fail('mais_agent_lookup response missing result field');
      return;
    }

    const agentContent = agentResponse.result.content;
    if (!Array.isArray(agentContent) || agentContent.length === 0) {
      fail('mais_agent_lookup result.content must be a non-empty array');
      return;
    }

    const agentParsed = JSON.parse(agentContent[0].text);
    if (agentResponse.result.isError !== false) {
      fail('mais_agent_lookup returned isError=true: ' + JSON.stringify(agentParsed));
      return;
    }

    if (!Array.isArray(agentParsed.agents)) {
      fail('mais_agent_lookup payload.agents must be an array. Got: ' + JSON.stringify(agentParsed));
      return;
    }

    console.log('[OK] mais_agent_lookup: ' + agentParsed.total + ' backend agent(s) returned');

    // Step 5: SIGTERM shutdown -- close stdin first so readline 'close' fires,
    // then send SIGTERM. Server should exit via readline close or forceExit timer.
    const shutdownStart = Date.now();

    await new Promise(function (resolve, reject) {
      const shutdownTimeoutHandle = setTimeout(function () {
        if (!child.killed) {
          child.kill('SIGKILL');
        }
        reject(new Error('Shutdown did not complete within ' + SHUTDOWN_TIMEOUT_MS + 'ms'));
      }, SHUTDOWN_TIMEOUT_MS);

      child.on('exit', function (code) {
        clearTimeout(shutdownTimeoutHandle);
        const shutdownElapsed = Date.now() - shutdownStart;
        const acceptableExit = code === 0 || code === null;

        if (!acceptableExit) {
          reject(new Error('Server exited with unexpected code: ' + code));
          return;
        }

        console.log('[OK] Shutdown: ' + shutdownElapsed + 'ms (exit code: ' + (code === null ? 'signal' : code) + ')');
        resolve();
      });

      // Close stdin so the readline interface emits 'close' -- triggers process.exit(0)
      child.stdin.end();
      child.kill('SIGTERM');
    });

    clearTimeout(globalTimeoutHandle);
    const totalElapsed = Date.now() - globalStart;
    console.log('[OK] Total: ' + totalElapsed + 'ms');
    pass();

  } catch (err) {
    clearTimeout(globalTimeoutHandle);
    if (!child.killed) {
      child.kill('SIGKILL');
    }
    fail(err.message);
  }
}

runSmoke();
