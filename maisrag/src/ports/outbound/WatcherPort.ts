export type WatchEventType = 'change' | 'add' | 'unlink';

export interface WatchEvent {
  readonly type: WatchEventType;
  readonly path: string;
  readonly timestamp: string;
}

export interface WatcherPort {
  watch(paths: readonly string[], onEvent: (event: WatchEvent) => void): void;
  stop(): Promise<void>;
}
