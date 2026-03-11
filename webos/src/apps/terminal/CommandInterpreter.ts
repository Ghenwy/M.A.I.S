import type { VirtualFileSystem } from '../../vfs/types';

interface CommandResult {
  output: string;
  newPath?: string;
}

export default class CommandInterpreter {
  private historyRef: string[] = [];
  private envVars: Map<string, string> = new Map([
    ['PATH', '/usr/bin:/bin'],
    ['HOME', '/home'],
    ['USER', 'user'],
    ['SHELL', '/bin/bash'],
  ]);
  private processList: Array<{ pid: number; name: string; cpu: number; mem: number }> = [
    { pid: 1, name: 'init', cpu: 0.0, mem: 4096 },
    { pid: 2, name: 'kernel', cpu: 0.1, mem: 8192 },
    { pid: 10, name: 'wm', cpu: 1.2, mem: 32768 },
    { pid: 11, name: 'vfs', cpu: 0.4, mem: 16384 },
    { pid: 12, name: 'eventbus', cpu: 0.2, mem: 8192 },
  ];

  constructor(private vfs: VirtualFileSystem) {}

  setHistory(history: string[]): void {
    this.historyRef = history;
  }

  setProcessList(list: Array<{ pid: number; name: string; cpu: number; mem: number }>): void {
    this.processList = list;
  }

  setSystemInfo(info: { user?: string; homeDir?: string; hostname?: string }): void {
    if (info.user) this.envVars.set('USER', info.user);
    if (info.homeDir) this.envVars.set('HOME', info.homeDir);
    if (info.hostname) this.envVars.set('HOSTNAME', info.hostname);
  }

  /** Resolve a potentially relative path against the current working directory */
  private resolvePath(target: string, cwd: string): string {
    if (!target) return cwd;
    if (target === '~') return this.envVars.get('HOME') || '/home';
    if (target.startsWith('~/')) {
      return (this.envVars.get('HOME') || '/home') + target.slice(1);
    }
    if (target.startsWith('/')) return this.normalizePath(target);
    // Relative path
    const base = cwd.endsWith('/') ? cwd : cwd + '/';
    return this.normalizePath(base + target);
  }

  private normalizePath(p: string): string {
    const parts = p.split('/').filter(Boolean);
    const stack: string[] = [];
    for (const part of parts) {
      if (part === '.') continue;
      if (part === '..') { stack.pop(); continue; }
      stack.push(part);
    }
    return '/' + stack.join('/');
  }

  async execute(command: string, currentPath: string): Promise<CommandResult> {
    const tokens = command.split(/\s+/).filter(t => t.length > 0);
    if (tokens.length === 0) {
      return { output: '' };
    }

    const [cmd, ...args] = tokens;
    const resolve = (arg: string) => this.resolvePath(arg, currentPath);

    if (this.isShellCommand(cmd)) {
      return this.executeShellCommand(cmd, args, currentPath);
    }

    if (this.isFileCommand(cmd)) {
      return this.executeFileCommand(cmd, args, resolve, currentPath);
    }

    if (this.isSystemCommand(cmd)) {
      return this.executeSystemCommand(cmd, args, currentPath);
    }

    return this.handleSystemCommand(cmd, args, currentPath);
  }

  private isShellCommand(cmd: string): boolean {
    const shellCommands = new Set(['help', 'pwd', 'echo', 'clear', 'history', 'env', 'ps', 'exit']);
    return shellCommands.has(cmd);
  }

  private isFileCommand(cmd: string): boolean {
    const fileCommands = new Set(['ls', 'dir', 'cat', 'mkdir', 'cd', 'rm', 'stat', 'touch', 'tree', 'rmdir', 'cp', 'mv', 'head', 'tail', 'grep', 'wc']);
    return fileCommands.has(cmd);
  }

  private isSystemCommand(cmd: string): boolean {
    const systemCommands = new Set(['export']);
    return systemCommands.has(cmd);
  }

  private executeShellCommand(cmd: string, args: string[], currentPath: string): CommandResult {
    switch (cmd) {
      case 'help':
        return this.handleHelp();
      case 'pwd':
        return { output: currentPath };
      case 'echo':
        return { output: args.join(' ') };
      case 'clear':
        return { output: '__CLEAR__' };
      case 'history':
        return this.handleHistory();
      case 'env':
        return this.handleEnv();
      case 'ps':
        return this.handlePs();
      default:
        return { output: `command not found: ${cmd}` };
    }
  }

  private executeFileCommand(cmd: string, args: string[], resolve: (arg: string) => string, currentPath: string): Promise<CommandResult> {
    // Group commands by functionality to reduce complexity
    if (this.isListCommand(cmd)) {
      return this.executeListCommand(cmd, args, resolve, currentPath);
    }
    if (this.isSingleFileCommand(cmd)) {
      return this.executeSingleFileCommand(cmd, args, resolve);
    }
    if (this.isDualFileCommand(cmd)) {
      return this.executeDualFileCommand(cmd, args, resolve);
    }
    if (this.isContentCommand(cmd)) {
      return this.executeContentCommand(cmd, args, resolve, currentPath);
    }
    if (cmd === 'cd') {
      return this.handleCd(args[0] || '', currentPath);
    }
    if (cmd === 'tree') {
      return this.handleTree(args[0] ? resolve(args[0]) : currentPath, '');
    }
    return Promise.resolve({ output: `command not found: ${cmd}` });
  }

  private isListCommand(cmd: string): boolean {
    return ['ls', 'dir'].includes(cmd);
  }

  private isSingleFileCommand(cmd: string): boolean {
    return ['cat', 'mkdir', 'rm', 'stat', 'touch', 'rmdir'].includes(cmd);
  }

  private isDualFileCommand(cmd: string): boolean {
    return ['cp', 'mv'].includes(cmd);
  }

  private isContentCommand(cmd: string): boolean {
    return ['head', 'tail', 'grep', 'wc'].includes(cmd);
  }

  private executeListCommand(_cmd: string, args: string[], resolve: (arg: string) => string, currentPath: string): Promise<CommandResult> {
    return this.handleList(args[0] ? resolve(args[0]) : currentPath);
  }

  private executeSingleFileCommand(cmd: string, args: string[], resolve: (arg: string) => string): Promise<CommandResult> {
    const file = args[0] ? resolve(args[0]) : '';
    switch (cmd) {
      case 'cat': return this.handleCat(file);
      case 'mkdir': return this.handleMkdir(file);
      case 'rm': return this.handleRm(file);
      case 'stat': return this.handleStat(file);
      case 'touch': return this.handleTouch(file);
      case 'rmdir': return this.handleRmdir(file);
      default: return Promise.resolve({ output: `command not found: ${cmd}` });
    }
  }

  private executeDualFileCommand(cmd: string, args: string[], resolve: (arg: string) => string): Promise<CommandResult> {
    const file = args[0] ? resolve(args[0]) : '';
    const file2 = args[1] ? resolve(args[1]) : '';
    switch (cmd) {
      case 'cp': return this.handleCp(file, file2);
      case 'mv': return this.handleMv(file, file2);
      default: return Promise.resolve({ output: `command not found: ${cmd}` });
    }
  }

  private executeContentCommand(cmd: string, args: string[], resolve: (arg: string) => string, currentPath: string): Promise<CommandResult> {
    switch (cmd) {
      case 'head': return this.handleHead(args, currentPath);
      case 'tail': return this.handleTail(args, currentPath);
      case 'grep': return this.handleGrep(args[0] || '', args[1] ? resolve(args[1]) : '');
      case 'wc': return this.handleWc(args[0] ? resolve(args[0]) : '');
      default: return Promise.resolve({ output: `command not found: ${cmd}` });
    }
  }

  private executeSystemCommand(cmd: string, args: string[], currentPath: string): Promise<CommandResult> {
    switch (cmd) {
      case 'export':
        return Promise.resolve(this.handleExport(args[0] || ''));
      default:
        return this.handleSystemCommand(cmd, args, currentPath);
    }
  }

  private handleHelp(): CommandResult {
    const help = `Available Commands:
  help               Show this help message
  pwd                Print working directory
  ls [path]          List directory contents
  cat [file]         Display file contents
  echo [text]        Print text
  mkdir [path]       Create directory
  cd [path]          Change directory
  rm [path]          Delete file or directory
  stat [path]        Show file metadata
  touch [file]       Create empty file
  clear              Clear terminal
  tree [path]        Recursive directory listing
  rmdir [path]       Delete empty directory
  cp [src] [dst]     Copy file
  mv [src] [dst]     Move file
  head [file] [-n N] Show first N lines (default 10)
  tail [file] [-n N] Show last N lines (default 10)
  history            Show command history
  env                Show environment variables
  export [KEY=VAL]   Set environment variable
  grep [pat] [file]  Search pattern in file
  wc [file]          Count lines/words/chars
  ps                 List virtual processes
  exit               Exit terminal

Other commands are forwarded to the host system.`;
    return { output: help };
  }

  private async handleList(path: string): Promise<CommandResult> {
    try {
      const result = await this.vfs.list(path);
      if (!result.ok) {
        return { output: `ls: cannot access '${path}': ${result.error?.message}` };
      }

      const entries = result.data || [];
      if (entries.length === 0) {
        return { output: '' };
      }

      const lines = entries.map(e => {
        const type = e.type === 'directory' ? '[D]' : '[F]';
        const size = e.size ? ` ${e.size}B` : '';
        return `${type} ${e.name}${size}`;
      });

      return { output: lines.join('\n') };
    } catch (err) {
      return { output: `ls: error accessing '${path}'` };
    }
  }

  private async handleCat(file: string): Promise<CommandResult> {
    if (!file) {
      return { output: 'cat: missing file operand' };
    }

    try {
      const result = await this.vfs.readText(file);
      if (!result.ok) {
        return { output: `cat: ${result.error?.message}` };
      }
      return { output: result.data || '' };
    } catch (err) {
      return { output: `cat: error reading file` };
    }
  }

  private async handleMkdir(path: string): Promise<CommandResult> {
    if (!path) {
      return { output: 'mkdir: missing operand' };
    }

    try {
      const result = await this.vfs.mkdir(path, true);
      if (!result.ok) {
        return { output: `mkdir: ${result.error?.message}` };
      }
      return { output: '' };
    } catch (err) {
      return { output: 'mkdir: error creating directory' };
    }
  }

  private async handleCd(path: string, currentPath: string): Promise<CommandResult> {
    if (!path || path === '~') {
      return { output: '', newPath: this.envVars.get('HOME') || '/home' };
    }

    const resolved = this.resolvePath(path, currentPath);

    try {
      const stat = await this.vfs.stat(resolved);
      if (!stat.ok) {
        return { output: `cd: no such directory: ${path}` };
      }

      if (stat.data?.type !== 'directory') {
        return { output: `cd: not a directory: ${path}` };
      }

      return { output: '', newPath: resolved };
    } catch (err) {
      return { output: `cd: error accessing directory` };
    }
  }

  private async handleRm(path: string): Promise<CommandResult> {
    if (!path) {
      return { output: 'rm: missing operand' };
    }

    try {
      const result = await this.vfs.delete(path, true);
      if (!result.ok) {
        return { output: `rm: ${result.error?.message}` };
      }
      return { output: '' };
    } catch (err) {
      return { output: 'rm: error deleting file' };
    }
  }

  private async handleStat(path: string): Promise<CommandResult> {
    if (!path) {
      return { output: 'stat: missing operand' };
    }

    try {
      const result = await this.vfs.stat(path);
      if (!result.ok) {
        return { output: `stat: ${result.error?.message}` };
      }

      const entry = result.data;
      const lines = [
        `Name: ${entry?.name}`,
        `Path: ${entry?.path}`,
        `Type: ${entry?.type}`,
        `Size: ${entry?.size} bytes`,
        `Modified: ${new Date(entry?.mtime || 0).toISOString()}`,
      ];

      return { output: lines.join('\n') };
    } catch (err) {
      return { output: 'stat: error accessing file' };
    }
  }

  private async handleTouch(file: string): Promise<CommandResult> {
    if (!file) {
      return { output: 'touch: missing operand' };
    }

    try {
      const result = await this.vfs.write(file, '');
      if (!result.ok) {
        return { output: `touch: ${result.error?.message}` };
      }
      return { output: '' };
    } catch (err) {
      return { output: 'touch: error creating file' };
    }
  }

  private async handleTree(path: string, prefix: string): Promise<CommandResult> {
    try {
      const result = await this.vfs.list(path);
      if (!result.ok) {
        return { output: `tree: cannot access '${path}': ${result.error?.message}` };
      }

      const entries = result.data || [];
      const lines: string[] = [];

      if (prefix === '') {
        lines.push(path);
      }

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const isLast = i === entries.length - 1;
        const connector = isLast ? '└── ' : '├── ';
        const childPrefix = prefix + (isLast ? '    ' : '│   ');

        lines.push(prefix + connector + entry.name);

        if (entry.type === 'directory') {
          const childResult = await this.handleTree(entry.path, childPrefix);
          const childLines = childResult.output.split('\n').filter(l => l.length > 0);
          // skip the first line (path header) in recursive calls
          const start = prefix === '' ? 0 : 0;
          lines.push(...childLines.slice(start));
        }
      }

      return { output: lines.join('\n') };
    } catch (err) {
      return { output: `tree: error accessing '${path}'` };
    }
  }

  private async handleRmdir(path: string): Promise<CommandResult> {
    if (!path) {
      return { output: 'rmdir: missing operand' };
    }

    try {
      const result = await this.vfs.delete(path, false);
      if (!result.ok) {
        return { output: `rmdir: ${result.error?.message}` };
      }
      return { output: '' };
    } catch (err) {
      return { output: 'rmdir: error deleting directory' };
    }
  }

  private async handleCp(src: string, dst: string): Promise<CommandResult> {
    if (!src || !dst) {
      return { output: 'cp: missing operand' };
    }

    try {
      const readResult = await this.vfs.readText(src);
      if (!readResult.ok) {
        return { output: `cp: cannot read '${src}': ${readResult.error?.message}` };
      }

      const writeResult = await this.vfs.write(dst, readResult.data || '');
      if (!writeResult.ok) {
        return { output: `cp: cannot write '${dst}': ${writeResult.error?.message}` };
      }

      return { output: '' };
    } catch (err) {
      return { output: 'cp: error copying file' };
    }
  }

  private async handleMv(src: string, dst: string): Promise<CommandResult> {
    if (!src || !dst) {
      return { output: 'mv: missing operand' };
    }

    try {
      const readResult = await this.vfs.readText(src);
      if (!readResult.ok) {
        return { output: `mv: cannot read '${src}': ${readResult.error?.message}` };
      }

      const writeResult = await this.vfs.write(dst, readResult.data || '');
      if (!writeResult.ok) {
        return { output: `mv: cannot write '${dst}': ${writeResult.error?.message}` };
      }

      await this.vfs.delete(src, false);
      return { output: '' };
    } catch (err) {
      return { output: 'mv: error moving file' };
    }
  }

  private async handleHead(args: string[], currentPath?: string): Promise<CommandResult> {
    let file = '';
    let n = 10;

    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-n' && args[i + 1]) {
        n = parseInt(args[i + 1], 10) || 10;
        i++;
      } else {
        file = args[i];
      }
    }

    if (!file) {
      return { output: 'head: missing file operand' };
    }

    const resolved = this.resolvePath(file, currentPath || '/');
    try {
      const result = await this.vfs.readText(resolved);
      if (!result.ok) {
        return { output: `head: ${result.error?.message}` };
      }

      const lines = (result.data || '').split('\n').slice(0, n);
      return { output: lines.join('\n') };
    } catch (err) {
      return { output: 'head: error reading file' };
    }
  }

  private async handleTail(args: string[], currentPath?: string): Promise<CommandResult> {
    let file = '';
    let n = 10;

    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-n' && args[i + 1]) {
        n = parseInt(args[i + 1], 10) || 10;
        i++;
      } else {
        file = args[i];
      }
    }

    if (!file) {
      return { output: 'tail: missing file operand' };
    }

    const resolved = this.resolvePath(file, currentPath || '/');
    try {
      const result = await this.vfs.readText(resolved);
      if (!result.ok) {
        return { output: `tail: ${result.error?.message}` };
      }

      const lines = (result.data || '').split('\n');
      return { output: lines.slice(-n).join('\n') };
    } catch (err) {
      return { output: 'tail: error reading file' };
    }
  }

  private handleHistory(): CommandResult {
    if (this.historyRef.length === 0) {
      return { output: 'No commands in history' };
    }

    const lines = this.historyRef.map((cmd, i) => `  ${i + 1}  ${cmd}`);
    return { output: lines.join('\n') };
  }

  private handleEnv(): CommandResult {
    const lines: string[] = [];
    this.envVars.forEach((val, key) => {
      lines.push(`${key}=${val}`);
    });
    return { output: lines.join('\n') };
  }

  private handleExport(arg: string): CommandResult {
    if (!arg || !arg.includes('=')) {
      return { output: 'export: usage: export KEY=VALUE' };
    }

    const eqIdx = arg.indexOf('=');
    const key = arg.slice(0, eqIdx).trim();
    const val = arg.slice(eqIdx + 1).trim();

    if (!key) {
      return { output: 'export: invalid key' };
    }

    this.envVars.set(key, val);
    return { output: '' };
  }

  private async handleGrep(pattern: string, file: string): Promise<CommandResult> {
    if (!pattern || !file) {
      return { output: 'grep: usage: grep [pattern] [file]' };
    }

    try {
      const result = await this.vfs.readText(file);
      if (!result.ok) {
        return { output: `grep: ${result.error?.message}` };
      }

      const lines = (result.data || '').split('\n');
      const matched = lines.filter(l => l.includes(pattern));

      if (matched.length === 0) {
        return { output: '' };
      }

      return { output: matched.join('\n') };
    } catch (err) {
      return { output: 'grep: error reading file' };
    }
  }

  private async handleWc(file: string): Promise<CommandResult> {
    if (!file) {
      return { output: 'wc: missing file operand' };
    }

    try {
      const result = await this.vfs.readText(file);
      if (!result.ok) {
        return { output: `wc: ${result.error?.message}` };
      }

      const content = result.data || '';
      const lineCount = content.split('\n').length;
      const wordCount = content.split(/\s+/).filter(w => w.length > 0).length;
      const charCount = content.length;

      return { output: `  ${lineCount} lines  ${wordCount} words  ${charCount} chars  ${file}` };
    } catch (err) {
      return { output: 'wc: error reading file' };
    }
  }

  private async handleSystemCommand(cmd: string, args: string[], cwd: string): Promise<CommandResult> {
    try {
      const resp = await fetch('/api/shell/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd, args: args.join('\x00'), cwd }),
      });
      const data = await resp.json();
      if (!data.ok) {
        return { output: `${cmd}: ${data.error || 'execution failed'}` };
      }
      const output = (data.stdout || '') + (data.stderr || '');
      return { output: output.trimEnd() };
    } catch {
      return { output: `command not found: ${cmd}` };
    }
  }

  private handlePs(): CommandResult {
    const header = '  PID  NAME                 CPU%   MEM';
    const separator = '  ---  -------------------  -----  ------';
    const rows = this.processList.map(p => {
      const pid = String(p.pid).padStart(5);
      const name = p.name.padEnd(20).slice(0, 20);
      const cpu = p.cpu.toFixed(1).padStart(5);
      const mem = String(p.mem) + 'K';
      return `  ${pid}  ${name}  ${cpu}  ${mem}`;
    });

    return { output: [header, separator, ...rows].join('\n') };
  }
}
