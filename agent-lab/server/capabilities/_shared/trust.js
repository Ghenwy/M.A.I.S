import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Confianza local de agent-lab (HF-SEC-2b-01b; mismo enfoque que W.1.0a en
 * webos/src/server/capabilities/_shared/trust.ts).
 *
 * Reglas:
 * - Solo se confía en conexiones que llegan por loopback según el socket
 *   (`req.socket.remoteAddress`). `X-Forwarded-For` y similares se ignoran:
 *   son cabeceras que pone el propio cliente.
 * - La lista de orígenes de confianza se deriva del puerto local real del
 *   socket por el que llegó la petición: `http://127.0.0.1:<puerto>`,
 *   `http://localhost:<puerto>` y `http://[::1]:<puerto>` (https si el socket
 *   es TLS). Solo se amplía de forma explícita con `AGENT_LAB_ALLOWED_ORIGINS`
 *   (orígenes exactos separados por comas), y solo con orígenes de loopback
 *   con puerto explícito (R1): cualquier otro valor impide arrancar y, si se
 *   llega a la guardia sin pasar por el arranque, se descarta.
 * - `Host` exacto: tiene que ser el host de uno de esos orígenes (DNS rebinding).
 * - `Origin` exacto (esquema + host + puerto). Un `Origin` ajeno da 403 aunque
 *   venga con un token válido.
 * - Sin `Origin` solo vale el token local: `X-API-Key` igual a
 *   `AGENT_LAB_API_KEY` (≥ 32 caracteres), comparado en tiempo constante. Si la
 *   variable no está definida (o es débil), nadie entra sin `Origin`.
 * - No hay excepción `Sec-Fetch-Site`: todas las rutas protegidas son POST o
 *   upgrade de WebSocket, y los navegadores siempre envían `Origin` en ellas.
 * - `Access-Control-Allow-Origin` solo se emite con un `Origin` exacto de
 *   confianza y su valor es ese `Origin`.
 */

const LOOPBACK_PREFIXES = ['127.', '::ffff:127.'];
const DEFAULT_ORIGIN_HOSTS = ['127.0.0.1', 'localhost', '[::1]'];

export const LOCAL_TOKEN_ENV = 'AGENT_LAB_API_KEY';
export const LOCAL_TOKEN_HEADER = 'x-api-key';
export const EXTRA_ORIGINS_ENV = 'AGENT_LAB_ALLOWED_ORIGINS';
export const LISTEN_HOST = '127.0.0.1';
const MIN_LOCAL_TOKEN_LENGTH = 32;

function singleHeader(req, name) {
  const value = req?.headers?.[name];
  if (Array.isArray(value)) {
    // Varias cabeceras con el mismo nombre: no se elige ninguna.
    return value.length === 1 ? value[0] : '\u0000duplicada';
  }
  return value;
}

/** Dirección del socket: loopback IPv4, IPv4 mapeada o `::1`. */
export function isLoopbackAddress(address) {
  if (!address || typeof address !== 'string') return false;
  const normalized = address.trim().toLowerCase();
  if (normalized === '::1') return true;
  return LOOPBACK_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function formatOrigin(scheme, host, port) {
  const isDefaultPort = (scheme === 'http' && port === 80) || (scheme === 'https' && port === 443);
  return isDefaultPort ? `${scheme}://${host}` : `${scheme}://${host}:${port}`;
}

/**
 * R1 (HF-SEC-2b-01b): un origen de configuración tiene que ser exactamente
 * `http(s)://127.0.0.1:<puerto>`, `http(s)://localhost:<puerto>` o
 * `http(s)://[::1]:<puerto>`, con un puerto entero en decimal entre 1 y 65535. Nada de `*`, `null`,
 * nombres de máquina, IP de la LAN, `localhost.`, `0.0.0.0`, rutas, usuario,
 * puerto implícito, puerto 0 o entradas vacías: con cualquiera de ellos se
 * reabriría el DNS rebinding o se ocultaría un valor inválido.
 */
export function isValidConfiguredOrigin(value) {
  if (typeof value !== 'string' || !value || value === '*' || value === 'null') return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    if (!DEFAULT_ORIGIN_HOSTS.includes(url.hostname)) return false;
    // H3: puerto entero en decimal entre 1 y 65535, sin ceros a la izquierda ni signos.
    if (!/^[1-9][0-9]{0,4}$/.test(url.port)) return false;
    const port = Number(url.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) return false;
    return url.origin === value;
  } catch {
    return false;
  }
}

function splitConfiguredOrigins(raw) {
  // H4: si la variable no está definida no hay entradas; si lo está, las
  // entradas vacías (a,, "a, ,b", ",a" o la cadena vacía) cuentan y son inválidas.
  if (raw == null) return [];
  return String(raw).split(',').map((item) => item.trim());
}

/** Entradas de `AGENT_LAB_ALLOWED_ORIGINS` que no son un origen de loopback válido. */
export function invalidConfiguredOrigins(raw = process.env[EXTRA_ORIGINS_ENV]) {
  if (raw == null) return [];
  return splitConfiguredOrigins(raw).filter((entry) => !isValidConfiguredOrigin(entry));
}

/**
 * R1/R1b: se llama al arrancar, antes de `listen`. Con cualquier entrada no
 * válida (incluido puerto 0 o una entrada vacía) lanza un error claro y el
 * puerto no llega a abrirse. H5: el mensaje solo indica cuántos valores se
 * han rechazado y en qué posiciones (desde 1); nunca incluye el valor.
 */
export function assertAllowedOriginsConfig(raw = process.env[EXTRA_ORIGINS_ENV]) {
  if (raw == null) return;
  const entries = splitConfiguredOrigins(raw);
  const invalidPositions = [];
  for (let i = 0; i < entries.length; i++) {
    if (!isValidConfiguredOrigin(entries[i])) invalidPositions.push(i + 1);
  }
  if (invalidPositions.length === 0) return;
  throw new Error(
    `${EXTRA_ORIGINS_ENV}: solo se admiten orígenes de loopback con puerto explícito ` +
      '(http(s)://127.0.0.1:<puerto>, http(s)://localhost:<puerto>, http(s)://[::1]:<puerto>). ' +
      `Se han rechazado ${invalidPositions.length} valor(es) en la(s) posición(es) ${invalidPositions.join(', ')}. ` +
      'agent-lab no arranca.'
  );
}

let cachedExtraRaw;
let cachedExtra = [];

function configuredExtraOrigins() {
  const raw = process.env[EXTRA_ORIGINS_ENV];
  if (raw === cachedExtraRaw) return cachedExtra;
  cachedExtraRaw = raw;
  const valid = [];
  // R1: aunque no se haya pasado por el arranque, lo que no sea loopback se descarta.
  for (const entry of splitConfiguredOrigins(raw)) {
    if (isValidConfiguredOrigin(entry)) {
      valid.push(entry);
    } else {
      console.warn(`[agent-lab-trust] ${EXTRA_ORIGINS_ENV}: origen no válido ignorado (solo loopback con puerto)`);
    }
  }
  cachedExtra = valid;
  return cachedExtra;
}

/** Orígenes de confianza para el socket por el que llegó la petición. */
export function getTrustedOrigins(req) {
  const origins = new Set(configuredExtraOrigins());
  const socket = req?.socket;
  const port = socket?.localPort;
  if (typeof port === 'number' && Number.isInteger(port) && port > 0) {
    const scheme = socket?.encrypted ? 'https' : 'http';
    for (const host of DEFAULT_ORIGIN_HOSTS) {
      origins.add(formatOrigin(scheme, host, port));
    }
  }
  return origins;
}

function trustedHosts(origins) {
  const hosts = new Set();
  for (const origin of origins) {
    hosts.add(new URL(origin).host.toLowerCase());
  }
  return hosts;
}


/** Al menos 32 caracteres, sin espacios ni marcadores de plantilla. */
export function isStrongLocalToken(value) {
  if (typeof value !== 'string' || value.length < MIN_LOCAL_TOKEN_LENGTH) return false;
  if (/\s/.test(value)) return false;
  if (/YOUR_|CHANGE|EXAMPLE/i.test(value)) return false;
  if (new Set(value).size === 1) return false;
  return true;
}

function sha256(value) {
  return createHash('sha256').update(value, 'utf8').digest();
}

/** Token local (`X-API-Key`) comparado en tiempo constante sobre sha256. */
export function hasValidLocalToken(req) {
  const expected = process.env[LOCAL_TOKEN_ENV];
  if (!isStrongLocalToken(expected)) return false;
  const received = singleHeader(req, LOCAL_TOKEN_HEADER);
  if (!received || typeof received !== 'string') return false;
  return timingSafeEqual(sha256(received), sha256(expected));
}

/** `true` si el `Host` es exactamente el de uno de los orígenes de confianza. */
export function hasExactHost(req) {
  const host = singleHeader(req, 'host');
  if (!host || typeof host !== 'string') return false;
  return trustedHosts(getTrustedOrigins(req)).has(host.toLowerCase());
}

/**
 * @returns {{ ok: true, via: 'origin' | 'local-token' } | { ok: false, status: 401 | 403, code: string }}
 */
export function evaluateLocalTrust(req) {
  if (!isLoopbackAddress(req?.socket?.remoteAddress)) {
    return { ok: false, status: 403, code: 'remote_not_allowed' };
  }

  if (!hasExactHost(req)) {
    return { ok: false, status: 403, code: 'host_not_allowed' };
  }
  const origins = getTrustedOrigins(req);

  const origin = singleHeader(req, 'origin');
  if (origin !== undefined) {
    return origins.has(origin)
      ? { ok: true, via: 'origin' }
      : { ok: false, status: 403, code: 'origin_not_allowed' };
  }

  if (hasValidLocalToken(req)) {
    return { ok: true, via: 'local-token' };
  }

  return { ok: false, status: 401, code: 'auth_required' };
}

/**
 * Devuelve el `Origin` recibido solo si la petición es de confianza por ese
 * `Origin` exacto (loopback, Host exacto y Origin exacto); si no, `null`.
 */
export function getAllowedCorsOrigin(req) {
  const decision = evaluateLocalTrust(req);
  if (!decision.ok || decision.via !== 'origin') return null;
  return singleHeader(req, 'origin');
}

/**
 * Middleware global (HF-SEC-2b-01b, punto 2): Host exacto en TODAS las rutas
 * (API, SSE, estáticos). Con un Host ajeno, 403 y no se ejecuta nada más
 * (protege también los GET de solo lectura frente a DNS rebinding).
 */
export function exactHostMiddleware(req, res, next) {
  if (hasExactHost(req)) {
    next();
    return;
  }
  res.status(403).json({
    ok: false,
    error: { code: 'HOST_NOT_ALLOWED', reason: 'host_not_allowed', message: 'Host not allowed' },
  });
}

/** Middleware de Express para rutas que cambian estado: 401/403 sin ejecutar el manejador. */
export function requireLocalTrust(req, res, next) {
  const decision = evaluateLocalTrust(req);
  if (decision.ok) {
    next();
    return;
  }
  res.status(decision.status).json({
    ok: false,
    error: { code: 'POLICY_DENIED', reason: decision.code, message: 'Privileged endpoint restricted to trusted local requests' },
  });
}

/** Middleware CORS: ACAO (= el Origin recibido, con `Vary: Origin`) solo para un Origin exacto. */
export function trustedCorsMiddleware(req, res, next) {
  res.vary('Origin');
  const allowed = getAllowedCorsOrigin(req);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', allowed);
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Max-Age', '600');
      res.status(204).end();
      return;
    }
  }
  next();
}

/** Rechaza un `upgrade` con 403 desde `verifyClient`. */
export function verifyWebSocketClient(info, cb) {
  const decision = evaluateLocalTrust(info.req);
  if (decision.ok) {
    cb(true);
    return;
  }
  cb(false, 403, 'Forbidden');
}

/** Copia del entorno sin el token local (para la shell y los procesos hijos). */
export function withoutLocalToken(env) {
  const { [LOCAL_TOKEN_ENV]: _token, ...rest } = env ?? {};
  return rest;
}
