import type { VirtualFileSystem } from '../../vfs/types';

interface CommandResult {
  output: string;
  newPath?: string;
}

export default class CommandInterpreter {
  constructor(private vfs: VirtualFileSystem) {}

  async execute(command: string, currentPath: string): Promise<CommandResult> {
    const tokens = command.split(/\s+/).filter(t => t.length > 0);
    if (tokens.length === 0) {
      return { output: '' };
    }

    const [cmd, ...args] = tokens;

    switch (cmd) {
      case 'help':
        return this.handleHelp();
      case 'pwd':
        return { output: currentPath };
      case 'ls':
      case 'dir':
        return this.handleList(args[0] || currentPath);
      case 'cat':
        return this.handleCat(args[0] || '');
      case 'echo':
        return { output: args.join(' ') };
      case 'mkdir':
        return this.handleMkdir(args[0] || '');
      case 'cd':
        return this.handleCd(args[0] || '', currentPath);
      case 'rm':
        return this.handleRm(args[0] || '');
      case 'clear':
        return { output: '__CLEAR__' };
      case 'stat':
        return this.handleStat(args[0] || '');
      case 'touch':
        return this.handleTouch(args[0] || '');
      default:
        return { output: `command not found: ${cmd}` };
    }
  }

  private handleHelp(): CommandResult {
    const help = `Available Commands:
  help          Show this help message
  pwd           Print working directory
  ls [path]     List directory contents
  cat [file]    Display file contents
  echo [text]   Print text
  mkdir [path]  Create directory
  cd [path]     Change directory
  rm [path]     Delete file or directory
  stat [path]   Show file metadata
  touch [file]  Create empty file
  clear         Clear terminal
  exit          Exit terminal`;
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

  private async handleCd(path: string, _currentPath: string): Promise<CommandResult> {
    if (!path) {
      return { output: '', newPath: '/home' };
    }

    try {
      const stat = await this.vfs.stat(path);
      if (!stat.ok) {
        return { output: `cd: ${stat.error?.message}` };
      }

      if (stat.data?.type !== 'directory') {
        return { output: `cd: not a directory: ${path}` };
      }

      return { output: '', newPath: path };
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
        `Modified: ${new Date((entry?.mtime || 0) * 1000).toISOString()}`,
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
}
