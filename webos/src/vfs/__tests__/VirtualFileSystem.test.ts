import { describe, it, expect, beforeEach } from 'vitest';
import { VFS } from '../VirtualFileSystem';
import type { FSEntry, FSError } from '../types';

describe('VirtualFileSystem Integration Tests', () => {
  let vfs: VFS;

  beforeEach(async () => {
    vfs = new VFS();
    await vfs.ensureInitialized();
  });

  describe('write and read text roundtrip', () => {
    it('should write and read string content', async () => {
      const testPath = '/test-file.txt';
      const testContent = 'Hello, VFS!';

      const writeResult = await vfs.write(testPath, testContent);
      expect(writeResult.ok).toBe(true);

      const readResult = await vfs.readText(testPath);
      expect(readResult.ok).toBe(true);
      expect(readResult.data).toBe(testContent);
    });

    it('should write and read Uint8Array content', async () => {
      const testPath = '/binary-file.bin';
      const testData = new Uint8Array([72, 101, 108, 108, 111]); // "Hello"

      const writeResult = await vfs.write(testPath, testData);
      expect(writeResult.ok).toBe(true);

      const readResult = await vfs.read(testPath);
      expect(readResult.ok).toBe(true);
      expect(readResult.data).toEqual(testData);
    });

    it('should handle multiline text content', async () => {
      const testPath = '/multiline.txt';
      const testContent = 'line1\nline2\nline3';

      await vfs.write(testPath, testContent);
      const readResult = await vfs.readText(testPath);

      expect(readResult.ok).toBe(true);
      expect(readResult.data?.split('\n')).toHaveLength(3);
    });
  });

  describe('delete operations', () => {
    it('should delete existing file', async () => {
      const testPath = '/to-delete.txt';
      await vfs.write(testPath, 'delete me');

      const exists1 = await vfs.exists(testPath);
      expect(exists1).toBe(true);

      const deleteResult = await vfs.delete(testPath);
      expect(deleteResult.ok).toBe(true);

      const exists2 = await vfs.exists(testPath);
      expect(exists2).toBe(false);
    });

    it('should return NOT_FOUND error for non-existent file', async () => {
      const deleteResult = await vfs.delete('/nonexistent-file.txt');
      expect(deleteResult.ok).toBe(false);
      expect(deleteResult.error?.code).toBe('NOT_FOUND');
    });
  });

  describe('move operations', () => {
    it('should move file from source to destination', async () => {
      const srcPath = '/source.txt';
      const dstPath = '/destination.txt';
      const content = 'move me';

      await vfs.write(srcPath, content);
      const moveResult = await vfs.move(srcPath, dstPath);
      expect(moveResult.ok).toBe(true);

      const srcExists = await vfs.exists(srcPath);
      expect(srcExists).toBe(false);

      const dstExists = await vfs.exists(dstPath);
      expect(dstExists).toBe(true);

      const readResult = await vfs.readText(dstPath);
      expect(readResult.data).toBe(content);
    });

    it('should return NOT_FOUND error when source does not exist', async () => {
      const moveResult = await vfs.move('/nonexistent.txt', '/dest.txt');
      expect(moveResult.ok).toBe(false);
      expect(moveResult.error?.code).toBe('NOT_FOUND');
    });

    it('should return ALREADY_EXISTS error when destination exists', async () => {
      const srcPath = '/src.txt';
      const dstPath = '/dst.txt';

      await vfs.write(srcPath, 'source');
      await vfs.write(dstPath, 'destination');

      const moveResult = await vfs.move(srcPath, dstPath);
      expect(moveResult.ok).toBe(false);
      expect(moveResult.error?.code).toBe('ALREADY_EXISTS');
    });
  });

  describe('copy operations', () => {
    it('should copy file preserving source', async () => {
      const srcPath = '/source.txt';
      const dstPath = '/copy.txt';
      const content = 'copy me';

      await vfs.write(srcPath, content);
      const copyResult = await vfs.copy(srcPath, dstPath);
      expect(copyResult.ok).toBe(true);

      const srcExists = await vfs.exists(srcPath);
      expect(srcExists).toBe(true);

      const srcContent = await vfs.readText(srcPath);
      expect(srcContent.data).toBe(content);

      const dstContent = await vfs.readText(dstPath);
      expect(dstContent.data).toBe(content);
    });

    it('should return NOT_FOUND error when source does not exist', async () => {
      const copyResult = await vfs.copy('/nonexistent.txt', '/copy.txt');
      expect(copyResult.ok).toBe(false);
      expect(copyResult.error?.code).toBe('NOT_FOUND');
    });

    it('should return ALREADY_EXISTS error when destination exists', async () => {
      const srcPath = '/src.txt';
      const dstPath = '/dst.txt';

      await vfs.write(srcPath, 'source');
      await vfs.write(dstPath, 'destination');

      const copyResult = await vfs.copy(srcPath, dstPath);
      expect(copyResult.ok).toBe(false);
      expect(copyResult.error?.code).toBe('ALREADY_EXISTS');
    });
  });

  describe('rename operations', () => {
    it('should rename file in same directory', async () => {
      const originalPath = '/original.txt';
      const newName = 'renamed.txt';
      const expectedPath = '/renamed.txt';

      await vfs.write(originalPath, 'content');
      const renameResult = await vfs.rename(originalPath, newName);
      expect(renameResult.ok).toBe(true);

      const originalExists = await vfs.exists(originalPath);
      expect(originalExists).toBe(false);

      const newExists = await vfs.exists(expectedPath);
      expect(newExists).toBe(true);
    });
  });

  describe('exists checks', () => {
    it('should return true for existing file', async () => {
      const testPath = '/existing.txt';
      await vfs.write(testPath, 'exists');

      const exists = await vfs.exists(testPath);
      expect(exists).toBe(true);
    });

    it('should return false for non-existent file', async () => {
      const exists = await vfs.exists('/nonexistent.txt');
      expect(exists).toBe(false);
    });
  });

  describe('stat operations', () => {
    it('should return metadata for existing file', async () => {
      const testPath = '/test-stat.txt';
      const content = 'test content';

      await vfs.write(testPath, content);
      const statResult = await vfs.stat(testPath);

      expect(statResult.ok).toBe(true);
      expect(statResult.data?.path).toBe(testPath);
      expect(statResult.data?.type).toBe('file');
      expect(statResult.data?.size).toBe(content.length);
      expect(typeof statResult.data?.mtime).toBe('number');
    });

    it('should return NOT_FOUND error for non-existent file', async () => {
      const statResult = await vfs.stat('/nonexistent.txt');
      expect(statResult.ok).toBe(false);
      expect(statResult.error?.code).toBe('NOT_FOUND');
    });
  });

  describe('mkdir operations', () => {
    it('should create directory entry', async () => {
      const dirPath = '/test-dir';
      const mkdirResult = await vfs.mkdir(dirPath);
      expect(mkdirResult.ok).toBe(true);
    });

    it('should create nested directories with recursive flag', async () => {
      const dirPath = '/nested/dir/structure';
      const mkdirResult = await vfs.mkdir(dirPath, true);
      expect(mkdirResult.ok).toBe(true);
    });
  });

  describe('event listeners', () => {
    it('should emit vfs:change event on file write', async () => {
      const testPath = '/event-test.txt';
      let changedEntry: FSEntry | null = null;

      const unsubscribe = vfs.on('vfs:change', (entry) => {
        changedEntry = entry;
      });

      await vfs.write(testPath, 'trigger change');

      expect(changedEntry).not.toBeNull();
      if (!changedEntry) throw new Error('Expected vfs:change event');
      const emittedEntry = changedEntry as FSEntry;
      expect(emittedEntry.path).toBe(testPath);

      unsubscribe();
    });

    it('should emit vfs:change event on file delete', async () => {
      const testPath = '/event-delete.txt';
      await vfs.write(testPath, 'content');

      let changedEntry: FSEntry | null = null;
      const unsubscribe = vfs.on('vfs:change', (entry) => {
        changedEntry = entry;
      });

      await vfs.delete(testPath);

      expect(changedEntry).not.toBeNull();
      if (!changedEntry) throw new Error('Expected vfs:change event');
      const emittedEntry = changedEntry as FSEntry;
      expect(emittedEntry.path).toBe(testPath);

      unsubscribe();
    });

    it('should emit vfs:change event on file move', async () => {
      const srcPath = '/move-src.txt';
      const dstPath = '/move-dst.txt';
      await vfs.write(srcPath, 'content');

      let changedEntry: FSEntry | null = null;
      const unsubscribe = vfs.on('vfs:change', (entry) => {
        changedEntry = entry;
      });

      await vfs.move(srcPath, dstPath);

      expect(changedEntry).not.toBeNull();
      if (!changedEntry) throw new Error('Expected vfs:change event');
      const emittedEntry = changedEntry as FSEntry;
      expect(emittedEntry.path).toBe(dstPath);

      unsubscribe();
    });

    it('should emit vfs:change event on file copy', async () => {
      const srcPath = '/copy-src.txt';
      const dstPath = '/copy-dst.txt';
      await vfs.write(srcPath, 'content');

      let changedEntry: FSEntry | null = null;
      const unsubscribe = vfs.on('vfs:change', (entry) => {
        changedEntry = entry;
      });

      await vfs.copy(srcPath, dstPath);

      expect(changedEntry).not.toBeNull();
      if (!changedEntry) throw new Error('Expected vfs:change event');
      const emittedEntry = changedEntry as FSEntry;
      expect(emittedEntry.path).toBe(dstPath);

      unsubscribe();
    });

    it('should emit vfs:error event on read non-existent file', async () => {
      let emittedError: FSError | null = null;

      const unsubscribe = vfs.on('vfs:error', (error) => {
        emittedError = error;
      });

      await vfs.read('/nonexistent.txt');

      expect(emittedError).not.toBeNull();
      if (!emittedError) throw new Error('Expected vfs:error event');
      const emitted = emittedError as FSError;
      expect(emitted.code).toBe('NOT_FOUND');

      unsubscribe();
    });

    it('should allow listener unsubscription', async () => {
      const testPath = '/unsub-test.txt';
      let callCount = 0;

      const unsubscribe = vfs.on('vfs:change', () => {
        callCount++;
      });

      await vfs.write(testPath, 'first');
      expect(callCount).toBe(1);

      unsubscribe();

      await vfs.write(testPath + '2', 'second');
      expect(callCount).toBe(1);
    });
  });

  describe('list operations', () => {
    it('should list directory contents', async () => {
      const dirPath = '/list-test-dir';
      await vfs.mkdir(dirPath);
      await vfs.write(`${dirPath}/file1.txt`, 'content1');
      await vfs.write(`${dirPath}/file2.txt`, 'content2');

      const listResult = await vfs.list(dirPath);
      expect(listResult.ok).toBe(true);
      expect(listResult.data?.length).toBeGreaterThanOrEqual(2);
    });
  });
});
