import { watch as chokidarWatch, type FSWatcher } from 'chokidar';
import type { WatcherPort, WatchEvent, WatchEventType } from '../../ports/outbound/WatcherPort.js';

export class ChokidarWatcherAdapter implements WatcherPort {
  private watcher: FSWatcher | null = null;

  watch(paths: readonly string[], onEvent: (event: WatchEvent) => void): void {
    if (this.watcher) {
      return;
    }

    this.watcher = chokidarWatch([...paths], {
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 200, pollInterval: 100 },
    });

    const makeHandler = (type: WatchEventType) => (filePath: string) => {
      const watchEvent: WatchEvent = {
        type,
        path: filePath,
        timestamp: new Date().toISOString(),
      };
      onEvent(watchEvent);
    };

    this.watcher.on('change', makeHandler('change'));
    this.watcher.on('add', makeHandler('add'));
    this.watcher.on('unlink', makeHandler('unlink'));
  }

  async stop(): Promise<void> {
    if (this.watcher) {
      await this.watcher.close();
      this.watcher = null;
    }
  }
}
