/**
 * Where the WebOS server listens. WEBOS_HOST and WEBOS_PORT override the
 * defaults, which match the address Playwright and the docs use.
 */
export const DEFAULT_HOST = '127.0.0.1';
export const DEFAULT_PORT = 5173;

export interface ListenConfig {
  host: string;
  port: number;
}

export class ListenConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ListenConfigError';
  }
}

function parsePort(raw: string | undefined): number {
  if (raw === undefined || raw === '') {
    return DEFAULT_PORT;
  }
  const isDigitsOnly = /^\d+$/.test(raw);
  if (!isDigitsOnly) {
    throw new ListenConfigError(`WEBOS_PORT must be a whole number, got "${raw}"`);
  }
  const port = Number(raw);
  const inRange = port >= 1 && port <= 65535;
  if (!inRange) {
    throw new ListenConfigError(`WEBOS_PORT must be between 1 and 65535, got ${port}`);
  }
  return port;
}

function parseHost(raw: string | undefined): string {
  if (raw === undefined) {
    return DEFAULT_HOST;
  }
  const host = raw.trim();
  if (host === '') {
    throw new ListenConfigError('WEBOS_HOST is set but empty');
  }
  return host;
}

export function resolveListenConfig(env: NodeJS.ProcessEnv): ListenConfig {
  const host = parseHost(env.WEBOS_HOST);
  const port = parsePort(env.WEBOS_PORT);
  return { host, port };
}
