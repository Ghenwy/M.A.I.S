import type { FSEntry, FSError } from '../vfs/types';

export interface WindowOpenEvent {
  appId: string;
  windowId: string;
  title: string;
  bounds: DOMRect;
}

export interface WindowCloseEvent {
  windowId: string;
  appId: string;
}

export interface WindowFocusEvent {
  windowId: string;
  previousWindowId: string | null;
  title: string;
}

export interface ThemeChangeEvent {
  mode: 'light' | 'dark';
}

export interface VFSChangeEvent {
  path: string;
  type: 'created' | 'modified' | 'deleted' | 'moved';
  entry?: FSEntry;
}

export interface NotificationEvent {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  duration?: number;
  actions?: Array<{ label: string; action: string }>;
}

export interface LaunchAppEvent {
  appId: string;
  args?: Record<string, unknown>;
  filePath?: string;
}

export interface DockPositionChangeEvent {
  position: 'bottom' | 'left' | 'right';
}

export interface AuditRecommendationEvent {
  priority: number;
  action: string;
  impact: string;
  effort: 'low' | 'medium' | 'high';
  category: string;
}

export interface OSEvents {
  'window:open': WindowOpenEvent;
  'window:close': WindowCloseEvent;
  'window:focus': WindowFocusEvent;
  'window:minimize': { windowId: string };
  'window:maximize': { windowId: string };
  'window:restore': { windowId: string };
  'theme:change': ThemeChangeEvent;
  'vfs:change': VFSChangeEvent;
  'vfs:error': FSError;
  'notification:show': NotificationEvent;
  'notification:dismiss': { id: string };
  'app:launch': LaunchAppEvent;
  'app:quit': { appId: string; windowId: string };
  'dock:position:change': DockPositionChangeEvent;
  'os:boot': { timestamp: number };
  'os:shutdown': { reason: string };
  'search:open': void;
  'search:close': void;
  'desktop:organize': {};
  'desktop:refresh': {};
  'desktop:reset-position': { appId: string };
  'desktop:rename': { appId: string };
  'desktop:remove-icon': { appId: string };
  'desktop:select': { appId: string; cell: HTMLElement };
  'audit:apply-fix': AuditRecommendationEvent;
  'audit:defer': AuditRecommendationEvent;
}

export interface EventBus {
  emit<K extends keyof OSEvents>(event: K, data: OSEvents[K]): void;
  on<K extends keyof OSEvents>(
    event: K,
    handler: (data: OSEvents[K]) => void,
  ): () => void;
  once<K extends keyof OSEvents>(
    event: K,
    handler: (data: OSEvents[K]) => void,
  ): void;
}
