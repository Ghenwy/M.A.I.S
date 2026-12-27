/**
 * The only Vite plugin of WebOS besides Svelte: under the dev server it injects
 * WEBOS_ROOT (the MAIS root) into index.html, and it refuses to start under
 * plain `vite dev`.
 *
 * The /api routes, the guard and the WebSockets belong to the WebOS server
 * (webos/server/main.ts), which runs Vite inside it in middlewareMode. Under
 * `vite dev` Vite owns the port and none of that would be there.
 *
 * The injection only runs while serving: a build must not bake the build
 * machine's path into dist/index.html. `pnpm start` injects it at serve time
 * (src/server/dist-app.ts) with the same function.
 */
import type { Plugin } from 'vite';
import * as path from 'node:path';

export function injectWebosRoot(html: string, maisRoot: string): string {
  // `<` escaped so that no path can close the script element.
  const literal = JSON.stringify(maisRoot).replaceAll('<', '\\u003c');
  const script = `<script>window.WEBOS_ROOT=${literal};</script>`;
  return html.replace('<head>', `<head>\n  ${script}`);
}

export function webosHtmlPlugin(): Plugin {
  // Vite runs with webos/ as the working directory (server/main.ts sets it).
  const maisRoot = path.resolve('..');

  return {
    name: 'mais-webos-html',
    apply: 'serve',
    transformIndexHtml(html) {
      return injectWebosRoot(html, maisRoot);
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
