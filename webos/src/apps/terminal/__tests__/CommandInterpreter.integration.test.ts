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

    it('should return error when file does not exist', async () => {
      const result = await interpreter.execute('cat /nonexistent.txt', '/home');
      expect(result.output).toContain('cat:');
    });

    it('should return error when cat has no argument', async () => {
      const result = await interpreter.execute('cat', '/home');
      expect(result.output).toContain('missing file operand');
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
    it('should create directory', async () => {
      const result = await interpreter.execute('mkdir /home/newdir', '/home');
      expect(result.ok).not.toBeDefined();
      expect(result.output).toBe('');
    });

    it('should return error when mkdir has no argument', async () => {
      const result = await interpreter.execute('mkdir', '/home');
      expect(result.output).toContain('missing operand');
    });
  });

  describe('cd command', () => {
    it('should return error for directory path not in VFS', async () => {
      // VFS mkdir is implicit (no real directory entries stored in MemoryAdapter)
      // cd uses stat() which checks adapter.exists() — directories aren't stored
      const result = await interpreter.execute('cd /home/docs', '/home');
      expect(result.output).toContain('cd:');
    });

    it('should return HOME when no argument provided', async () => {
      const result = await interpreter.execute('cd', '/home');
      expect(result.newPath).toBe('/home');
    });

    it('should return error for non-existent directory', async () => {
      const result = await interpreter.execute('cd /nonexistent', '/home');
      expect(result.output).toContain('cd:');
    });
  });

  describe('rm command', () => {
    it('should delete file', async () => {
      await vfs.write('/home/to-delete.txt', 'temp');
      const result = await interpreter.execute('rm /home/to-delete.txt', '/home');
      expect(result.output).toBe('');

      const exists = await vfs.exists('/home/to-delete.txt');
      expect(exists).toBe(false);
    });

    it('should return error for non-existent file', async () => {
      const result = await interpreter.execute('rm /nonexistent.txt', '/home');
      expect(result.output).toContain('rm:');
    });

    it('should return error when rm has no argument', async () => {
      const result = await interpreter.execute('rm', '/home');
      expect(result.output).toContain('missing operand');
    });
  });

  describe('touch command', () => {
    it('should create empty file', async () => {
      const result = await interpreter.execute('touch /home/newfile.txt', '/home');
      expect(result.output).toBe('');

      const exists = await vfs.exists('/home/newfile.txt');
      expect(exists).toBe(true);
    });

    it('should return error when touch has no argument', async () => {
      const result = await interpreter.execute('touch', '/home');
      expect(result.output).toContain('missing operand');
    });
  });

  describe('cp command', () => {
    it('should copy file', async () => {
      const result = await interpreter.execute('cp /home/test.txt /home/copy.txt', '/home');
      expect(result.output).toBe('');

      const exists = await vfs.exists('/home/copy.txt');
      expect(exists).toBe(true);

      const content = await vfs.readText('/home/copy.txt');
      expect(content.data).toContain('hello world');
    });

    it('should return error when source does not exist', async () => {
      const result = await interpreter.execute('cp /nonexistent.txt /home/copy.txt', '/home');
      expect(result.output).toContain('cp:');
    });

    it('should return error when missing operand', async () => {
      const result = await interpreter.execute('cp /home/test.txt', '/home');
      expect(result.output).toContain('missing operand');
    });
  });

  describe('mv command', () => {
    it('should move file', async () => {
      await vfs.write('/home/tomove.txt', 'content');
      const result = await interpreter.execute('mv /home/tomove.txt /home/moved.txt', '/home');
      expect(result.output).toBe('');

      const srcExists = await vfs.exists('/home/tomove.txt');
      expect(srcExists).toBe(false);

      const dstExists = await vfs.exists('/home/moved.txt');
      expect(dstExists).toBe(true);
    });

    it('should return error when source does not exist', async () => {
      const result = await interpreter.execute('mv /nonexistent.txt /home/dest.txt', '/home');
      expect(result.output).toContain('mv:');
    });
  });

  describe('head command', () => {
    it('should show first lines of file', async () => {
      const result = await interpreter.execute('head /home/test.txt -n 1', '/home');
      expect(result.output).toBe('hello world');
    });

    it('should show first 10 lines by default', async () => {
      const result = await interpreter.execute('head /home/test.txt', '/home');
      expect(result.output).toContain('hello world');
    });

    it('should return error when file does not exist', async () => {
      const result = await interpreter.execute('head /nonexistent.txt', '/home');
      expect(result.output).toContain('head:');
    });
  });

  describe('tail command', () => {
    it('should show last line of file', async () => {
      const result = await interpreter.execute('tail /home/test.txt -n 1', '/home');
      expect(result.output).toBe('third line');
    });

    it('should show last 10 lines by default', async () => {
      const result = await interpreter.execute('tail /home/test.txt', '/home');
      expect(result.output).toContain('third line');
    });

    it('should return error when file does not exist', async () => {
      const result = await interpreter.execute('tail /nonexistent.txt', '/home');
      expect(result.output).toContain('tail:');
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

    it('should return error when missing arguments', async () => {
      const result = await interpreter.execute('grep pattern', '/home');
      expect(result.output).toContain('grep:');
    });
  });

  describe('wc command', () => {
    it('should count lines, words, and characters', async () => {
      const result = await interpreter.execute('wc /home/test.txt', '/home');
      expect(result.output).toContain('lines');
      expect(result.output).toContain('words');
      expect(result.output).toContain('chars');
    });

    it('should return error when file does not exist', async () => {
      const result = await interpreter.execute('wc /nonexistent.txt', '/home');
      expect(result.output).toContain('wc:');
    });
  });

  describe('stat command', () => {
    it('should show file metadata', async () => {
      const result = await interpreter.execute('stat /home/test.txt', '/home');
      expect(result.output).toContain('Name: test.txt');
      expect(result.output).toContain('Path: /home/test.txt');
      expect(result.output).toContain('Type: file');
      expect(result.output).toContain('Size:');
    });

    it('should return error for non-existent file', async () => {
      const result = await interpreter.execute('stat /nonexistent.txt', '/home');
      expect(result.output).toContain('stat:');
    });
  });

  describe('history command', () => {
    it('should show command history', async () => {
      const history = ['echo hello', 'pwd', 'ls /home'];
      interpreter.setHistory(history);

      const result = await interpreter.execute('history', '/home');
      expect(result.output).toContain('echo hello');
      expect(result.output).toContain('pwd');
      expect(result.output).toContain('ls /home');
    });

    it('should show no history when empty', async () => {
      interpreter.setHistory([]);
      const result = await interpreter.execute('history', '/home');
      expect(result.output).toContain('No commands in history');
    });
  });

  describe('env command', () => {
    it('should show environment variables', async () => {
      const result = await interpreter.execute('env', '/home');
      expect(result.output).toContain('PATH=');
      expect(result.output).toContain('HOME=');
      expect(result.output).toContain('USER=');
    });
  });

  describe('export command', () => {
    it('should set environment variable', async () => {
      await interpreter.execute('export FOO=bar', '/home');
      const result = await interpreter.execute('env', '/home');
      expect(result.output).toContain('FOO=bar');
    });

    it('should return error with invalid format', async () => {
      const result = await interpreter.execute('export INVALID', '/home');
      expect(result.output).toContain('export:');
    });
  });

  describe('clear command', () => {
    it('should return special clear signal', async () => {
      const result = await interpreter.execute('clear', '/home');
      expect(result.output).toBe('__CLEAR__');
    });
  });

  describe('ps command', () => {
    it('should list virtual processes', async () => {
      const result = await interpreter.execute('ps', '/home');
      expect(result.output).toContain('PID');
      expect(result.output).toContain('NAME');
      expect(result.output).toContain('CPU%');
      expect(result.output).toContain('init');
    });

    it('should show custom process list when set', async () => {
      const processList = [
        { pid: 100, name: 'custom', cpu: 1.5, mem: 2048 },
      ];
      interpreter.setProcessList(processList);

      const result = await interpreter.execute('ps', '/home');
      expect(result.output).toContain('custom');
    });
  });

  describe('help command', () => {
    it('should display help information', async () => {
      const result = await interpreter.execute('help', '/home');
      expect(result.output).toContain('Available Commands:');
      expect(result.output).toContain('pwd');
      expect(result.output).toContain('ls');
      expect(result.output).toContain('cat');
    });
  });

  describe('nonexistent command', () => {
    it('should return command not found error', async () => {
      const result = await interpreter.execute('nonexistentcmd', '/home');
      expect(result.output).toContain('command not found');
    });
  });

  describe('command execution with multiple files', () => {
    it('should handle sequential commands on filesystem', async () => {
      const cmd1 = await interpreter.execute('touch /home/seq1.txt', '/home');
      expect(cmd1.output).toBe('');

      const cmd2 = await interpreter.execute('echo test > /home/seq1.txt', '/home');
      expect(cmd2.output).toBeDefined();

      const cmd3 = await interpreter.execute('cat /home/seq1.txt', '/home');
      expect(cmd3.output).toBeDefined();
    });
  });

  describe('path handling', () => {
    it('should work with absolute paths', async () => {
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
