/**
 * CSRF Token Service
 * Fetches and caches CSRF tokens for POST requests
 */

let cachedToken: string | null = null;
let tokenPromise: Promise<string> | null = null;

/**
 * Get CSRF token from server, caching the result
 */
export async function getCsrfToken(): Promise<string> {
  // Return cached token if available
  if (cachedToken) return cachedToken;

  // If already fetching, wait for that promise
  if (tokenPromise) return tokenPromise;

  // Fetch new token
  tokenPromise = fetch('/api/csrf-token')
    .then(res => res.json())
    .then(data => {
      if (data.ok && data.token) {
        cachedToken = data.token as string;
        return cachedToken;
      }
      throw new Error('Failed to get CSRF token');
    })
    .finally(() => {
      tokenPromise = null;
    });

  return tokenPromise;
}

/**
 * Clear cached token (call on 403 errors)
 */
export function clearCsrfToken(): void {
  cachedToken = null;
  tokenPromise = null;
}

/**
 * Fetch wrapper that automatically adds CSRF token to POST/PUT/DELETE requests
 */
export async function fetchWithCsrf(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const method = (options.method || 'GET').toUpperCase();

  // Only add CSRF for mutating methods
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    try {
      const token = await getCsrfToken();
      options.headers = {
        ...options.headers,
        'x-csrf-token': token,
      };
    } catch (firstErr) {
      // Retry once with 500ms delay before giving up
      try {
        await new Promise<void>((resolve) => setTimeout(resolve, 500));
        clearCsrfToken(); // clear any partial state
        const token = await getCsrfToken();
        options.headers = {
          ...options.headers,
          'x-csrf-token': token,
        };
      } catch (retryErr) {
        // Both attempts failed — throw so caller gets a clear error
        throw new Error(
          `[CsrfService] Failed to get CSRF token after retry: ${retryErr instanceof Error ? retryErr.message : 'unknown error'}`
        );
      }
    }
  }

  const response = await fetch(url, options);

  // On 403, clear token and retry once
  if (response.status === 403 && method !== 'GET') {
    const clone = response.clone();
    try {
      const json = await clone.json();
      if (json.error?.code === 'CSRF_INVALID' || json.error?.includes?.('CSRF')) {
        console.warn('[CsrfService] CSRF token invalid, refreshing...');
        clearCsrfToken();
        const newToken = await getCsrfToken();
        options.headers = {
          ...options.headers,
          'x-csrf-token': newToken,
        };
        return fetch(url, options);
      }
    } catch {
      // Not JSON or different 403 error — return original response as-is
      // No warn needed: this is expected behavior for non-CSRF 403s (e.g., authorization)
    }
  }

  return response;
}

// When Vite dev server restarts, it generates a new CSRF token.
// Proactively clear the cache on reconnect so the next POST fetches a fresh token
// instead of hitting a guaranteed 403 with the stale cached value.
if (import.meta.hot) {
  import.meta.hot.on('vite:ws:connect', () => clearCsrfToken());
}
