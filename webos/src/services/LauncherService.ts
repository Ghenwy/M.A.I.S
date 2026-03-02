import type { EventBus } from '../ipc/types';
import type { AppManifest } from '../apps/types';

export interface RunningApp {
  appId: string;
  windowId: string;
  launchedAt: number;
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

    // Passive tracking via WM window lifecycle events
    bus.on('window:open', ({ appId, windowId }) => {
      if (this.running.has(windowId)) return;
      this.running.set(windowId, {
        appId,
        windowId,
        launchedAt: Date.now(),
      });
      this.notify();
    });

    bus.on('window:close', ({ windowId }) => {
      if (!this.running.has(windowId)) return;
      this.running.delete(windowId);
      this.notify();
    });
  }

  registerManifest(manifest: AppManifest): void {
    this.manifests.set(manifest.id, manifest);
  }

  launch(appId: string, args?: Record<string, unknown>): void {
    this.bus?.emit('app:launch', { appId, args });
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
