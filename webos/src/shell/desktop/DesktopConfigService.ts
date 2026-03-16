/**
 * Desktop Configuration Service - Persists desktop icon positions and settings
 * @module shell/desktop
 */

import type { VirtualFileSystem } from '../../vfs/types';
import type { DesktopConfig, DesktopIconPosition } from './types';
import { DEFAULT_DESKTOP_CONFIG } from './types';

const CONFIG_FILENAME = 'desktop-config.json';

export class DesktopConfigService {
  private config: DesktopConfig = { ...DEFAULT_DESKTOP_CONFIG };
  private vfs: VirtualFileSystem | null = null;
  private listeners: Set<(config: DesktopConfig) => void> = new Set();
  private initialized = false;

  private getConfigPath(): string {
    return `~/user-data/${CONFIG_FILENAME}`;
  }

  async init(vfs: VirtualFileSystem): Promise<void> {
    if (this.initialized) return;
    this.vfs = vfs;
    await this.load();
    this.initialized = true;
  }

  async load(): Promise<void> {
    if (!this.vfs) {
      console.warn('[DesktopConfigService] VFS not initialized');
      return;
    }

    const result = await this.vfs.readText(this.getConfigPath());
    if (result.ok && result.data) {
      try {
        const parsed = JSON.parse(result.data);
        this.config = { ...DEFAULT_DESKTOP_CONFIG, ...parsed };
      } catch (e) {
        console.warn('[DesktopConfigService] Failed to parse config, using defaults:', e);
        this.config = { ...DEFAULT_DESKTOP_CONFIG };
      }
    } else {
      // First run - no config exists yet
      this.config = { ...DEFAULT_DESKTOP_CONFIG };
    }
    this.notify();
  }

  async persist(): Promise<void> {
    if (!this.vfs) {
      console.warn('[DesktopConfigService] Cannot persist: VFS not initialized');
      return;
    }

    try {
      await this.vfs.write(this.getConfigPath(), JSON.stringify(this.config, null, 2));
    } catch (e) {
      console.error('[DesktopConfigService] Failed to persist config:', e);
    }
  }

  getIconPosition(appId: string): DesktopIconPosition | undefined {
    return this.config.iconPositions.find(p => p.appId === appId);
  }

  getAllIconPositions(): DesktopIconPosition[] {
    return [...this.config.iconPositions];
  }

  async setIconPosition(appId: string, x: number, y: number): Promise<void> {
    const existing = this.config.iconPositions.findIndex(p => p.appId === appId);
    const position: DesktopIconPosition = { appId, x, y };

    if (existing >= 0) {
      this.config.iconPositions[existing] = position;
    } else {
      this.config.iconPositions.push(position);
    }

    await this.persist();
    this.notify();
  }

  async removeIconPosition(appId: string): Promise<void> {
    this.config.iconPositions = this.config.iconPositions.filter(p => p.appId !== appId);
    await this.persist();
    this.notify();
  }

  getConfig(): DesktopConfig {
    return { ...this.config };
  }

  isSnapToGrid(): boolean {
    return this.config.snapToGrid;
  }

  getGridSize(): number {
    return this.config.gridSize;
  }

  async setSnapToGrid(enabled: boolean): Promise<void> {
    this.config.snapToGrid = enabled;
    await this.persist();
    this.notify();
  }

  subscribe(listener: (config: DesktopConfig) => void): () => void {
    this.listeners.add(listener);
    listener(this.getConfig());
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const snapshot = this.getConfig();
    this.listeners.forEach(l => {
      try {
        l(snapshot);
      } catch (e) {
        console.error('[DesktopConfigService] Listener error:', e);
      }
    });
  }

  destroy(): void {
    this.listeners.clear();
    this.initialized = false;
  }
}

export const desktopConfigService = new DesktopConfigService();
