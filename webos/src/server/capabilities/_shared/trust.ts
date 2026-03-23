import type { IncomingMessage } from 'node:http';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const LOCAL_NETWORK_PREFIXES = ['127.', '::1', '::ffff:127.'];

function normalizeHost(value?: string | null): string | null {
  if (!value) return null;
  try {
    const url = value.includes('://') ? new URL(value) : new URL(`http://${value}`);
    return url.hostname.toLowerCase();
  } catch {
    return value.split(':')[0]?.trim().toLowerCase() || null;
  }
}

export function isLoopbackAddress(address?: string | null): boolean {
  if (!address) return false;
  return LOCAL_NETWORK_PREFIXES.some((prefix) => address.startsWith(prefix));
}

export function isLocalHost(value?: string | null): boolean {
  const host = normalizeHost(value);
  return host !== null && LOCAL_HOSTS.has(host);
}

export function isTrustedLocalRequest(req: IncomingMessage): boolean {
  if (!isLoopbackAddress(req.socket.remoteAddress)) {
    return false;
  }

  const host = req.headers.host;
  const origin = Array.isArray(req.headers.origin) ? req.headers.origin[0] : req.headers.origin;
  const referer = Array.isArray(req.headers.referer) ? req.headers.referer[0] : req.headers.referer;

  if (host && !isLocalHost(host)) {
    return false;
  }
  if (origin && !isLocalHost(origin)) {
    return false;
  }
  if (referer && !isLocalHost(referer)) {
    return false;
  }

  return true;
}
