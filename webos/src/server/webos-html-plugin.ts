/**
 * The only Vite plugin of WebOS besides Svelte: it injects WEBOS_ROOT (the MAIS
 * root) into index.html, and refuses to start under plain `vite dev`.
 *
 * The /api routes, the guard and the WebSockets belong to the WebOS server
 * (webos/server/main.ts), which runs Vite inside it in middlewareMode. Under
 * `vite dev` Vite owns the port and none of that would be there.
 */
import type { Plugin } from 'vite';
import * as path from 'node:path';

export function webosHtmlPlugin(): Plugin {
  // Vite runs with webos/ as the working directory (server/main.ts sets it).
  const maisRoot = path.resolve('..');

  return {
    name: 'mais-webos-html',
    transformIndexHtml(html) {
      return html.replace(
        '<head>',
        `<head>\n  <script>window.WEBOS_ROOT=${JSON.stringify(maisRoot)};</script>`
      );
    },
    configureServer(server) {
      if (server.httpServer) {
        throw new Error(
          'mais-webos-html: WebOS needs its own server for the /api routes and their guard. ' +
          'Start it with `pnpm dev` (node server/main.ts), not `vite dev`.'
        );
      }
    },
  };
}
