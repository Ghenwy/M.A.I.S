import type { IncomingMessage } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Confianza local de webos (W.1.0a: terminal y audit por WebSocket, N1 y N2).
 *
 * Reglas (W1 R4.1, R4.2, R4.6; la guardia única de W.1.1 las generaliza):
 * - La lista de orígenes de confianza se deriva del propio servidor: el puerto
 *   local del socket por el que llegó la petición (el puerto real de escucha) y
 *   el esquema (https si el socket es TLS). Por defecto:
 *   `<esquema>://127.0.0.1:<puerto>`, `<esquema>://localhost:<puerto>` y
 *   `<esquema>://[::1]:<puerto>`. Solo se amplía por configuración explícita
 *   (`WEBOS_ALLOWED_ORIGINS`, orígenes exactos separados por comas).
 * - El `Origin` se compara EXACTO (esquema + host + puerto). Nada de comparar
 *   solo el nombre del host, de `startsWith` ni de comodines.
 * - Sin `Origin` no hay confianza local: hace falta el token local
 *   (`X-API-Key` igual a `WEBOS_API_KEY`) o, solo para `GET`/`HEAD` HTTP, que el
 *   navegador declare `Sec-Fetch-Site: same-origin` (los navegadores no envían
 *   `Origin` en los `fetch` GET del mismo origen). Esa excepción NUNCA se aplica
 *   a los `upgrade` de WebSocket.
 * - `Access-Control-Allow-Origin` solo se emite con un `Origin` exacto de
 *   confianza, y su valor es ese `Origin` (nunca uno fijo ni `*`).
 */

const LOCAL_NETWORK_PREFIXES = ['127.', '::1', '::ffff:127.'];
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const DEFAULT_ORIGIN_HOSTS = ['127.0.0.1', 'localhost', '[::1]'];

export const LOCAL_TOKEN_ENV = 'WEBOS_API_KEY';
export const LOCAL_TOKEN_HEADER = 'x-api-key';
export const EXTRA_ORIGINS_ENV = 'WEBOS_ALLOWED_ORIGINS';
const MIN_LOCAL_TOKEN_LENGTH = 32;

export type TrustDenyCode =
  | 'remote_not_allowed'
  | 'host_not_allowed'
  | 'origin_not_allowed'
  | 'auth_required';

export type TrustDecision =
  | { ok: true; via: 'origin' | 'local-token' | 'same-origin-read' }
  | { ok: false; status: 401 | 403; code: TrustDenyCode };

function singleHeader(req: IncomingMessage, name: string): string | undefined {
  const value = req.headers?.[name];
  if (Array.isArray(value)) {
    // Varias cabeceras con el mismo nombre: no se elige ninguna.
    return value.length === 1 ? value[0] : '\u0000duplicada';
  }
  return value;
}

export function isLoopbackAddress(address?: string | null): boolean {
  if (!address) return false;
  return LOCAL_NETWORK_PREFIXES.some((prefix) => address.startsWith(prefix));
}

/** Solo informa de si el nombre de host es local. NO es una comprobación de confianza. */
export function isLocalHost(value?: string | null): boolean {
  if (!value) return false;
  try {
    const url = value.includes('://') ? new URL(value) : new URL(`http://${value}`);
    return LOCAL_HOSTNAMES.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function formatOrigin(scheme: 'http' | 'https', host: string, port: number): string {
  const isDefaultPort = (scheme === 'http' && port === 80) || (scheme === 'https' && port === 443);
  return isDefaultPort ? `${scheme}://${host}` : `${scheme}://${host}:${port}`;
}

/**
 * Valida un origen de configuración: debe ser exactamente `esquema://host[:puerto]`
 * con esquema http o https. `*`, `null`, rutas, credenciales y barras finales
 * quedan fuera.
 */
export function isValidConfiguredOrigin(value: string): boolean {
  if (!value || value === '*' || value === 'null') return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    return url.origin === value;
  } catch {
    return false;
  }
}

let cachedExtraRaw: string | undefined;
let cachedExtra: readonly string[] = [];

function configuredExtraOrigins(): readonly string[] {
  const raw = process.env[EXTRA_ORIGINS_ENV];
  if (raw === cachedExtraRaw) return cachedExtra;
  cachedExtraRaw = raw;
  const valid: string[] = [];
  for (const entry of (raw ?? '').split(',').map((item) => item.trim()).filter(Boolean)) {
    if (isValidConfiguredOrigin(entry)) {
      valid.push(entry);
    } else {
      console.warn(`[webos-trust] ${EXTRA_ORIGINS_ENV}: origen no válido ignorado`);
    }
  }
  cachedExtra = valid;
  return cachedExtra;
}

/** Orígenes de confianza para el socket por el que llegó la petición. */
export function getTrustedOrigins(req: IncomingMessage): Set<string> {
  const origins = new Set<string>(configuredExtraOrigins());
  const socket = req.socket as (IncomingMessage['socket'] & { encrypted?: boolean }) | undefined;
  const port = socket?.localPort;
  if (typeof port === 'number' && Number.isInteger(port) && port > 0) {
    const scheme = socket?.encrypted ? 'https' : 'http';
    for (const host of DEFAULT_ORIGIN_HOSTS) {
      origins.add(formatOrigin(scheme, host, port));
    }
  }
  return origins;
}

function trustedHosts(origins: Set<string>): Set<string> {
  const hosts = new Set<string>();
  for (const origin of origins) {
    hosts.add(new URL(origin).host.toLowerCase());
  }
  return hosts;
}

/** Devuelve el `Origin` recibido si es exactamente uno de confianza; si no, `null`. */
export function getAllowedCorsOrigin(req: IncomingMessage): string | null {
  const origin = singleHeader(req, 'origin');
  if (origin === undefined) return null;
  return getTrustedOrigins(req).has(origin) ? origin : null;
}

/** `true` si la petición trae un `Origin` y no es exactamente uno de confianza. */
export function hasForbiddenOrigin(req: IncomingMessage): boolean {
  const origin = singleHeader(req, 'origin');
  return origin !== undefined && !getTrustedOrigins(req).has(origin);
}

/** R1.1: al menos 32 caracteres, sin espacios ni marcadores de plantilla. */
export function isStrongLocalToken(value: string | undefined): value is string {
  if (!value || value.length < MIN_LOCAL_TOKEN_LENGTH) return false;
  if (/\s/.test(value)) return false;
  if (/YOUR_|CHANGE|EXAMPLE/i.test(value)) return false;
  if (new Set(value).size === 1) return false;
  return true;
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/** Token local (`X-API-Key`) comparado en tiempo constante sobre sha256 (R2). */
export function hasValidLocalToken(req: IncomingMessage): boolean {
  const expected = process.env[LOCAL_TOKEN_ENV];
  if (!isStrongLocalToken(expected)) return false;
  const received = singleHeader(req, LOCAL_TOKEN_HEADER);
  if (!received) return false;
  return timingSafeEqual(sha256(received), sha256(expected));
}

export function evaluateLocalTrust(
  req: IncomingMessage,
  options: { allowSameOriginRead: boolean }
): TrustDecision {
  if (!isLoopbackAddress(req.socket?.remoteAddress)) {
    return { ok: false, status: 403, code: 'remote_not_allowed' };
  }

  const origins = getTrustedOrigins(req);
  const host = singleHeader(req, 'host');
  if (!host || !trustedHosts(origins).has(host.toLowerCase())) {
    return { ok: false, status: 403, code: 'host_not_allowed' };
  }

  const origin = singleHeader(req, 'origin');
  if (origin !== undefined) {
    return origins.has(origin)
      ? { ok: true, via: 'origin' }
      : { ok: false, status: 403, code: 'origin_not_allowed' };
  }

  if (hasValidLocalToken(req)) {
    return { ok: true, via: 'local-token' };
  }

  const method = (req.method || 'GET').toUpperCase();
  if (
    options.allowSameOriginRead &&
    (method === 'GET' || method === 'HEAD') &&
    singleHeader(req, 'sec-fetch-site') === 'same-origin'
  ) {
    return { ok: true, via: 'same-origin-read' };
  }

  return { ok: false, status: 401, code: 'auth_required' };
}

/** Peticiones HTTP a la API. */
export function isTrustedLocalRequest(req: IncomingMessage): boolean {
  return evaluateLocalTrust(req, { allowSameOriginRead: true }).ok;
}

/** `upgrade` de WebSocket: `Origin` exacto o, sin `Origin`, token local. Nada más. */
export function authorizeWebSocketUpgrade(req: IncomingMessage): TrustDecision {
  return evaluateLocalTrust(req, { allowSameOriginRead: false });
}

/** Rechaza un `upgrade` con 403 y cierra el socket (no queda colgado). */
export function rejectUpgrade(socket: { write(data: string): unknown; destroy(): unknown }): void {
  try {
    socket.write(
      'HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Type: text/plain\r\nContent-Length: 9\r\n\r\nForbidden'
    );
  } finally {
    socket.destroy();
  }
}
