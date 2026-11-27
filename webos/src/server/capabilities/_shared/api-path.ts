/**
 * W.1.0a (M1, N1): clasificación de la ruta de una petición respecto a `/api`.
 *
 * El connect de Vite enruta los `server.middlewares.use('/api/…', …)` sobre la
 * URL CRUDA y SIN distinguir mayúsculas. Si una guardia decide «esto no es
 * /api» con un `startsWith('/api/')` sobre el pathname normalizado, las
 * variantes `/API/audit/…`, `/Api/cleancode/…` o `/api/audit/x/../../y`
 * pasan de largo la guardia y llegan igual a los manejadores montados.
 *
 * Por eso la decisión se toma sobre la URL cruda pasada a minúsculas (y, por
 * si acaso, sobre la normalizada y la decodificada), y toda ruta candidata a
 * `/api` que no esté en forma canónica se rechaza sin llamar a `next()`.
 *
 * Forma canónica de una ruta `/api`:
 * - la ruta cruda (sin query) coincide byte a byte con el pathname que
 *   produce `new URL()` (sin segmentos `.`/`..`, sin `\`, sin caracteres que
 *   la URL reescriba);
 * - empieza exactamente por `/api/` y el primer segmento tras `/api/` (la
 *   familia de rutas: `audit`, `cleancode`, `fs`…) está en minúsculas;
 * - no contiene `%` (ninguna API de webos usa segmentos codificados; los
 *   valores van en la query), ni segmentos vacíos (`//`).
 *
 * Los identificadores dinámicos más allá de la familia (p. ej. los runId de
 * audit, que llevan una `T` del timestamp ISO) no se fuerzan a minúsculas:
 * cualquier ruta que empiece por `/api/` literal ya pasa por la guardia
 * completa, así que no hay bypass posible por esa parte.
 */

export type ApiPathClass =
  | { kind: 'not-api' }
  | { kind: 'canonical'; pathname: string }
  | { kind: 'non-canonical'; reason: string };

/** Ruta cruda de `req.url`, sin query ni fragmento. */
export function rawPathOf(rawUrl: string | undefined): string {
  const raw = rawUrl || '/';
  const cut = raw.search(/[?#]/);
  return cut === -1 ? raw : raw.slice(0, cut);
}

function looksLikeApi(lowerPath: string): boolean {
  return lowerPath === '/api' || /^\/api[/\\.]/.test(lowerPath);
}

export function classifyApiPath(rawUrl: string | undefined): ApiPathClass {
  const rawPath = rawPathOf(rawUrl);

  let normalized: string | null = null;
  try {
    normalized = new URL(rawUrl || '/', 'http://localhost').pathname;
  } catch {
    normalized = null;
  }

  let decoded: string | null = null;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    decoded = null;
  }

  const candidate =
    looksLikeApi(rawPath.toLowerCase()) ||
    (normalized !== null && looksLikeApi(normalized.toLowerCase())) ||
    (decoded !== null && looksLikeApi(decoded.toLowerCase())) ||
    // Codificaciones dobles o malformadas que acaban en /api.
    (decoded === null && /^\/(?:a|%61|%41)(?:p|%70|%50)(?:i|%69|%49)/i.test(rawPath));

  if (!candidate) {
    return { kind: 'not-api' };
  }

  if (normalized === null) return { kind: 'non-canonical', reason: 'unparseable' };
  if (rawPath.includes('%')) return { kind: 'non-canonical', reason: 'encoded' };
  if (rawPath.includes('\\')) return { kind: 'non-canonical', reason: 'backslash' };
  if (rawPath !== normalized) return { kind: 'non-canonical', reason: 'not-normalized' };
  if (!rawPath.startsWith('/api/')) return { kind: 'non-canonical', reason: 'prefix-case' };
  if (rawPath.includes('//')) return { kind: 'non-canonical', reason: 'empty-segment' };
  const family = rawPath.slice('/api/'.length).split('/')[0] ?? '';
  if (family !== family.toLowerCase()) return { kind: 'non-canonical', reason: 'family-case' };

  return { kind: 'canonical', pathname: rawPath };
}

/**
 * Código para una ruta `/api` no canónica: 400. Ver la justificación en
 * `webos/docs/seguridad-api-local.md` (§ Rutas no canónicas).
 */
export const NON_CANONICAL_API_STATUS = 400;
