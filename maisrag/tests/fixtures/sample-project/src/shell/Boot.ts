// Fake Boot.ts for testing -- 50 lines
export class Boot {
  static async init(): Promise<void> {
    await Boot.initWM();
    await Boot.initVFS();
    await Boot.initShell();
  }
  private static async initWM(): Promise<void> { /* wm init */ }
  private static async initVFS(): Promise<void> { /* vfs init */ }
  private static async initShell(): Promise<void> { /* shell init */ }
}

export const APP_LOADERS: Record<string, () => Promise<unknown>> = {
  terminal: () => Promise.resolve({ default: 'Terminal' }),
  filemanager: () => Promise.resolve({ default: 'FileManager' }),
  browser: () => Promise.resolve({ default: 'Browser' }),
  settings: () => Promise.resolve({ default: 'Settings' }),
  editor: () => Promise.resolve({ default: 'Editor' }),
};

export function buildAppProps(appId: string): Record<string, unknown> {
  switch (appId) {
    case 'terminal': return { fontSize: 14, theme: 'dark' };
    case 'filemanager': return { rootPath: '/', showHidden: false };
    case 'browser': return { homepage: 'about:blank' };
    default: return {};
  }
}
// padding lines to reach 50
// line 34
// line 35
// line 36
// line 37
// line 38
// line 39
// line 40
// line 41
// line 42
// line 43
// line 44
// line 45
// line 46
// line 47
// line 48
// line 49
