/**
 * Host header check of the WebOS server: the DNS rebinding barrier.
 *
 * Phase 2 of the own-backend spec: the WebOS server runs it first, in front of
 * the API guard and of Vite, and starts Vite with `allowedHosts: true`. It
 * keeps the rules of Vite 8's own check (host-validation-middleware 0.1.4), so
 * what was allowed and refused under `vite dev` stays the same:
 * - any IPv4 or bracketed IPv6 literal, `localhost` and `*.localhost`;
 * - the extra hosts given (the host the server listens on);
 * - a missing Host header (HTTP/1.0 clients);
 * - everything else gets 403 and reaches nothing behind it.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as net from 'node:net';

type ExtractedHost =
  | { type: 'invalid' }
  | { type: 'ip' }
  | { type: 'hostname'; value: string };

/** Assumes a well-formed header: browsers send one, other clients can send anything anyway. */
function extractHostName(hostHeader: string): ExtractedHost {
  const trimmed = hostHeader.trim();
  if (trimmed.startsWith('[')) {
    const endIpv6 = trimmed.indexOf(']');
    if (endIpv6 < 0) {
      return { type: 'invalid' };
    }
    const literal = trimmed.slice(1, endIpv6);
    return net.isIP(literal) === 6 ? { type: 'ip' } : { type: 'invalid' };
  }
  const colonPos = trimmed.indexOf(':');
  const hostname = colonPos === -1 ? trimmed : trimmed.slice(0, colonPos);
  if (net.isIP(hostname) === 4) {
    return { type: 'ip' };
  }
  return { type: 'hostname', value: hostname };
}

const FILE_OR_EXTENSION_PROTOCOL = /^(?:file|.+-extension):/i;

function matchesAllowedHost(hostname: string, allowedHost: string): boolean {
  if (allowedHost === hostname) {
    return true;
  }
  if (!allowedHost.startsWith('.')) {
    return false;
  }
  return allowedHost.slice(1) === hostname || hostname.endsWith(allowedHost);
}

export function isHostAllowed(hostHeader: string | undefined, allowedHosts: readonly string[]): boolean {
  if (hostHeader === undefined) {
    return true;
  }
  if (FILE_OR_EXTENSION_PROTOCOL.test(hostHeader)) {
    return true;
  }
  const extracted = extractHostName(hostHeader);
  if (extracted.type === 'invalid') {
    return false;
  }
  if (extracted.type === 'ip') {
    return true;
  }
  const hostname = extracted.value;
  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    return true;
  }
  return allowedHosts.some((allowedHost) => matchesAllowedHost(hostname, allowedHost));
}

/** Answers 403 to a request whose Host is not allowed; returns whether it did. */
export function rejectForeignHost(
  req: IncomingMessage,
  res: ServerResponse,
  allowedHosts: readonly string[],
): boolean {
  const hostHeader = req.headers.host;
  if (isHostAllowed(hostHeader, allowedHosts)) {
    return false;
  }
  const hostname = (hostHeader ?? '').replace(/:\d+$/, '');
  res.writeHead(403, { 'Content-Type': 'text/plain' });
  res.end(`Blocked request. This host (${JSON.stringify(hostname)}) is not allowed.`);
  return true;
}
