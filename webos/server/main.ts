/**
 * Entry point of the WebOS server. Run: `node server/main.ts` from webos/, or
 * `node webos/server/main.ts` from anywhere (Node 24 strips the types).
 * `--dist` serves the build in dist/ without Vite (`pnpm start`); without it
 * the UI comes from Vite (`pnpm dev`).
 *
 * Several route modules resolve their data paths from the working directory
 * when they load (audit reports and scheduler config, Z.AI settings), so the
 * working directory is set to webos/ BEFORE they load: start.ts and everything
 * it imports come in through a dynamic import, after process.chdir.
 */
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveListenConfig } from './listen-config.ts';

async function main(): Promise<void> {
  const listenConfig = resolveListenConfig(process.env);
  const serverDir = path.dirname(fileURLToPath(import.meta.url));
  const webosRoot = path.dirname(serverDir);
  process.chdir(webosRoot);

  const { startServer } = await import('./start.ts');
  const serveDist = process.argv.includes('--dist');
  await startServer({ webosRoot, listenConfig, serveDist });
}

main().catch((error: unknown) => {
  console.error('[webos-server] startup failed:', error);
  process.exit(1);
});
