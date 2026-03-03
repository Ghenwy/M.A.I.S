import type { VirtualFileSystem } from './types';

/**
 * Seeds the VFS with demo content so the terminal and file explorer
 * show meaningful data on first boot.
 */
export async function seedVFS(vfs: VirtualFileSystem): Promise<void> {
  // Only seed if VFS is empty (first boot)
  const rootList = await vfs.list('/home');
  if (rootList.ok && rootList.data && rootList.data.length > 0) {
    return; // Already has content — skip seed
  }

  const files: Array<[string, string]> = [
    // Home structure
    ['/home/user/README.md', [
      '# MAIS WebOS',
      '',
      'Welcome to MAIS WebOS — a browser-based operating system.',
      '',
      '## Quick Start',
      '- Open Terminal and type `help` for available commands',
      '- Use `ls` to list files, `cat` to read them',
      '- Open File Explorer to browse visually',
      '',
      'Version: 1.0.0 | MAIS+ Framework v10.2.2',
    ].join('\n')],

    // Documents
    ['/home/user/Documents/notes.txt', [
      'Project Notes',
      '=============',
      'Date: 2026-03-02',
      '',
      '- WebOS UI polish complete',
      '- Window chrome: traffic light buttons, drag, resize',
      '- Terminal: 24 commands available (help, ls, cat, cd, etc.)',
      '- Monitor: CPU, Memory, Disk metrics',
    ].join('\n')],

    ['/home/user/Documents/todo.txt', [
      '[ ] Review system monitor metrics',
      '[ ] Configure network settings',
      '[x] Set up user profile',
      '[x] Install terminal fonts',
    ].join('\n')],

    // Config
    ['/home/user/.config/settings.json', JSON.stringify({
      theme: 'light',
      locale: 'en-US',
      terminal: { fontSize: 13, fontFamily: 'JetBrains Mono' },
      dock: { autohide: true, position: 'bottom' },
    }, null, 2)],

    // System info
    ['/etc/hostname', 'mais-webos'],
    ['/etc/os-release', [
      'NAME="MAIS WebOS"',
      'VERSION="1.0.0"',
      'ID=mais-webos',
      'PRETTY_NAME="MAIS WebOS 1.0.0"',
      'HOME_URL="https://mais.plus"',
    ].join('\n')],

    // Logs
    ['/var/log/boot.log', [
      '[boot] VFS initialized — backend: memory',
      '[boot] Shell components mounted',
      '[boot] Window Manager ready',
      '[boot] Event Bus connected',
      '[boot] MAIS WebOS ready',
    ].join('\n')],

    // Dev
    ['/home/user/Projects/hello.js', [
      '// Hello World — MAIS WebOS',
      'function greet(name) {',
      '  return `Hello, ${name}! Welcome to MAIS WebOS.`;',
      '}',
      '',
      'console.log(greet("Developer"));',
    ].join('\n')],

    ['/home/user/Projects/package.json', JSON.stringify({
      name: 'mais-webos-demo',
      version: '1.0.0',
      description: 'MAIS WebOS demo project',
      main: 'hello.js',
    }, null, 2)],

    // Pictures placeholder
    ['/home/user/Pictures/wallpapers.txt', 'Wallpapers directory — drop images here.'],

    // Downloads placeholder
    ['/home/user/Downloads/.keep', ''],
  ];

  for (const [path, content] of files) {
    await vfs.write(path, content);
  }
}
