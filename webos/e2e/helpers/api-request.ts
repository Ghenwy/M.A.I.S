import { test as base, expect, type APIRequestContext } from '@playwright/test';

/**
 * W.1.0a — M2-b (revisión de Seguridad de b885f7a): el token local
 * (X-API-Key = WEBOS_API_KEY) solo lo lleva el cliente de la fixture
 * `request`. No va en `use.extraHTTPHeaders` de playwright.config.ts, porque
 * esa opción lo manda en TODAS las peticiones del navegador (también a
 * fonts.googleapis.com y fonts.gstatic.com). Las páginas no lo necesitan:
 * mandan Origin exacto o `Sec-Fetch-Site: same-origin`.
 *
 * Traza de la API (Seguridad/Cris): el cliente NO es un APIRequestContext de
 * Playwright. El runner traza todo APIRequestContext que se cree durante un
 * test (la fixture `request` de serie y también `request.newContext()`), y la
 * traza guarda las cabeceras, con el token, en 0-trace.trace y 0-trace.network
 * del trace.zip. Por eso aquí se usa fetch de Node: Playwright no lo
 * instrumenta, así que ni `--trace on`, ni `use.trace`, ni PWDEBUG pueden
 * trazarlo. Las trazas de las páginas siguen como estén en la config.
 *
 * Solo implementa lo que usan los specs: get/post/put/patch/delete/fetch con
 * `headers`, `data`, `params` y `timeout`, y en la respuesta status(), ok(),
 * statusText(), url(), headers(), headersArray(), body(), text() y json().
 * Guarda las cookies como el contexto de Playwright (el CSRF de doble envío
 * las necesita). Lo demás falla en cerrado.
 *
 * El token solo se manda a 127.0.0.1, localhost o [::1]; una URL de otro host
 * falla sin hacer la petición. Las redirecciones no se siguen. El valor lo fija
 * playwright.config.ts en process.env (los workers lo heredan) y es el mismo
 * que recibe el webServer. Nunca se imprime: si falta o es corto, la fixture
 * falla sin mostrarlo.
 *
 * Los specs que usan `request` importan `test` y `expect` de aquí, no de
 * '@playwright/test'. No usar `page.request` ni `context.request`.
 */
const MIN_KEY_LENGTH = 32;
const DEFAULT_TIMEOUT_MS = 30_000;
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]']);

type RequestOptions = {
  method?: string;
  headers?: Record<string, string>;
  data?: unknown;
  params?: Record<string, string | number | boolean>;
  timeout?: number;
};

export type ApiResponse = {
  status(): number;
  ok(): boolean;
  statusText(): string;
  url(): string;
  headers(): Record<string, string>;
  headersArray(): Array<{ name: string; value: string }>;
  body(): Promise<Buffer>;
  text(): Promise<string>;
  json(): Promise<any>;
  dispose(): Promise<void>;
};

export type ApiClient = {
  fetch(url: string, options?: RequestOptions): Promise<ApiResponse>;
  get(url: string, options?: RequestOptions): Promise<ApiResponse>;
  post(url: string, options?: RequestOptions): Promise<ApiResponse>;
  put(url: string, options?: RequestOptions): Promise<ApiResponse>;
  patch(url: string, options?: RequestOptions): Promise<ApiResponse>;
  delete(url: string, options?: RequestOptions): Promise<ApiResponse>;
  head(url: string, options?: RequestOptions): Promise<ApiResponse>;
  dispose(): Promise<void>;
};

/** Cliente HTTP sin traza de Playwright, con X-API-Key solo hacia loopback. */
export function createApiClient(baseURL: string | undefined, key: string): ApiClient {
  const cookies = new Map<string, Map<string, string>>(); // host:port → nombre → valor
  let disposed = false;

  async function send(url: string, options: RequestOptions = {}): Promise<ApiResponse> {
    if (disposed) throw new Error('El cliente de la API ya está cerrado');
    const target = new URL(url, baseURL);
    if (!LOOPBACK.has(target.hostname) || !/^https?:$/.test(target.protocol)) {
      throw new Error(`El cliente de la API solo habla con 127.0.0.1, localhost o [::1] (pedido: ${target.protocol}//${target.hostname})`);
    }
    for (const [k, v] of Object.entries(options.params ?? {})) target.searchParams.set(k, String(v));

    const headers = new Headers(options.headers ?? {});
    let body: string | Buffer | undefined;
    if (options.data !== undefined) {
      if (typeof options.data === 'string' || Buffer.isBuffer(options.data)) {
        body = options.data as string | Buffer;
      } else {
        body = JSON.stringify(options.data);
        if (!headers.has('content-type')) headers.set('content-type', 'application/json');
      }
    }
    const jar = cookies.get(target.host);
    if (jar?.size && !headers.has('cookie')) {
      headers.set('cookie', [...jar].map(([n, v]) => `${n}=${v}`).join('; '));
    }
    headers.set('x-api-key', key);

    const res = await fetch(target, {
      method: (options.method ?? 'GET').toUpperCase(),
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(options.timeout || DEFAULT_TIMEOUT_MS),
    });

    const setCookies = res.headers.getSetCookie();
    for (const sc of setCookies) {
      const [pair] = sc.split(';');
      const eq = pair.indexOf('=');
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const hostJar = cookies.get(target.host) ?? new Map<string, string>();
      if (/;\s*max-age=0\b/i.test(sc) || /;\s*expires=Thu, 01 Jan 1970/i.test(sc)) hostJar.delete(name);
      else hostJar.set(name, value);
      cookies.set(target.host, hostJar);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    const headersArray: Array<{ name: string; value: string }> = [];
    res.headers.forEach((value, name) => {
      if (name !== 'set-cookie') headersArray.push({ name, value });
    });
    for (const value of setCookies) headersArray.push({ name: 'set-cookie', value });
    const flat: Record<string, string> = {};
    for (const { name, value } of headersArray) flat[name] = name in flat ? `${flat[name]}\n${value}` : value;

    return {
      status: () => res.status,
      ok: () => res.status >= 200 && res.status <= 299,
      statusText: () => res.statusText,
      url: () => target.toString(),
      headers: () => ({ ...flat }),
      headersArray: () => headersArray.map((h) => ({ ...h })),
      body: async () => buf,
      text: async () => buf.toString('utf8'),
      json: async () => JSON.parse(buf.toString('utf8')),
      dispose: async () => {},
    };
  }

  const withMethod = (method: string) => (url: string, options: RequestOptions = {}) => send(url, { ...options, method });
  return {
    fetch: (url, options) => send(url, options),
    get: withMethod('GET'),
    post: withMethod('POST'),
    put: withMethod('PUT'),
    patch: withMethod('PATCH'),
    delete: withMethod('DELETE'),
    head: withMethod('HEAD'),
    dispose: async () => {
      disposed = true;
      cookies.clear();
    },
  };
}

export async function apiRequestFixture(
  { baseURL }: { baseURL: string | undefined },
  use: (ctx: APIRequestContext) => Promise<void>,
): Promise<void> {
  const key = process.env.WEBOS_API_KEY;
  if (!key || key.length < MIN_KEY_LENGTH) {
    throw new Error(
      `WEBOS_API_KEY falta o tiene menos de ${MIN_KEY_LENGTH} caracteres; la genera playwright.config.ts (ver docs/seguridad-api-local.md).`,
    );
  }
  const client = createApiClient(baseURL, key);
  try {
    // Los specs tipan `request` como APIRequestContext; el cliente cubre el
    // subconjunto que usan (ver arriba) y falla en cerrado con lo demás.
    await use(client as unknown as APIRequestContext);
  } finally {
    await client.dispose();
  }
}

export const test = base.extend<{ request: APIRequestContext }>({
  request: async ({ baseURL }, use) => {
    await apiRequestFixture({ baseURL }, use);
  },
});

export { expect };
