import { z } from 'zod';
import chokidar from 'chokidar';

const InputSchema = z.object({
  paths: z.array(z.string().min(1)).min(1),
  debounceMs: z.number().int().positive().optional(),
});

/**
 * Creates a file watcher that emits JSON events to stdout.
 * Long-running daemon with graceful shutdown on SIGINT/SIGTERM.
 * @param {string[]} paths
 * @param {number} [debounceMs]
 * @returns {{ stop: () => Promise<void> }}
 */
export function createWatcher(paths, debounceMs) {
  const watcherOptions = {
    persistent: true,
    ignoreInitial: true,
  };

  const watcher = chokidar.watch(paths, watcherOptions);

  const emitEvent = (type, filePath) => {
    const event = { type, path: filePath, timestamp: new Date().toISOString() };
    process.stdout.write(JSON.stringify(event) + '\n');
  };

  watcher.on('change', (filePath) => emitEvent('change', filePath));
  watcher.on('add', (filePath) => emitEvent('add', filePath));
  watcher.on('unlink', (filePath) => emitEvent('unlink', filePath));

  const stop = () => watcher.close().then(() => undefined);

  return { stop };
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const pathArgs = process.argv.slice(2).filter(a => !a.startsWith('--'));
  const debounceArg = process.argv.find(a => a.startsWith('--debounce='));
  const debounceMs = debounceArg ? parseInt(debounceArg.split('=')[1], 10) : undefined;

  let input;
  try {
    input = InputSchema.parse({ paths: pathArgs, debounceMs });
  } catch (err) {
    console.error(JSON.stringify({ error: err.message, code: 'WATCHER_ERR_001' }));
    process.exit(1);
  }

  const { stop } = createWatcher(input.paths, input.debounceMs);

  const handleSignal = (signal) => {
    stop()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  };

  process.on('SIGINT', () => handleSignal('SIGINT'));
  process.on('SIGTERM', () => handleSignal('SIGTERM'));
}
