import type { EventBus } from '../ipc/types';
import type { AppManifest } from '../apps/types';

export interface RunningApp {
  appId: string;
  windowId: string;
  launchedAt: number;
  args?: Record<string, unknown>;
}

type RunningListener = (apps: RunningApp[]) => void;

class LauncherServiceImpl {
  private bus: EventBus | null = null;
  private manifests: Map<string, AppManifest> = new Map();
  private running: Map<string, RunningApp> = new Map();
  private listeners: Set<RunningListener> = new Set();

  init(bus: EventBus, manifests: AppManifest[]): void {
    this.bus = bus;
    manifests.forEach((m) => this.manifests.set(m.id, m));

    bus.on('app:launch', ({ appId, args, filePath }) => {
      this.launch(appId, { ...args, ...(filePath ? { filePath } : {}) });
    });

    bus.on('app:quit', ({ appId, windowId }) => {
      this.quit(appId, windowId);
    });

    bus.on('window:close', ({ windowId, appId }) => {
      this.quit(appId, windowId);
    });
  }

  registerManifest(manifest: AppManifest): void {
    this.manifests.set(manifest.id, manifest);
  }

  launch(appId: string, args?: Record<string, unknown>): void {
    const manifest = this.manifests.get(appId);
    if (!manifest) {
      console.warn(`[LauncherService] Unknown app: ${appId}`);
      return;
    }

    const windowId = `${appId}-${Date.now()}`;
    const entry: RunningApp = {
      appId,
      windowId,
      launchedAt: Date.now(),
      args,
    };

    this.running.set(windowId, entry);
    this.notify();

    this.bus?.emit('window:open', {
      appId,
      windowId,
      title: manifest.name,
      bounds: new DOMRect(
        Math.round((window.innerWidth - manifest.windowDefaults.width) / 2),
        Math.round((window.innerHeight - manifest.windowDefaults.height) / 2),
        manifest.windowDefaults.width,
        manifest.windowDefaults.height,
      ),
    });
  }

  quit(appId: string, windowId: string): void {
    if (!this.running.has(windowId)) return;
    this.running.delete(windowId);
    this.notify();
    this.bus?.emit('app:quit', { appId, windowId });
  }

  getRunning(): RunningApp[] {
    return Array.from(this.running.values());
  }

  getManifests(): AppManifest[] {
    return Array.from(this.manifests.values());
  }

  isRunning(appId: string): boolean {
    return Array.from(this.running.values()).some((r) => r.appId === appId);
  }

  subscribe(listener: RunningListener): () => void {
    this.listeners.add(listener);
    listener(this.getRunning());
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const snapshot = this.getRunning();
    this.listeners.forEach((l) => l(snapshot));
  }
}

export const LauncherService = new LauncherServiceImpl();
