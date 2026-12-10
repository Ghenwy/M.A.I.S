/**
 * Entorno de la shell de la terminal WS de agent-lab (HF-SEC-2b-01b). Misma
 * lista blanca y lista negra que el agent-lab de MaisModules (lib/terminal-env.js).
 *
 * Antes `bash` recibía todo el entorno del servidor (tokens y claves). Ahora
 * solo pasa una lista blanca mínima. Nunca pasan, aunque alguien las añada a la
 * lista: el token local de agent-lab, ANTHROPIC_API_KEY, GITHUB_TOKEN_MAIS,
 * GH_TOKEN, CLAUDE_CODE_OAUTH_TOKEN, JWT_SECRET, claves de Z.AI, SSH_AUTH_SOCK,
 * NODE_OPTIONS ni ninguna LD_*.
 */

export const TERMINAL_ENV_WHITELIST = Object.freeze([
  'PATH',
  'HOME',
  'USER',
  'LOGNAME',
  'SHELL',
  'LANG',
  'LANGUAGE',
  'LC_ALL',
  'LC_CTYPE',
  'LC_MESSAGES',
  'TZ',
  'TMPDIR',
]);

const ALWAYS_DENIED = [
  /^AGENT_LAB_API_KEY$/,
  /^ANTHROPIC_/,
  /^CLAUDE_CODE_OAUTH_TOKEN$/,
  /^GITHUB_TOKEN/,
  /^GH_TOKEN$/,
  /^JWT_SECRET$/,
  /^Z_?AI_/,
  /^SSH_AUTH_SOCK$/,
  /^NODE_OPTIONS$/,
  /^LD_/,
  /(TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY)/i,
];

export function isDeniedTerminalVar(name) {
  return ALWAYS_DENIED.some((pattern) => pattern.test(name));
}

/** Construye el entorno de `bash` desde `source` (por defecto `process.env`). */
export function buildTerminalEnv(source = process.env) {
  const env = {};
  for (const key of TERMINAL_ENV_WHITELIST) {
    const value = source[key];
    if (typeof value === 'string' && !isDeniedTerminalVar(key)) env[key] = value;
  }
  env.TERM = 'xterm-256color';
  env.COLORTERM = 'truecolor';
  return env;
}
