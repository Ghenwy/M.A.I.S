/**
 * Request budget of the local WebOS API, per client IP and per minute.
 *
 * The default protects an interactive session. A full Playwright run is a far
 * heavier client (hundreds of page loads against one dev server from one IP)
 * and exhausts it, after which session writes get 429 and the UI fails in ways
 * that look like product bugs. The E2E config raises it through this variable.
 */
export const DEFAULT_API_REQUESTS_PER_MINUTE = 500;

const POSITIVE_INTEGER = /^[1-9][0-9]*$/;

/**
 * Parses WEBOS_API_RATE_LIMIT_PER_MINUTE. Unset or empty means the default; any
 * other value must be a positive integer, otherwise startup fails (GEN-CONFIG-001).
 */
export function resolveApiRequestsPerMinute(raw: string | undefined): number {
  const isUnset = raw === undefined || raw === '';
  if (isUnset) {
    return DEFAULT_API_REQUESTS_PER_MINUTE;
  }
  const isValid = POSITIVE_INTEGER.test(raw);
  if (!isValid) {
    throw new Error(`WEBOS_API_RATE_LIMIT_PER_MINUTE must be a positive integer, got ${JSON.stringify(raw)}`);
  }
  return Number(raw);
}
