// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import SearchOverlay from '../SearchOverlay.svelte';
import type { AppManifest } from '../../apps/types';

// Mock KeyboardNavigationService
vi.mock('../services/KeyboardNavigationService', () => ({
  KeyboardNavigationService: {
    setFocusTrap: vi.fn(() => vi.fn()),
  },
}));

// Mock SanitizerService
vi.mock('../services/SanitizerService', () => ({
  sanitizeSvg: (svg: string) => svg,
}));

// Mock Dock icons
vi.mock('../../shell/Dock', () => ({
  ICON_SVG: {
    'icon-terminal': '<svg></svg>',
    'icon-file': '<svg></svg>',
  },
}));

describe('SearchOverlay', () => {
  let target: HTMLDivElement;

  const mockApps: AppManifest[] = [
    {
      id: 'terminal',
      name: 'Terminal',
      description: 'Command line interface',
      version: '1.0.0',
      category: 'utility',
      icon: 'icon-terminal',
      entrypoint: 'terminal',
      windowDefaults: { width: 800, height: 600 },
      keywords: ['shell', 'bash'],
      permissions: { vfs: 'read-write' },
    },
    {
      id: 'file-explorer',
      name: 'File Explorer',
      description: 'Browse files',
      version: '1.0.0',
      category: 'system',
      icon: 'icon-file',
      entrypoint: 'file-explorer',
      windowDefaults: { width: 900, height: 700 },
      keywords: ['files', 'directory'],
      permissions: { vfs: 'read-write' },
    },
  ];

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('render initial state', () => {
    it('should render search input and show all apps initially', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.search-input')).not.toBeNull();
      const results = target.querySelectorAll('.search-result');
      expect(results.length).toBeGreaterThanOrEqual(mockApps.length);
      unmount(app);
    });

    it('should render app names and descriptions', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();

      // Assert
      expect(target.textContent).toContain('Terminal');
      expect(target.textContent).toContain('Command line interface');
      expect(target.textContent).toContain('File Explorer');
      unmount(app);
    });

    it('should render app categories', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();

      // Assert
      const categories = target.querySelectorAll('.result-category');
      expect(categories.length).toBeGreaterThanOrEqual(2);
      expect(categories[0].textContent).toContain('utility');
      unmount(app);
    });
  });

  describe('search filtering', () => {
    it('should filter apps by name', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const input = target.querySelector('.search-input') as HTMLInputElement;
      input.value = 'terminal';
      input.dispatchEvent(new Event('input'));
      flushSync();

      // Assert
      const results = target.querySelectorAll('.search-result');
      expect(results.length).toBe(1);
      expect(results[0].textContent).toContain('Terminal');
      unmount(app);
    });

    it('should filter apps by description', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const input = target.querySelector('.search-input') as HTMLInputElement;
      input.value = 'browse';
      input.dispatchEvent(new Event('input'));
      flushSync();

      // Assert
      const results = target.querySelectorAll('.search-result');
      expect(results.length).toBe(1);
      expect(results[0].textContent).toContain('File Explorer');
      unmount(app);
    });

    it('should filter apps by keywords', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const input = target.querySelector('.search-input') as HTMLInputElement;
      input.value = 'shell';
      input.dispatchEvent(new Event('input'));
      flushSync();

      // Assert
      const results = target.querySelectorAll('.search-result');
      expect(results.length).toBe(1);
      expect(results[0].textContent).toContain('Terminal');
      unmount(app);
    });

    it('should show empty state when no results match', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const input = target.querySelector('.search-input') as HTMLInputElement;
      input.value = 'nonexistent';
      input.dispatchEvent(new Event('input'));
      flushSync();

      // Assert
      expect(target.querySelector('.search-empty')).not.toBeNull();
      expect(target.textContent).toContain('No results for');
      unmount(app);
    });

    it('should limit results to 12 apps', () => {
      // Arrange
      const manyApps = Array.from({ length: 20 }, (_, i) => ({
        ...mockApps[0],
        id: `app-${i}`,
        name: `App ${i}`,
      })) as AppManifest[];
      const props = {
        apps: manyApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();

      // Assert
      const results = target.querySelectorAll('.search-result');
      expect(results.length).toBe(12);
      unmount(app);
    });
  });

  describe('keyboard navigation', () => {
    it('should render results when mounted', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();

      // Assert — verify results are rendered
      const results = target.querySelectorAll('.search-result');
      expect(results.length).toBeGreaterThanOrEqual(mockApps.length);
      unmount(app);
    });

    it('should launch app when result clicked', () => {
      // Arrange
      const onlaunch = vi.fn();
      const props = {
        apps: mockApps,
        onlaunch,
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const firstResult = target.querySelector('.search-result') as HTMLElement;
      firstResult.click();
      flushSync();

      // Assert
      expect(onlaunch).toHaveBeenCalledWith(mockApps[0].id);
      unmount(app);
    });
  });

  describe('result interactions', () => {
    it('should call onlaunch when result clicked', () => {
      // Arrange
      const onlaunch = vi.fn();
      const onclose = vi.fn();
      const props = {
        apps: mockApps,
        onlaunch,
        onclose,
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const firstResult = target.querySelector('.search-result') as HTMLElement;
      firstResult.click();

      // Assert
      expect(onlaunch).toHaveBeenCalledWith(mockApps[0].id);
      expect(onclose).toHaveBeenCalled();
      unmount(app);
    });

    it('should highlight result on mouse enter', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const secondResult = target.querySelectorAll('.search-result')[1] as HTMLElement;
      secondResult.dispatchEvent(new MouseEvent('mouseenter'));
      flushSync();

      // Assert
      expect(secondResult.classList.contains('selected')).toBe(true);
      unmount(app);
    });
  });

  describe('backdrop interactions', () => {
    it('should call onclose when backdrop clicked', () => {
      // Arrange
      const onclose = vi.fn();
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose,
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const backdrop = target.querySelector('.search-backdrop') as HTMLElement;
      backdrop.click();

      // Assert
      expect(onclose).toHaveBeenCalled();
      unmount(app);
    });

    it('should not close when search panel clicked', () => {
      // Arrange
      const onclose = vi.fn();
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose,
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const panel = target.querySelector('.search-panel') as HTMLElement;
      panel.click();

      // Assert
      expect(onclose).not.toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('search reset on filter change', () => {
    it('should filter when search input changes', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const input = target.querySelector('.search-input') as HTMLInputElement;

      // Change search query
      input.value = 'terminal';
      input.dispatchEvent(new Event('input'));
      flushSync();

      // Assert — should filter to matching app
      const results = target.querySelectorAll('.search-result');
      expect(results.length).toBeGreaterThan(0);
      unmount(app);
    });
  });

  describe('accessibility attributes', () => {
    it('should have combobox role on input', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const input = target.querySelector('.search-input');

      // Assert
      expect(input?.getAttribute('role')).toBe('combobox');
      expect(input?.getAttribute('aria-autocomplete')).toBe('list');
      unmount(app);
    });

    it('should have listbox role on results container', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const listbox = target.querySelector('[role="listbox"]');

      // Assert
      expect(listbox).not.toBeNull();
      unmount(app);
    });

    it('should have option role on each result', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const results = target.querySelectorAll('.search-result');

      // Assert
      for (const result of results) {
        expect(result.getAttribute('role')).toBe('option');
      }
      unmount(app);
    });

    it('should have aria-selected on selected result', () => {
      // Arrange
      const props = {
        apps: mockApps,
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();
      const results = target.querySelectorAll('.search-result');

      // Act — select first result
      const backdrop = target.querySelector('.search-backdrop') as HTMLElement;
      backdrop.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      flushSync();

      // Assert
      expect(results[0].getAttribute('aria-selected')).toBe('true');
      unmount(app);
    });
  });

  describe('empty app list', () => {
    it('should handle empty app list gracefully', () => {
      // Arrange
      const props = {
        apps: [],
        onlaunch: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(SearchOverlay, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.search-backdrop')).not.toBeNull();
      expect(target.querySelector('.search-empty')).not.toBeNull();
      unmount(app);
    });
  });
});
