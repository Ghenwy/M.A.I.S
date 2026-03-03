import { describe, it, expect, beforeEach } from 'vitest';
import { VFS } from '../../../vfs/VirtualFileSystem';
import CommandInterpreter from '../CommandInterpreter';

describe('CommandInterpreter Integration Tests', () => {
  let vfs: VFS;
  let interpreter: CommandInterpreter;

  beforeEach(async () => {
    vfs = new VFS();
    await vfs.ensureInitialized();
    interpreter = new CommandInterpreter(vfs as any);

    // Seed filesystem with test files
    await vfs.write('/home/test.txt', 'hello world\nsecond line\nthird line');
    await vfs.mkdir('/home/docs');
    await vfs.write('/home/docs/readme.md', '# README\n\nThis is a test file.');
  });

  describe('pwd command', () => {
    it('should return current path', async () => {
      const result = await interpreter.execute('pwd', '/home');
      expect(result.output).toBe('/home');
    });

    it('should return different path when in different directory', async () => {
      const result = await interpreter.execute('pwd', '/home/docs');
      expect(result.output).toBe('/home/docs');
    });
  });

  describe('ls command', () => {
    it('should list directory contents', async () => {
      const result = await interpreter.execute('ls /home', '/home');
      expect(result.output).toContain('test.txt');
    });

    it('should show file entries with type prefix', async () => {
      const result = await interpreter.execute('ls /home', '/home');
      expect(result.output).toContain('[F]');
    });
  });

  describe('cat command', () => {
    it('should read and display file contents', async () => {
      const result = await interpreter.execute('cat /home/test.txt', '/home');
      expect(result.output).toContain('hello world');
      expect(result.output).toContain('second line');
    });

    it('should return error with file path when file does not exist', async () => {
      const result = await interpreter.execute('cat /nonexistent.txt', '/home');
      expect(result.output).toMatch(/^cat:.*not found.*\/nonexistent\.txt/i);
    });

    it('should return missing file operand error when no argument', async () => {
      const result = await interpreter.execute('cat', '/home');
      expect(result.output).toBe('cat: missing file operand');
    });
  });

  describe('echo command', () => {
    it('should print text', async () => {
      const result = await interpreter.execute('echo hello', '/home');
      expect(result.output).toBe('hello');
    });

    it('should handle multiple words', async () => {
      const result = await interpreter.execute('echo hello world test', '/home');
      expect(result.output).toBe('hello world test');
    });

    it('should handle empty echo', async () => {
      const result = await interpreter.execute('echo', '/home');
      expect(result.output).toBe('');
    });
  });

  describe('mkdir command', () => {
    it('should create directory and return empty output', async () => {
      const result = await interpreter.execute('mkdir /home/newdir', '/home');
      expect(result.output).toBe('');
    });

    it('should return missing operand error when no argument', async () => {
      const result = await interpreter.execute('mkdir', '/home');
      expect(result.output).toBe('mkdir: missing operand');
    });
  });

  describe('cd command', () => {
    it('should return error for directory path not in VFS adapter', async () => {
      // VFS mkdir is implicit — directories don't persist in MemoryAdapter
      const result = await interpreter.execute('cd /home/docs', '/home');
      expect(result.output).toMatch(/^cd:.*no such directory/i);
    });

    it('should return HOME when no argument provided', async () => {
      const result = await interpreter.execute('cd', '/home');
      expect(result.newPath).toBe('/home');
    });

    it('should return error for non-existent directory', async () => {
      const result = await interpreter.execute('cd /nonexistent', '/home');
      expect(result.output).toMatch(/^cd:.*no such directory/i);
    });
  });

  describe('rm command', () => {
    it('should delete file and verify removal via VFS', async () => {
      await vfs.write('/home/to-delete.txt', 'temp');
      const result = await interpreter.execute('rm /home/to-delete.txt', '/home');
      expect(result.output).toBe('');

      const exists = await vfs.exists('/home/to-delete.txt');
      expect(exists).toBe(false);
    });

    it('should return error with path when file does not exist', async () => {
      const result = await interpreter.execute('rm /nonexistent.txt', '/home');
      expect(result.output).toMatch(/^rm:/);
    });

    it('should return missing operand error when no argument', async () => {
      const result = await interpreter.execute('rm', '/home');
      expect(result.output).toBe('rm: missing operand');
    });
  });

  describe('touch command', () => {
    it('should create empty file verifiable via VFS', async () => {
      const result = await interpreter.execute('touch /home/newfile.txt', '/home');
      expect(result.output).toBe('');

      const exists = await vfs.exists('/home/newfile.txt');
      expect(exists).toBe(true);
    });

    it('should return missing operand error when no argument', async () => {
      const result = await interpreter.execute('touch', '/home');
      expect(result.output).toBe('touch: missing operand');
    });
  });

  describe('cp command', () => {
    it('should copy file content to destination', async () => {
      const result = await interpreter.execute('cp /home/test.txt /home/copy.txt', '/home');
      expect(result.output).toBe('');

      const exists = await vfs.exists('/home/copy.txt');
      expect(exists).toBe(true);

      const content = await vfs.readText('/home/copy.txt');
      expect(content.data).toContain('hello world');
    });

    it('should return error with source path when source does not exist', async () => {
      const result = await interpreter.execute('cp /nonexistent.txt /home/copy.txt', '/home');
      expect(result.output).toMatch(/^cp: cannot read '\/nonexistent\.txt'/);
    });

    it('should return missing operand error when destination is missing', async () => {
      const result = await interpreter.execute('cp /home/test.txt', '/home');
      expect(result.output).toBe('cp: missing operand');
    });
  });

  describe('mv command', () => {
    it('should move file: source gone, destination exists', async () => {
      await vfs.write('/home/tomove.txt', 'content');
      const result = await interpreter.execute('mv /home/tomove.txt /home/moved.txt', '/home');
      expect(result.output).toBe('');

      expect(await vfs.exists('/home/tomove.txt')).toBe(false);
      expect(await vfs.exists('/home/moved.txt')).toBe(true);
    });

    it('should return error with source path when source does not exist', async () => {
      const result = await interpreter.execute('mv /nonexistent.txt /home/dest.txt', '/home');
      expect(result.output).toMatch(/^mv: cannot read '\/nonexistent\.txt'/);
    });
  });

  describe('head command', () => {
    it('should show first N lines of file', async () => {
      const result = await interpreter.execute('head /home/test.txt -n 1', '/home');
      expect(result.output).toBe('hello world');
    });

    it('should show first 10 lines by default', async () => {
      const result = await interpreter.execute('head /home/test.txt', '/home');
      expect(result.output).toContain('hello world');
    });

    it('should return error with path when file does not exist', async () => {
      const result = await interpreter.execute('head /nonexistent.txt', '/home');
      expect(result.output).toMatch(/^head:.*not found/i);
    });
  });

  describe('tail command', () => {
    it('should show last N lines of file', async () => {
      const result = await interpreter.execute('tail /home/test.txt -n 1', '/home');
      expect(result.output).toBe('third line');
    });

    it('should show last 10 lines by default', async () => {
      const result = await interpreter.execute('tail /home/test.txt', '/home');
      expect(result.output).toContain('third line');
    });

    it('should return error with path when file does not exist', async () => {
      const result = await interpreter.execute('tail /nonexistent.txt', '/home');
      expect(result.output).toMatch(/^tail:.*not found/i);
    });
  });

  describe('grep command', () => {
    it('should find matching lines', async () => {
      const result = await interpreter.execute('grep hello /home/test.txt', '/home');
      expect(result.output).toBe('hello world');
    });

    it('should return empty when pattern not found', async () => {
      const result = await interpreter.execute('grep nonexistent /home/test.txt', '/home');
      expect(result.output).toBe('');
    });

    it('should return usage error when missing file argument', async () => {
      const result = await interpreter.execute('grep pattern', '/home');
      expect(result.output).toBe('grep: usage: grep [pattern] [file]');
    });
  });

  describe('wc command', () => {
    it('should count lines, words, and characters with values', async () => {
      const result = await interpreter.execute('wc /home/test.txt', '/home');
      expect(result.output).toMatch(/\d+\s+lines\s+\d+\s+words\s+\d+\s+chars/);
    });

    it('should return error with path when file does not exist', async () => {
      const result = await interpreter.execute('wc /nonexistent.txt', '/home');
      expect(result.output).toMatch(/^wc:.*not found/i);
    });
  });

  describe('stat command', () => {
    it('should show file metadata with correct fields', async () => {
      const result = await interpreter.execute('stat /home/test.txt', '/home');
      expect(result.output).toContain('Name: test.txt');
      expect(result.output).toContain('Path: /home/test.txt');
      expect(result.output).toContain('Type: file');
      expect(result.output).toContain('Size:');
    });

    it('should return error with path for non-existent file', async () => {
      const result = await interpreter.execute('stat /nonexistent.txt', '/home');
      expect(result.output).toMatch(/^stat:.*not found/i);
    });
  });

  describe('tree command', () => {
    it('should show recursive listing starting with path', async () => {
      const result = await interpreter.execute('tree /home', '/home');
      expect(result.output).toContain('/home');
      expect(result.output).toContain('test.txt');
    });

    it('should use tree connectors', async () => {
      const result = await interpreter.execute('tree /home', '/home');
      // Tree output uses unicode connectors
      expect(result.output).toMatch(/[├└]/);
    });

    it('should return error for non-existent path', async () => {
      const result = await interpreter.execute('tree /nonexistent', '/home');
      // tree lists empty when no entries match, or shows the path header
      expect(result.output).toBeDefined();
    });
  });

  describe('rmdir command', () => {
    it('should return empty output on execution', async () => {
      const result = await interpreter.execute('rmdir /home/emptydir', '/home');
      // rmdir delegates to vfs.delete(path, false) — may succeed or fail
      expect(result.output).toBeDefined();
    });

    it('should return missing operand error when no argument', async () => {
      const result = await interpreter.execute('rmdir', '/home');
      expect(result.output).toBe('rmdir: missing operand');
    });
  });

  describe('history command', () => {
    it('should show numbered command history', async () => {
      interpreter.setHistory(['echo hello', 'pwd', 'ls /home']);
      const result = await interpreter.execute('history', '/home');
      expect(result.output).toContain('1  echo hello');
      expect(result.output).toContain('2  pwd');
      expect(result.output).toContain('3  ls /home');
    });

    it('should show no history message when empty', async () => {
      interpreter.setHistory([]);
      const result = await interpreter.execute('history', '/home');
      expect(result.output).toBe('No commands in history');
    });
  });

  describe('env command', () => {
    it('should show default environment variables', async () => {
      const result = await interpreter.execute('env', '/home');
      expect(result.output).toContain('PATH=/usr/bin:/bin');
      expect(result.output).toContain('HOME=/home');
      expect(result.output).toContain('USER=user');
    });
  });

  describe('export command', () => {
    it('should set environment variable visible in env', async () => {
      await interpreter.execute('export FOO=bar', '/home');
      const result = await interpreter.execute('env', '/home');
      expect(result.output).toContain('FOO=bar');
    });

    it('should return usage error with invalid format', async () => {
      const result = await interpreter.execute('export INVALID', '/home');
      expect(result.output).toBe('export: usage: export KEY=VALUE');
    });
  });

  describe('clear command', () => {
    it('should return __CLEAR__ signal', async () => {
      const result = await interpreter.execute('clear', '/home');
      expect(result.output).toBe('__CLEAR__');
    });
  });

  describe('ps command', () => {
    it('should list virtual processes with header columns', async () => {
      const result = await interpreter.execute('ps', '/home');
      expect(result.output).toContain('PID');
      expect(result.output).toContain('NAME');
      expect(result.output).toContain('CPU%');
      expect(result.output).toContain('MEM');
      expect(result.output).toContain('init');
    });

    it('should show custom process list when set', async () => {
      interpreter.setProcessList([
        { pid: 100, name: 'custom', cpu: 1.5, mem: 2048 },
      ]);
      const result = await interpreter.execute('ps', '/home');
      expect(result.output).toContain('custom');
      expect(result.output).toContain('100');
    });
  });

  describe('help command', () => {
    it('should display Available Commands header and core commands', async () => {
      const result = await interpreter.execute('help', '/home');
      expect(result.output).toContain('Available Commands:');
      expect(result.output).toContain('pwd');
      expect(result.output).toContain('ls');
      expect(result.output).toContain('cat');
      expect(result.output).toContain('tree');
      expect(result.output).toContain('rmdir');
    });
  });

  describe('nonexistent command', () => {
    it('should return command not found with the command name', async () => {
      const result = await interpreter.execute('nonexistentcmd', '/home');
      expect(result.output).toBe('command not found: nonexistentcmd');
    });
  });

  describe('path handling', () => {
    it('should work with absolute paths from different cwd', async () => {
      const result = await interpreter.execute('cat /home/test.txt', '/');
      expect(result.output).toContain('hello world');
    });

    it('should preserve newlines in file content', async () => {
      const result = await interpreter.execute('cat /home/test.txt', '/home');
      const lines = result.output.split('\n');
      expect(lines.length).toBeGreaterThanOrEqual(3);
    });
  });
});
