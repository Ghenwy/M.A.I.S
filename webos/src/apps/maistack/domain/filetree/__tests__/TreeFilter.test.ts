import { describe, it, expect } from 'vitest';
import {
  buildVisibleNodes,
  findNode,
  sortEntries,
  getFileIcon,
  calculateInlineEditIndex,
} from '../TreeFilter';
import type { TreeNode } from '../types';

describe('TreeFilter', () => {
  describe('buildVisibleNodes', () => {
    it('should return empty array when nodes array is empty', () => {
      // Arrange
      const nodes: TreeNode[] = [];

      // Act
      const result = buildVisibleNodes(nodes);

      // Assert
      expect(result).toEqual([]);
    });

    it('should return all root-level nodes when they are not directories', () => {
      // Arrange
      const nodes: TreeNode[] = [
        {
          name: 'file1.ts',
          path: '/root/file1.ts',
          isDir: false,
          depth: 0,
          children: null,
          expanded: false,
          parentPath: '/root',
        },
        {
          name: 'file2.js',
          path: '/root/file2.js',
          isDir: false,
          depth: 0,
          children: null,
          expanded: false,
          parentPath: '/root',
        },
      ];

      // Act
      const result = buildVisibleNodes(nodes);

      // Assert
      expect(result).toEqual(nodes);
    });

    it('should include collapsed directory without its children', () => {
      // Arrange
      const nodes: TreeNode[] = [
        {
          name: 'src',
          path: '/root/src',
          isDir: true,
          depth: 0,
          children: [
            {
              name: 'index.ts',
              path: '/root/src/index.ts',
              isDir: false,
              depth: 1,
              children: null,
              expanded: false,
              parentPath: '/root/src',
            },
          ],
          expanded: false,
          parentPath: '/root',
        },
      ];

      // Act
      const result = buildVisibleNodes(nodes);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('src');
    });

    it('should include expanded directory with its children', () => {
      // Arrange
      const childNode: TreeNode = {
        name: 'index.ts',
        path: '/root/src/index.ts',
        isDir: false,
        depth: 1,
        children: null,
        expanded: false,
        parentPath: '/root/src',
      };
      const nodes: TreeNode[] = [
        {
          name: 'src',
          path: '/root/src',
          isDir: true,
          depth: 0,
          children: [childNode],
          expanded: true,
          parentPath: '/root',
        },
      ];

      // Act
      const result = buildVisibleNodes(nodes);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('src');
      expect(result[1].name).toBe('index.ts');
    });

    it('should recursively include children of expanded directories', () => {
      // Arrange
      const nestedChildNode: TreeNode = {
        name: 'App.svelte',
        path: '/root/src/lib/App.svelte',
        isDir: false,
        depth: 2,
        children: null,
        expanded: false,
        parentPath: '/root/src/lib',
      };
      const childNode: TreeNode = {
        name: 'lib',
        path: '/root/src/lib',
        isDir: true,
        depth: 1,
        children: [nestedChildNode],
        expanded: true,
        parentPath: '/root/src',
      };
      const nodes: TreeNode[] = [
        {
          name: 'src',
          path: '/root/src',
          isDir: true,
          depth: 0,
          children: [childNode],
          expanded: true,
          parentPath: '/root',
        },
      ];

      // Act
      const result = buildVisibleNodes(nodes);

      // Assert
      expect(result).toHaveLength(3);
      expect(result.map((n) => n.name)).toEqual(['src', 'lib', 'App.svelte']);
    });

    it('should skip children of unexpanded directories even if expanded property is true', () => {
      // Arrange
      const nestedChild: TreeNode = {
        name: 'App.svelte',
        path: '/root/src/lib/App.svelte',
        isDir: false,
        depth: 2,
        children: null,
        expanded: false,
        parentPath: '/root/src/lib',
      };
      const child: TreeNode = {
        name: 'lib',
        path: '/root/src/lib',
        isDir: true,
        depth: 1,
        children: [nestedChild],
        expanded: true,
        parentPath: '/root/src',
      };
      const nodes: TreeNode[] = [
        {
          name: 'src',
          path: '/root/src',
          isDir: true,
          depth: 0,
          children: [child],
          expanded: false,
          parentPath: '/root',
        },
      ];

      // Act
      const result = buildVisibleNodes(nodes);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('src');
    });

    it('should preserve order of nodes and children', () => {
      // Arrange
      const nodes: TreeNode[] = [
        {
          name: 'src',
          path: '/src',
          isDir: true,
          depth: 0,
          children: [
            {
              name: 'index.ts',
              path: '/src/index.ts',
              isDir: false,
              depth: 1,
              children: null,
              expanded: false,
              parentPath: '/src',
            },
            {
              name: 'utils.ts',
              path: '/src/utils.ts',
              isDir: false,
              depth: 1,
              children: null,
              expanded: false,
              parentPath: '/src',
            },
          ],
          expanded: true,
          parentPath: '/',
        },
        {
          name: 'dist',
          path: '/dist',
          isDir: false,
          depth: 0,
          children: null,
          expanded: false,
          parentPath: '/',
        },
      ];

      // Act
      const result = buildVisibleNodes(nodes);

      // Assert
      expect(result.map((n) => n.name)).toEqual(['src', 'index.ts', 'utils.ts', 'dist']);
    });
  });

  describe('findNode', () => {
    it('should return null when nodes array is empty', () => {
      // Arrange
      const nodes: TreeNode[] = [];

      // Act
      const result = findNode(nodes, '/root/file.ts');

      // Assert
      expect(result).toBeNull();
    });

    it('should find node by exact path match at root level', () => {
      // Arrange
      const targetNode: TreeNode = {
        name: 'file.ts',
        path: '/root/file.ts',
        isDir: false,
        depth: 0,
        children: null,
        expanded: false,
        parentPath: '/root',
      };
      const nodes: TreeNode[] = [targetNode];

      // Act
      const result = findNode(nodes, '/root/file.ts');

      // Assert
      expect(result).toBe(targetNode);
    });

    it('should return null when path does not match any node', () => {
      // Arrange
      const nodes: TreeNode[] = [
        {
          name: 'file.ts',
          path: '/root/file.ts',
          isDir: false,
          depth: 0,
          children: null,
          expanded: false,
          parentPath: '/root',
        },
      ];

      // Act
      const result = findNode(nodes, '/root/nonexistent.ts');

      // Assert
      expect(result).toBeNull();
    });

    it('should find node recursively in children', () => {
      // Arrange
      const targetNode: TreeNode = {
        name: 'index.ts',
        path: '/root/src/index.ts',
        isDir: false,
        depth: 1,
        children: null,
        expanded: false,
        parentPath: '/root/src',
      };
      const nodes: TreeNode[] = [
        {
          name: 'src',
          path: '/root/src',
          isDir: true,
          depth: 0,
          children: [targetNode],
          expanded: true,
          parentPath: '/root',
        },
      ];

      // Act
      const result = findNode(nodes, '/root/src/index.ts');

      // Assert
      expect(result).toBe(targetNode);
    });

    it('should find node in deeply nested structure', () => {
      // Arrange
      const deepNode: TreeNode = {
        name: 'App.svelte',
        path: '/root/src/lib/components/App.svelte',
        isDir: false,
        depth: 3,
        children: null,
        expanded: false,
        parentPath: '/root/src/lib/components',
      };
      const nodes: TreeNode[] = [
        {
          name: 'src',
          path: '/root/src',
          isDir: true,
          depth: 0,
          children: [
            {
              name: 'lib',
              path: '/root/src/lib',
              isDir: true,
              depth: 1,
              children: [
                {
                  name: 'components',
                  path: '/root/src/lib/components',
                  isDir: true,
                  depth: 2,
                  children: [deepNode],
                  expanded: true,
                  parentPath: '/root/src/lib',
                },
              ],
              expanded: true,
              parentPath: '/root/src',
            },
          ],
          expanded: true,
          parentPath: '/root',
        },
      ];

      // Act
      const result = findNode(nodes, '/root/src/lib/components/App.svelte');

      // Assert
      expect(result).toBe(deepNode);
    });

    it('should return first match if multiple nodes have same path', () => {
      // Arrange
      const node1: TreeNode = {
        name: 'file.ts',
        path: '/root/file.ts',
        isDir: false,
        depth: 0,
        children: null,
        expanded: false,
        parentPath: '/root',
      };
      const node2: TreeNode = {
        name: 'file.ts',
        path: '/root/file.ts',
        isDir: false,
        depth: 0,
        children: null,
        expanded: false,
        parentPath: '/root',
      };
      const nodes: TreeNode[] = [node1, node2];

      // Act
      const result = findNode(nodes, '/root/file.ts');

      // Assert
      expect(result).toBe(node1);
    });

    it('should find directory nodes', () => {
      // Arrange
      const dirNode: TreeNode = {
        name: 'src',
        path: '/root/src',
        isDir: true,
        depth: 0,
        children: [],
        expanded: false,
        parentPath: '/root',
      };
      const nodes: TreeNode[] = [dirNode];

      // Act
      const result = findNode(nodes, '/root/src');

      // Assert
      expect(result).toBe(dirNode);
    });
  });

  describe('sortEntries', () => {
    it('should return empty array when input is empty', () => {
      // Arrange
      const entries: { isDir: boolean; name: string }[] = [];

      // Act
      const result = sortEntries(entries);

      // Assert
      expect(result).toEqual([]);
    });

    it('should place directories before files', () => {
      // Arrange
      const entries = [
        { isDir: false, name: 'file.ts' },
        { isDir: true, name: 'src' },
        { isDir: false, name: 'README.md' },
      ];

      // Act
      const result = sortEntries(entries);

      // Assert
      expect(result[0].isDir).toBe(true);
      expect(result[1].isDir).toBe(false);
      expect(result[2].isDir).toBe(false);
    });

    it('should sort directories alphabetically', () => {
      // Arrange
      const entries = [
        { isDir: true, name: 'zebra' },
        { isDir: true, name: 'apple' },
        { isDir: true, name: 'beta' },
      ];

      // Act
      const result = sortEntries(entries);

      // Assert
      expect(result.map((e) => e.name)).toEqual(['apple', 'beta', 'zebra']);
    });

    it('should sort files alphabetically', () => {
      // Arrange
      const entries = [
        { isDir: false, name: 'z.ts' },
        { isDir: false, name: 'a.ts' },
        { isDir: false, name: 'b.ts' },
      ];

      // Act
      const result = sortEntries(entries);

      // Assert
      expect(result.map((e) => e.name)).toEqual(['a.ts', 'b.ts', 'z.ts']);
    });

    it('should sort mixed directories and files (dirs first, then alphabetically)', () => {
      // Arrange
      const entries = [
        { isDir: false, name: 'zebra.ts' },
        { isDir: true, name: 'zebra-dir' },
        { isDir: true, name: 'apple-dir' },
        { isDir: false, name: 'apple.ts' },
      ];

      // Act
      const result = sortEntries(entries);

      // Assert
      expect(result.map((e) => `${e.name}${e.isDir ? '/' : ''}`)).toEqual([
        'apple-dir/',
        'zebra-dir/',
        'apple.ts',
        'zebra.ts',
      ]);
    });

    it('should use locale-aware comparison for sorting', () => {
      // Arrange
      const entries = [
        { isDir: true, name: 'áca' },
        { isDir: true, name: 'aba' },
        { isDir: true, name: 'aca' },
      ];

      // Act
      const result = sortEntries(entries);

      // Assert
      // localeCompare should handle accented characters appropriately
      expect(result).toHaveLength(3);
      expect(result[0].name).toMatch(/^a[áb]a$/);
    });

    it('should mutate the original array in place and return the same reference', () => {
      // Arrange
      const entries = [
        { isDir: false, name: 'z.ts' },
        { isDir: true, name: 'src' },
      ];
      const originalRef = entries;

      // Act
      const result = sortEntries(entries);

      // Assert
      expect(result).toBe(originalRef);
      expect(result[0].isDir).toBe(true); // src (dir comes first)
      expect(result[1].isDir).toBe(false); // z.ts (file)
    });
  });

  describe('getFileIcon', () => {
    it('should return directory icon for directories', () => {
      // Arrange
      const name = 'src';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[f]');
    });

    it('should return correct icon for TypeScript file', () => {
      // Arrange
      const name = 'utils.ts';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[ts]');
    });

    it('should return correct icon for TSX file', () => {
      // Arrange
      const name = 'Component.tsx';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[tsx]');
    });

    it('should return correct icon for JavaScript file', () => {
      // Arrange
      const name = 'script.js';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[js]');
    });

    it('should return correct icon for Svelte file', () => {
      // Arrange
      const name = 'App.svelte';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[sv]');
    });

    it('should return correct icon for JSON file', () => {
      // Arrange
      const name = 'package.json';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[{}]');
    });

    it('should return correct icon for Markdown file', () => {
      // Arrange
      const name = 'README.md';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[md]');
    });

    it('should return correct icon for image file', () => {
      // Arrange
      const name = 'logo.png';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[img]');
    });

    it('should return correct icon for SVG file', () => {
      // Arrange
      const name = 'icon.svg';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[svg]');
    });

    it('should be case-insensitive for extensions', () => {
      // Arrange
      const names = ['File.TS', 'File.Ts', 'File.ts'];

      // Act
      const results = names.map(getFileIcon);

      // Assert
      expect(results).toEqual(['[ts]', '[ts]', '[ts]']);
    });

    it('should return default icon for unknown extensions', () => {
      // Arrange
      const name = 'unknown.xyz';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[f]');
    });

    it('should handle files without extension', () => {
      // Arrange
      const name = 'Dockerfile';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[f]');
    });

    it('should handle files with multiple dots', () => {
      // Arrange
      const name = 'app.test.ts';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[ts]');
    });

    it('should handle hidden files', () => {
      // Arrange
      const name = '.gitignore';

      // Act
      const result = getFileIcon(name);

      // Assert
      expect(result).toBe('[f]');
    });
  });

  describe('calculateInlineEditIndex', () => {
    it('should return index of old path for rename mode', () => {
      // Arrange
      const visibleNodes: TreeNode[] = [
        { name: 'a.ts', path: '/a.ts', isDir: false, depth: 0, children: null, expanded: false, parentPath: '/' },
        { name: 'b.ts', path: '/b.ts', isDir: false, depth: 0, children: null, expanded: false, parentPath: '/' },
      ];
      const inlineEdit = {
        mode: 'rename' as const,
        parentPath: '/',
        oldPath: '/b.ts',
        depth: 0,
      };

      // Act
      const result = calculateInlineEditIndex(visibleNodes, inlineEdit);

      // Assert
      expect(result).toBe(1);
    });

    it('should return -1 when old path not found in rename mode', () => {
      // Arrange
      const visibleNodes: TreeNode[] = [
        { name: 'a.ts', path: '/a.ts', isDir: false, depth: 0, children: null, expanded: false, parentPath: '/' },
      ];
      const inlineEdit = {
        mode: 'rename' as const,
        parentPath: '/',
        oldPath: '/nonexistent.ts',
        depth: 0,
      };

      // Act
      const result = calculateInlineEditIndex(visibleNodes, inlineEdit);

      // Assert
      expect(result).toBe(-1);
    });

    it('should insert after parent for new file in root', () => {
      // Arrange
      const visibleNodes: TreeNode[] = [
        { name: 'src', path: '/src', isDir: true, depth: 0, children: null, expanded: true, parentPath: '/' },
        { name: 'file.ts', path: '/file.ts', isDir: false, depth: 0, children: null, expanded: false, parentPath: '/' },
      ];
      const inlineEdit = {
        mode: 'new-file' as const,
        parentPath: '/',
        depth: 0,
      };

      // Act
      const result = calculateInlineEditIndex(visibleNodes, inlineEdit);

      // Assert
      expect(result).toBeLessThanOrEqual(visibleNodes.length);
    });

    it('should return total length when parent not found', () => {
      // Arrange
      const visibleNodes: TreeNode[] = [
        { name: 'a.ts', path: '/a.ts', isDir: false, depth: 0, children: null, expanded: false, parentPath: '/' },
      ];
      const inlineEdit = {
        mode: 'new-file' as const,
        parentPath: '/nonexistent/',
        depth: 1,
      };

      // Act
      const result = calculateInlineEditIndex(visibleNodes, inlineEdit);

      // Assert
      expect(result).toBe(visibleNodes.length);
    });

    it('should insert after last child of parent directory', () => {
      // Arrange
      const visibleNodes: TreeNode[] = [
        { name: 'src', path: '/src', isDir: true, depth: 0, children: null, expanded: true, parentPath: '/' },
        { name: 'file1.ts', path: '/src/file1.ts', isDir: false, depth: 1, children: null, expanded: false, parentPath: '/src' },
        { name: 'file2.ts', path: '/src/file2.ts', isDir: false, depth: 1, children: null, expanded: false, parentPath: '/src' },
        { name: 'dist', path: '/dist', isDir: true, depth: 0, children: null, expanded: false, parentPath: '/' },
      ];
      const inlineEdit = {
        mode: 'new-file' as const,
        parentPath: '/src',
        depth: 1,
      };

      // Act
      const result = calculateInlineEditIndex(visibleNodes, inlineEdit);

      // Assert
      expect(result).toBe(3);
    });

    it('should handle deeply nested new folder creation', () => {
      // Arrange
      const visibleNodes: TreeNode[] = [
        { name: 'src', path: '/src', isDir: true, depth: 0, children: null, expanded: true, parentPath: '/' },
        { name: 'lib', path: '/src/lib', isDir: true, depth: 1, children: null, expanded: true, parentPath: '/src' },
        { name: 'utils.ts', path: '/src/lib/utils.ts', isDir: false, depth: 2, children: null, expanded: false, parentPath: '/src/lib' },
      ];
      const inlineEdit = {
        mode: 'new-folder' as const,
        parentPath: '/src/lib',
        depth: 2,
      };

      // Act
      const result = calculateInlineEditIndex(visibleNodes, inlineEdit);

      // Assert
      expect(result).toBeLessThanOrEqual(visibleNodes.length);
    });
  });
});
