'use strict';
/**
 * MaisMcp - Subprocess Runner
 * Executes child processes with timeout, JSON extraction, and typed errors.
 * NEVER uses shell:true (AP-BACK-001 / security.md).
 */

const { spawn } = require('child_process');
const { McpError, ERROR_CODES } = require('../domain/errors');
const { REQUEST_TIMEOUT_MS, SUBPROCESS_MAX_STDOUT_BYTES } = require('./constants');

/**
 * Extract the last valid JSON object from mixed stdout (logs + JSON).
 *
 * @param {string} stdout - Raw subprocess output
 * @returns {object|null}
 */
function extractLastJson(output) {
  const lines = output.split('\n');

  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim();

    if (line.startsWith('{')) {
      try {
        return JSON.parse(line);
      } catch (_err) {
        // not valid JSON, continue scanning
      }
    }
  }

  return null;
}

/**
 * Spawn a child process with explicit timeout. Never uses shell:true.
 *
 * @param {string} command - Executable name (e.g. 'node')
 * @param {string[]} args - Arguments array
 * @param {object} options - Execution options
 * @param {string} [options.cwd] - Working directory (default: process.cwd())
 * @param {number} [options.timeout=60000] - Timeout in ms (connect+read)
 * @param {boolean} [options.parseJson=false] - Extract last valid JSON from stdout
 * @param {object} [options.env] - Environment variables (default: process.env)
 * @returns {Promise<{stdout: string, stderr: string, exitCode: number, parsed: object|null}>}
 * @throws {McpError} MCP_ERR_006 on timeout, MCP_ERR_003 on process/parse failure
 */
function spawnWithTimeout(command, args, options) {
  const cwd = options.cwd || process.cwd();
  const timeout = options.timeout || REQUEST_TIMEOUT_MS;
  const parseJson = options.parseJson || false;
  const env = options.env || process.env;

  return new Promise(function executor(resolve, reject) {
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: 'pipe'
      // shell: false is the default -- never shell:true (AP-BACK-001)
    });

    let stdout = '';
    let stderr = '';
    let killed = false;

    const timer = setTimeout(function onTimeout() {
      killed = true;
      child.kill('SIGKILL');
      reject(new McpError(
        ERROR_CODES.MCP_ERR_006,
        'Subprocess timeout exceeded',
        'TimeoutError'
      ));
    }, timeout);

    child.stdout.on('data', function onData(chunk) {
      stdout += chunk.toString();
      const byteLength = Buffer.byteLength(stdout, 'utf8');
      if (byteLength > SUBPROCESS_MAX_STDOUT_BYTES) {
        killed = true;
        child.kill('SIGTERM');
        reject(new McpError(
          ERROR_CODES.MCP_ERR_003,
          'Subprocess stdout exceeded 10MB limit (MCP_ERR_003)',
          'AdapterError'
        ));
      }
    });

    child.stderr.on('data', function onStderrData(chunk) {
      stderr += chunk.toString();
    });

    child.on('close', function onClose(code) {
      clearTimeout(timer);

      if (killed) {
        return;
      }

      if (code !== 0) {
        const truncatedStderr = stderr.slice(0, 200);
        reject(new McpError(
          ERROR_CODES.MCP_ERR_003,
          `Subprocess exited ${code}: ${truncatedStderr}`,
          'AdapterError'
        ));
        return;
      }

      let parsed = null;

      if (parseJson) {
        parsed = extractLastJson(stdout);

        if (!parsed) {
          reject(new McpError(
            ERROR_CODES.MCP_ERR_003,
            'No valid JSON in subprocess output',
            'AdapterError'
          ));
          return;
        }
      }

      resolve({
        stdout,
        stderr,
        exitCode: code,
        parsed
      });
    });

    child.on('error', function onError(err) {
      clearTimeout(timer);
      reject(new McpError(
        ERROR_CODES.MCP_ERR_003,
        `Spawn error: ${err.message}`,
        'AdapterError'
      ));
    });
  });
}

module.exports = { spawnWithTimeout };
