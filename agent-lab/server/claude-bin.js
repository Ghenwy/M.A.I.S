import { homedir } from 'os';
import { join } from 'path';

/**
 * Path of the `claude` CLI that agent-lab spawns.
 * CLAUDE_BIN wins when set; otherwise the default install location under the
 * home of whoever runs the server (it used to be one fixed user's home).
 *
 * @param {NodeJS.ProcessEnv} [env] Environment to read CLAUDE_BIN from.
 * @param {string} [home] Home directory of the current user.
 * @returns {string} Absolute path of the binary.
 */
export function resolveClaudeBin(env = process.env, home = homedir()) {
  const configuredBin = env.CLAUDE_BIN;
  if (configuredBin) {
    return configuredBin;
  }
  return join(home, '.local', 'bin', 'claude');
}
