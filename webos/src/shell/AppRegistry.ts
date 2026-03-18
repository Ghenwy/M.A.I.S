/**
 * AppRegistry — Hexagonal port for app loading (ARCH-01).
 * Extracts APP_LOADERS and buildAppProps from Boot.ts into a single
 * testable, injectable adapter. BUILT_IN_APPS in Dock.ts remains
 * the manifest source of truth.
 */

import type { AppManifest } from '../apps/types';
import type { EventBus } from '../ipc/types';
import type { VirtualFileSystem } from '../vfs/types';
import { BUILT_IN_APPS } from './Dock';
import { StateStore } from '../wm/StateStore';

// ---------------------------------------------------------------------------
// Port types (public interface)
// ---------------------------------------------------------------------------

export interface AppConfig {
  manifest: AppManifest;
  loader: () => Promise<unknown>;
  props: Record<string, unknown>;
}

export interface AppRegistry {
  load(appId: string): AppConfig | null;
  getAll(): AppConfig[];
}

// ---------------------------------------------------------------------------
// Component loaders (moved from Boot.ts)
// ---------------------------------------------------------------------------

type ComponentLoader = () => Promise<unknown>;

const APP_LOADERS: Record<string, ComponentLoader> = {
  'terminal':       () => import('../apps/terminal/Terminal.svelte'),
  'file-explorer':  () => import('../apps/file-explorer/FileExplorer.svelte'),
  'text-editor':    () => import('../apps/text-editor/TextEditor.svelte'),
  'calculator':     () => import('../apps/calculator/Calculator.svelte'),
  'image-viewer':   () => import('../apps/image-viewer/ImageViewer.svelte'),
  'system-monitor': () => import('../apps/system-monitor/SystemMonitor.svelte'),
  'preferences':    () => import('../apps/preferences/Preferences.svelte'),
  'mais-dashboard': () => import('../apps/mais-dashboard/MaisDashboard.svelte'),
  'maistack':       () => import('../apps/maistack/MaiStack.svelte'),
  'maistack-git':   () => import('../apps/maistack/MaiStackGit.svelte'),
  'mais-audit':     () => import('../apps/mais-audit/MaisAudit.svelte'),
};

// ---------------------------------------------------------------------------
// Adapter — BuiltInAppRegistry
// ---------------------------------------------------------------------------

function buildRuntimeProps(
  appId: string,
  vfs: VirtualFileSystem,
  bus: EventBus,
  args?: Record<string, unknown>,
): Record<string, unknown> {
  switch (appId) {
    case 'terminal':
      return { vfs, bus, windowId: args?._windowId };
    case 'file-explorer':
      return { vfs, bus };
    case 'text-editor':
      return { vfs, filePath: args?.filePath };
    case 'image-viewer':
      return {
        imageList: args?.filePath ? [args.filePath] : (args?.imageList ?? []),
      };
    case 'system-monitor':
      return { wmState: StateStore.getState(), bus };
    case 'preferences':
      return { bus };
    case 'mais-dashboard':
      return { bus, windowId: args?._windowId };
    case 'maistack':
      return { bus, windowId: args?._windowId };
    case 'maistack-git':
      return { bus, windowId: args?._windowId };
    case 'mais-audit':
      return { bus, windowId: args?._windowId };
    case 'calculator':
    default:
      return {};
  }
}

// Concrete adapter satisfying the AppRegistry port plus the Boot.ts-only
// buildRuntimeProps extension (not on the interface — implementation detail).
export const BuiltInAppRegistry: AppRegistry & {
  buildRuntimeProps(
    appId: string,
    vfs: VirtualFileSystem,
    bus: EventBus,
    args?: Record<string, unknown>,
  ): Record<string, unknown>;
} = {
  load(appId: string): AppConfig | null {
    const manifest = BUILT_IN_APPS.find((m) => m.id === appId);
    const loader = APP_LOADERS[appId];
    if (!manifest || !loader) return null;
    return { manifest, loader, props: {} };
  },

  getAll(): AppConfig[] {
    return BUILT_IN_APPS.map((manifest) => ({
      manifest,
      loader: APP_LOADERS[manifest.id],
      props: {},
    })).filter((entry) => entry.loader !== undefined);
  },

  buildRuntimeProps,
};
