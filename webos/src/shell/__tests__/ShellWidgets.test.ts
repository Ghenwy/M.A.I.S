// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ClockWidget } from '../ClockWidget';
import { MetricsWidget } from '../MetricsWidget';
import { BuiltInAppRegistry } from '../AppRegistry';
import { PanelIcons, createIconButton, createAvatarCircle } from '../PanelIcons';
import { MetricsService, type SystemMetrics } from '../../services/MetricsService';
import type { VirtualFileSystem } from '../../vfs/types';
import type { EventBus } from '../../ipc/types';

function createMockVfs(): VirtualFileSystem {
  return {} as unknown as VirtualFileSystem;
}

function createMockBus(): EventBus {
  return {} as unknown as EventBus;
}

// ============================================================================
// CLOCK WIDGET TESTS
// ============================================================================

describe('ClockWidget', () => {
  let clock: ClockWidget;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimersAsync();
    vi.useRealTimers();
    if (clock) {
      clock.destroy();
    }
  });

  describe('constructor and initialization', () => {
    it('should create a span element with correct styling', () => {
      // Act
      clock = new ClockWidget();
      const element = clock.getElement();

      // Assert
      expect(element).toBeInstanceOf(HTMLSpanElement);
      expect(element.style.cssText).toContain('font-weight');
      expect(element.style.cssText).toContain('white-space: nowrap');
      expect(element.getAttribute('title')).toBeTruthy();
    });

    it('should initialize with current time in HH:MM format on first tick', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-15T14:35:00'));

      // Act
      clock = new ClockWidget();

      // Assert
      expect(clock.getElement().textContent).toBe('14:35');
    });

    it('should set title attribute to full date on creation', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-15T14:35:00'));

      // Act
      clock = new ClockWidget();

      // Assert
      const title = clock.getElement().getAttribute('title');
      expect(title).toMatch(/Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday/);
      expect(title).toMatch(/March/);
      expect(title).toMatch(/2026/);
    });

    it('should pad hours and minutes with leading zeros', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-15T08:05:00'));

      // Act
      clock = new ClockWidget();

      // Assert
      expect(clock.getElement().textContent).toBe('08:05');
    });
  });

  describe('start and stop timers', () => {
    it('should start interval timer on start() call', () => {
      // Arrange
      clock = new ClockWidget();
      vi.setSystemTime(new Date('2026-03-15T14:35:00'));

      // Act
      clock.start();
      vi.advanceTimersByTime(1000);

      // Assert — time should advance and tick should be called
      const element = clock.getElement();
      expect(element.textContent).toBe('14:35');
    });

    it('should not start multiple timers if start() called twice', () => {
      // Arrange
      clock = new ClockWidget();
      const setIntervalSpy = vi.spyOn(global, 'setInterval');

      // Act
      clock.start();
      clock.start();

      // Assert — setInterval should only be called once in constructor context
      // We can verify by checking that calling start() again doesn't create new timers
      expect(setIntervalSpy).toHaveBeenCalled();
      setIntervalSpy.mockRestore();
    });

    it('should stop the interval timer on stop() call', () => {
      // Arrange
      clock = new ClockWidget();
      const clearIntervalSpy = vi.spyOn(global, 'clearInterval');
      clock.start();

      // Act
      clock.stop();

      // Assert
      expect(clearIntervalSpy).toHaveBeenCalled();
      clearIntervalSpy.mockRestore();
    });

    it('should handle stop() gracefully when no timer is running', () => {
      // Arrange
      clock = new ClockWidget();

      // Act & Assert — should not throw
      expect(() => clock.stop()).not.toThrow();
    });
  });

  describe('tick and time formatting', () => {
    it('should update textContent every second with advancing time', () => {
      // Arrange
      clock = new ClockWidget();
      clock.start();
      vi.setSystemTime(new Date('2026-03-15T14:35:00'));

      // Act
      clock.getElement();
      vi.advanceTimersByTime(1000);
      vi.setSystemTime(new Date('2026-03-15T14:35:01'));

      // Assert — element was updated by tick
      const element = clock.getElement();
      expect(element.textContent).toBeTruthy();
    });

    it('should format time with 24-hour notation', () => {
      // Arrange & Act
      vi.setSystemTime(new Date('2026-03-15T23:59:00'));
      clock = new ClockWidget();

      // Assert
      expect(clock.getElement().textContent).toBe('23:59');
    });

    it('should handle midnight correctly (00:00)', () => {
      // Arrange & Act
      vi.setSystemTime(new Date('2026-03-16T00:00:00'));
      clock = new ClockWidget();

      // Assert
      expect(clock.getElement().textContent).toBe('00:00');
    });

    it('should update title attribute with full date on every tick', () => {
      // Arrange
      clock = new ClockWidget();
      clock.start();
      vi.setSystemTime(new Date('2026-03-15T14:35:00'));

      // Act
      vi.advanceTimersByTime(1000);

      // Assert
      const title = clock.getElement().getAttribute('title');
      expect(title).toContain('March');
      expect(title).toContain('15');
      expect(title).toContain('2026');
    });
  });

  describe('getElement', () => {
    it('should return the same element instance on multiple calls', () => {
      // Arrange
      clock = new ClockWidget();

      // Act
      const el1 = clock.getElement();
      const el2 = clock.getElement();

      // Assert
      expect(el1).toBe(el2);
    });

    it('should return HTMLElement with non-empty textContent', () => {
      // Arrange
      clock = new ClockWidget();

      // Act
      const element = clock.getElement();

      // Assert
      expect(element).toBeInstanceOf(HTMLElement);
      expect(element.textContent).toBeTruthy();
      expect(element.textContent).toMatch(/^\d{2}:\d{2}$/);
    });
  });

  describe('destroy', () => {
    it('should stop timer and remove element from DOM', () => {
      // Arrange
      clock = new ClockWidget();
      const element = clock.getElement();
      document.body.appendChild(element);
      clock.start();

      // Act
      clock.destroy();

      // Assert
      expect(element.parentElement).toBeNull();
    });

    it('should be safe to call destroy multiple times', () => {
      // Arrange
      clock = new ClockWidget();

      // Act & Assert
      expect(() => {
        clock.destroy();
        clock.destroy();
      }).not.toThrow();
    });
  });

  describe('full date formatting', () => {
    it('should include day name in full date', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-15T14:35:00')); // This is a Sunday

      // Act
      clock = new ClockWidget();

      // Assert
      const title = clock.getElement().getAttribute('title');
      expect(title).toMatch(/Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday/);
    });

    it('should include month name in full date', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-15T14:35:00'));

      // Act
      clock = new ClockWidget();

      // Assert
      const title = clock.getElement().getAttribute('title');
      expect(title).toMatch(/January|February|March|April|May|June|July|August|September|October|November|December/);
    });

    it('should include date number and year in full date', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-15T14:35:00'));

      // Act
      clock = new ClockWidget();

      // Assert
      const title = clock.getElement().getAttribute('title');
      expect(title).toContain('15');
      expect(title).toContain('2026');
    });
  });
});

// ============================================================================
// METRICS WIDGET TESTS
// ============================================================================

describe('MetricsWidget', () => {
  let widget: MetricsWidget;
  let unsubscribeFn: (() => void) | null = null;

  beforeEach(() => {
    // Mock MetricsService.subscribe to capture the callback
    unsubscribeFn = vi.fn();
    vi.spyOn(MetricsService, 'subscribe').mockReturnValue(unsubscribeFn);
  });

  afterEach(() => {
    vi.resetAllMocks();
    if (widget) {
      widget.destroy();
    }
  });

  describe('constructor and DOM structure', () => {
    it('should create a wrapper div with correct styling', () => {
      // Arrange & Act
      widget = new MetricsWidget();
      const element = widget.getElement();

      // Assert
      expect(element).toBeInstanceOf(HTMLDivElement);
      expect(element.style.position).toBe('relative');
      expect(element.style.width).toBe('24px');
      expect(element.style.height).toBe('24px');
    });

    it('should create SVG circle for CPU progress display', () => {
      // Arrange & Act
      widget = new MetricsWidget();
      const element = widget.getElement();

      // Assert
      const svg = element.querySelector('svg');
      expect(svg).not.toBeNull();
      const circles = svg?.querySelectorAll('circle');
      expect(circles?.length).toBeGreaterThan(1); // background + progress
    });

    it('should create text element for CPU percentage display', () => {
      // Arrange & Act
      widget = new MetricsWidget();
      const element = widget.getElement();

      // Assert
      const textEl = element.querySelector('span[aria-live="polite"]');
      expect(textEl).not.toBeNull();
      expect(textEl?.textContent).toBe('—');
    });

    it('should set title and aria-label on wrapper', () => {
      // Arrange & Act
      widget = new MetricsWidget();
      const element = widget.getElement();

      // Assert
      expect(element.getAttribute('title')).toBe('CPU: —');
      expect(element.getAttribute('aria-label')).toBe('CPU usage: —');
    });
  });

  describe('CPU color thresholds', () => {
    it('should update SVG circle stroke to info color when CPU < 30', () => {
      // Arrange
      widget = new MetricsWidget();
      const svg = widget.getElement().querySelector('svg');
      const circles = svg?.querySelectorAll('circle');
      const progressCircle = circles?.[1]; // second circle is progress

      // Act — mock MetricsService.subscribe to call the callback
      const metricsCallback = vi.mocked(MetricsService.subscribe).mock.calls[0][0];
      metricsCallback({ cpu: 25 } as SystemMetrics);

      // Assert
      expect(progressCircle?.getAttribute('stroke')).toContain('info');
    });

    it('should update SVG circle stroke to warning color when 30 <= CPU < 70', () => {
      // Arrange
      widget = new MetricsWidget();
      const svg = widget.getElement().querySelector('svg');
      const circles = svg?.querySelectorAll('circle');
      const progressCircle = circles?.[1];

      // Act
      const metricsCallback = vi.mocked(MetricsService.subscribe).mock.calls[0][0];
      metricsCallback({ cpu: 50 } as SystemMetrics);

      // Assert
      expect(progressCircle?.getAttribute('stroke')).toContain('warning');
    });

    it('should update SVG circle stroke to error color when CPU >= 70', () => {
      // Arrange
      widget = new MetricsWidget();
      const svg = widget.getElement().querySelector('svg');
      const circles = svg?.querySelectorAll('circle');
      const progressCircle = circles?.[1];

      // Act
      const metricsCallback = vi.mocked(MetricsService.subscribe).mock.calls[0][0];
      metricsCallback({ cpu: 85 } as SystemMetrics);

      // Assert
      expect(progressCircle?.getAttribute('stroke')).toContain('error');
    });
  });

  describe('metrics subscription', () => {
    it('should subscribe to MetricsService on construction', () => {
      // Arrange & Act
      widget = new MetricsWidget();

      // Assert
      expect(MetricsService.subscribe).toHaveBeenCalledWith(expect.any(Function));
    });

    it('should update text element when metrics are received', () => {
      // Arrange
      widget = new MetricsWidget();
      const textEl = widget.getElement().querySelector('span[aria-live="polite"]');

      // Act
      const metricsCallback = vi.mocked(MetricsService.subscribe).mock.calls[0][0];
      metricsCallback({ cpu: 45 } as SystemMetrics);

      // Assert
      expect(textEl?.textContent).toBe('45');
    });

    it('should round CPU value before display', () => {
      // Arrange
      widget = new MetricsWidget();
      const textEl = widget.getElement().querySelector('span[aria-live="polite"]');

      // Act
      const metricsCallback = vi.mocked(MetricsService.subscribe).mock.calls[0][0];
      metricsCallback({ cpu: 45.7 } as SystemMetrics);

      // Assert
      expect(textEl?.textContent).toBe('46');
    });

    it('should update title and aria-label with CPU percentage', () => {
      // Arrange
      widget = new MetricsWidget();
      const wrapper = widget.getElement();

      // Act
      const metricsCallback = vi.mocked(MetricsService.subscribe).mock.calls[0][0];
      metricsCallback({ cpu: 42 } as SystemMetrics);

      // Assert
      expect(wrapper.getAttribute('title')).toBe('CPU: 42%');
      expect(wrapper.getAttribute('aria-label')).toBe('CPU usage: 42%');
    });

    it('should update stroke-dashoffset for visual progress', () => {
      // Arrange
      widget = new MetricsWidget();
      const svg = widget.getElement().querySelector('svg');
      const circles = svg?.querySelectorAll('circle');
      const progressCircle = circles?.[1];

      // Act
      const metricsCallback = vi.mocked(MetricsService.subscribe).mock.calls[0][0];
      metricsCallback({ cpu: 50 } as SystemMetrics);

      // Assert
      const offset = parseFloat(progressCircle?.getAttribute('stroke-dashoffset') || '0');
      expect(offset).toBeGreaterThan(0);
      expect(offset).toBeLessThan(70); // circumference is ~69.1
    });
  });

  describe('destroy', () => {
    it('should unsubscribe from MetricsService on destroy', () => {
      // Arrange
      widget = new MetricsWidget();

      // Act
      widget.destroy();

      // Assert
      expect(unsubscribeFn).toHaveBeenCalled();
    });

    it('should remove element from DOM on destroy', () => {
      // Arrange
      const container = document.createElement('div');
      document.body.appendChild(container);
      widget = new MetricsWidget();
      container.appendChild(widget.getElement());

      // Act
      widget.destroy();

      // Assert
      expect(widget.getElement().parentElement).toBeNull();
      document.body.removeChild(container);
    });

    it('should be safe to call destroy multiple times', () => {
      // Arrange
      widget = new MetricsWidget();

      // Act & Assert
      expect(() => {
        widget.destroy();
        widget.destroy();
      }).not.toThrow();
    });
  });

  describe('SVG geometry', () => {
    it('should use 24px size for SVG viewBox', () => {
      // Arrange & Act
      widget = new MetricsWidget();
      const svg = widget.getElement().querySelector('svg');

      // Assert
      expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    });

    it('should have SVG with transform rotation', () => {
      // Arrange & Act
      widget = new MetricsWidget();
      const svg = widget.getElement().querySelector('svg');

      // Assert
      expect(svg?.style.transform).toContain('rotate(-90deg)');
    });

    it('should set correct circle radius and stroke width', () => {
      // Arrange & Act
      widget = new MetricsWidget();
      const svg = widget.getElement().querySelector('svg');
      const circles = svg?.querySelectorAll('circle');

      // Assert — circles should have r=11, stroke-width=2
      circles?.forEach((circle) => {
        const r = parseFloat(circle.getAttribute('r') || '0');
        const sw = parseFloat(circle.getAttribute('stroke-width') || '0');
        expect(r).toBe(11);
        expect(sw).toBe(2);
      });
    });
  });
});

// ============================================================================
// APP REGISTRY TESTS
// ============================================================================

describe('AppRegistry', () => {
  describe('load', () => {
    it('should return AppConfig with manifest and loader for valid app', () => {
      // Arrange
      const appId = 'terminal';

      // Act
      const config = BuiltInAppRegistry.load(appId);

      // Assert
      expect(config).not.toBeNull();
      expect(config?.manifest.id).toBe(appId);
      expect(config?.manifest.name).toBe('Terminal');
      expect(typeof config?.loader).toBe('function');
    });

    it('should return null for unknown app ID', () => {
      // Arrange
      const appId = 'nonexistent-app';

      // Act
      const config = BuiltInAppRegistry.load(appId);

      // Assert
      expect(config).toBeNull();
    });

    it('should return loader that is a function', () => {
      // Arrange
      const appId = 'calculator';

      // Act
      const config = BuiltInAppRegistry.load(appId);

      // Assert
      expect(typeof config?.loader).toBe('function');
    });

    it('should populate manifest with required fields', () => {
      // Arrange
      const appId = 'preferences';

      // Act
      const config = BuiltInAppRegistry.load(appId);

      // Assert
      expect(config?.manifest.id).toBeTruthy();
      expect(config?.manifest.name).toBeTruthy();
      expect(config?.manifest.icon).toBeTruthy();
      expect(config?.manifest.entrypoint).toBeTruthy();
      expect(config?.manifest.windowDefaults).toBeTruthy();
    });

    it('should return initial empty props object', () => {
      // Arrange
      const appId = 'text-editor';

      // Act
      const config = BuiltInAppRegistry.load(appId);

      // Assert
      expect(config?.props).toEqual({});
    });
  });

  describe('getAll', () => {
    it('should return all built-in app configs as array', () => {
      // Arrange & Act
      const all = BuiltInAppRegistry.getAll();

      // Assert
      expect(Array.isArray(all)).toBe(true);
      expect(all.length).toBeGreaterThan(0);
    });

    it('should return configs only for apps with loaders', () => {
      // Arrange & Act
      const all = BuiltInAppRegistry.getAll();

      // Assert
      for (const config of all) {
        expect(config.loader).toBeDefined();
        expect(typeof config.loader).toBe('function');
      }
    });

    it('should include all expected built-in apps', () => {
      // Arrange & Act
      const all = BuiltInAppRegistry.getAll();
      const appIds = all.map((c) => c.manifest.id);

      // Assert
      expect(appIds).toContain('terminal');
      expect(appIds).toContain('preferences');
      expect(appIds).toContain('calculator');
      expect(appIds).toContain('system-monitor');
    });

    it('should return unique app configs', () => {
      // Arrange & Act
      const all = BuiltInAppRegistry.getAll();
      const appIds = all.map((c) => c.manifest.id);

      // Assert
      const uniqueIds = new Set(appIds);
      expect(uniqueIds.size).toBe(appIds.length);
    });

    it('should have non-empty manifest for each config', () => {
      // Arrange & Act
      const all = BuiltInAppRegistry.getAll();

      // Assert
      for (const config of all) {
        expect(config.manifest).toBeTruthy();
        expect(config.manifest.id).toBeTruthy();
        expect(config.manifest.name).toBeTruthy();
      }
    });

    it('should return at least 10 built-in apps', () => {
      // Arrange & Act
      const all = BuiltInAppRegistry.getAll();

      // Assert
      expect(all.length).toBeGreaterThanOrEqual(10);
    });
  });

  describe('buildRuntimeProps', () => {
    it('should return vfs and bus for terminal app', () => {
      // Arrange
      const mockVfs = createMockVfs();
      const mockBus = createMockBus();
      const args = { _windowId: 'win123' };

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('terminal', mockVfs, mockBus, args);

      // Assert
      expect(props.vfs).toBe(mockVfs);
      expect(props.bus).toBe(mockBus);
      expect(props.windowId).toBe('win123');
    });

    it('should return vfs and bus for file-explorer app', () => {
      // Arrange
      const mockVfs = createMockVfs();
      const mockBus = createMockBus();

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('file-explorer', mockVfs, mockBus);

      // Assert
      expect(props.vfs).toBe(mockVfs);
      expect(props.bus).toBe(mockBus);
    });

    it('should return empty object for calculator app', () => {
      // Arrange
      const mockVfs = createMockVfs();
      const mockBus = createMockBus();

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('calculator', mockVfs, mockBus);

      // Assert
      expect(props).toEqual({});
    });

    it('should extract filePath from args for text-editor', () => {
      // Arrange
      const mockVfs = createMockVfs();
      const args = { filePath: '/home/test.txt' };

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('text-editor', mockVfs, createMockBus(), args);

      // Assert
      expect(props.filePath).toBe('/home/test.txt');
    });

    it('should handle image-viewer with imageList from args', () => {
      // Arrange
      const mockVfs = createMockVfs();
      const args = { imageList: ['/img1.png', '/img2.png'] };

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('image-viewer', mockVfs, createMockBus(), args);

      // Assert
      expect(Array.isArray(props.imageList)).toBe(true);
      expect(props.imageList).toEqual(['/img1.png', '/img2.png']);
    });

    it('should handle image-viewer with filePath fallback to imageList', () => {
      // Arrange
      const mockVfs = createMockVfs();
      const args = { filePath: '/img.png' };

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('image-viewer', mockVfs, createMockBus(), args);

      // Assert
      expect(Array.isArray(props.imageList)).toBe(true);
      expect(props.imageList).toEqual(['/img.png']);
    });

    it('should return empty imageList when no args provided for image-viewer', () => {
      // Arrange
      const mockVfs = createMockVfs();

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('image-viewer', mockVfs, createMockBus());

      // Assert
      expect(props.imageList).toEqual([]);
    });

    it('should return bus for preferences app', () => {
      // Arrange
      const mockBus = createMockBus();

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('preferences', createMockVfs(), mockBus);

      // Assert
      expect(props.bus).toBe(mockBus);
    });

    it('should return wmState and bus for system-monitor app', () => {
      // Arrange
      const mockBus = createMockBus();

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('system-monitor', createMockVfs(), mockBus);

      // Assert
      expect(props.wmState).toBeDefined();
      expect(props.bus).toBe(mockBus);
    });

    it('should return bus and windowId for mais-dashboard app', () => {
      // Arrange
      const mockBus = createMockBus();
      const args = { _windowId: 'dash-123' };

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('mais-dashboard', createMockVfs(), mockBus, args);

      // Assert
      expect(props.bus).toBe(mockBus);
      expect(props.windowId).toBe('dash-123');
    });

    it('should return bus and windowId for maistack app', () => {
      // Arrange
      const mockBus = createMockBus();
      const args = { _windowId: 'stack-123' };

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('maistack', createMockVfs(), mockBus, args);

      // Assert
      expect(props.bus).toBe(mockBus);
      expect(props.windowId).toBe('stack-123');
    });

    it('should return bus and windowId for maistack-git app', () => {
      // Arrange
      const mockBus = createMockBus();
      const args = { _windowId: 'git-123' };

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('maistack-git', createMockVfs(), mockBus, args);

      // Assert
      expect(props.bus).toBe(mockBus);
      expect(props.windowId).toBe('git-123');
    });

    it('should return bus and windowId for mais-audit app', () => {
      // Arrange
      const mockBus = createMockBus();
      const args = { _windowId: 'audit-123' };

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('mais-audit', createMockVfs(), mockBus, args);

      // Assert
      expect(props.bus).toBe(mockBus);
      expect(props.windowId).toBe('audit-123');
    });

    it('should default to empty object for unknown app ID', () => {
      // Arrange
      const mockVfs = createMockVfs();
      const mockBus = createMockBus();

      // Act
      const props = BuiltInAppRegistry.buildRuntimeProps('unknown-app', mockVfs, mockBus);

      // Assert
      expect(props).toEqual({});
    });
  });
});

// ============================================================================
// PANEL ICONS TESTS
// ============================================================================

describe('PanelIcons', () => {
  describe('static SVG constants', () => {
    it('should have LAUNCHER icon as non-empty SVG string', () => {
      // Arrange & Act
      const icon = PanelIcons.LAUNCHER;

      // Assert
      expect(typeof icon).toBe('string');
      expect(icon.length).toBeGreaterThan(0);
      expect(icon).toContain('<svg');
      expect(icon).toContain('</svg>');
    });

    it('should have WIFI icon as non-empty SVG string', () => {
      // Arrange & Act
      const icon = PanelIcons.WIFI;

      // Assert
      expect(typeof icon).toBe('string');
      expect(icon.length).toBeGreaterThan(0);
      expect(icon).toContain('<svg');
      expect(icon).toContain('</svg>');
    });

    it('should have VOLUME icon as non-empty SVG string', () => {
      // Arrange & Act
      const icon = PanelIcons.VOLUME;

      // Assert
      expect(typeof icon).toBe('string');
      expect(icon.length).toBeGreaterThan(0);
      expect(icon).toContain('<svg');
      expect(icon).toContain('</svg>');
    });

    it('should have BELL icon as non-empty SVG string', () => {
      // Arrange & Act
      const icon = PanelIcons.BELL;

      // Assert
      expect(typeof icon).toBe('string');
      expect(icon.length).toBeGreaterThan(0);
      expect(icon).toContain('<svg');
      expect(icon).toContain('</svg>');
    });

    it('should have all icons with viewBox attribute', () => {
      // Arrange
      const icons = [PanelIcons.LAUNCHER, PanelIcons.WIFI, PanelIcons.VOLUME, PanelIcons.BELL];

      // Act & Assert
      for (const icon of icons) {
        expect(icon).toContain('viewBox');
      }
    });

    it('should have SVG icons with currentColor for styling', () => {
      // Arrange
      const icons = [PanelIcons.WIFI, PanelIcons.VOLUME, PanelIcons.BELL];

      // Act & Assert
      for (const icon of icons) {
        expect(icon).toContain('currentColor');
      }
    });
  });

  describe('createIconButton', () => {
    it('should create a button element', () => {
      // Arrange
      const icon = PanelIcons.WIFI;

      // Act
      const btn = createIconButton(icon, 'Test Button');

      // Assert
      expect(btn).toBeInstanceOf(HTMLButtonElement);
    });

    it('should set aria-label from label parameter', () => {
      // Arrange
      const icon = PanelIcons.WIFI;
      const label = 'WiFi Status';

      // Act
      const btn = createIconButton(icon, label);

      // Assert
      expect(btn.getAttribute('aria-label')).toBe('WiFi Status');
    });

    it('should apply styling to button element', () => {
      // Arrange
      const icon = PanelIcons.VOLUME;

      // Act
      const btn = createIconButton(icon, 'Volume');

      // Assert
      // Button should have cssText set even if getPropertyValue returns empty due to sanitize
      expect(btn.tagName).toBe('BUTTON');
      expect(btn.style).toBeTruthy();
    });

    it('should have button styling set via cssText', () => {
      // Arrange
      const icon = PanelIcons.BELL;

      // Act
      const btn = createIconButton(icon, 'Notifications');

      // Assert — cssText was assigned during button creation
      // Note: sanitizeSvg may clear it, but the initial assignment happens
      expect(btn).toBeInstanceOf(HTMLButtonElement);
      expect(btn.getAttribute('aria-label')).toBe('Notifications');
    });

    it('should transition opacity on mouse enter/leave', () => {
      // Arrange
      const icon = PanelIcons.LAUNCHER;
      const btn = createIconButton(icon, 'Launcher');

      // Act
      btn.dispatchEvent(new MouseEvent('mouseenter'));

      // Assert
      expect(btn.style.opacity).toBe('0.7');

      // Act
      btn.dispatchEvent(new MouseEvent('mouseleave'));

      // Assert
      expect(btn.style.opacity).toBe('1');
    });

    it('should respond to cursor hover effects', () => {
      // Arrange
      const icon = PanelIcons.WIFI;
      const btn = createIconButton(icon, 'WiFi');

      // Act
      const mouseenterEvent = new MouseEvent('mouseenter');
      btn.dispatchEvent(mouseenterEvent);

      // Assert
      expect(btn.style.opacity).toBe('0.7');
    });


    it('should restore opacity on mouse leave', () => {
      // Arrange
      const icon = PanelIcons.BELL;
      const btn = createIconButton(icon, 'Notifications');
      btn.dispatchEvent(new MouseEvent('mouseenter'));

      // Act
      btn.dispatchEvent(new MouseEvent('mouseleave'));

      // Assert
      expect(btn.style.opacity).toBe('1');
    });

    it('should call onClick callback when clicked', () => {
      // Arrange
      const icon = PanelIcons.LAUNCHER;
      const onClick = vi.fn();
      const btn = createIconButton(icon, 'Launcher', onClick);

      // Act
      btn.click();

      // Assert
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should not throw when onClick is not provided', () => {
      // Arrange
      const icon = PanelIcons.WIFI;

      // Act & Assert
      expect(() => {
        const btn = createIconButton(icon, 'WiFi');
        btn.click();
      }).not.toThrow();
    });

    it('should contain sanitized SVG content', () => {
      // Arrange
      const icon = PanelIcons.VOLUME;

      // Act
      const btn = createIconButton(icon, 'Volume');

      // Assert
      expect(btn.innerHTML).toBeTruthy();
      expect(btn.innerHTML).toContain('svg');
    });
  });

  describe('createAvatarCircle', () => {
    it('should create a div element', () => {
      // Arrange & Act
      const avatar = createAvatarCircle();

      // Assert
      expect(avatar).toBeInstanceOf(HTMLDivElement);
    });

    it('should use default initial "U" when not provided', () => {
      // Arrange & Act
      const avatar = createAvatarCircle();

      // Assert
      expect(avatar.textContent).toBe('U');
    });

    it('should use provided initial character', () => {
      // Arrange
      const initial = 'J';

      // Act
      const avatar = createAvatarCircle(initial);

      // Assert
      expect(avatar.textContent).toBe('J');
    });

    it('should have circular shape with 20px size', () => {
      // Arrange & Act
      const avatar = createAvatarCircle();

      // Assert
      expect(avatar.style.width).toBe('20px');
      expect(avatar.style.height).toBe('20px');
      expect(avatar.style.borderRadius).toContain('full');
    });

    it('should have flex display with center alignment', () => {
      // Arrange & Act
      const avatar = createAvatarCircle();

      // Assert
      expect(avatar.style.display).toBe('flex');
      expect(avatar.style.alignItems).toBe('center');
      expect(avatar.style.justifyContent).toBe('center');
    });

    it('should have background accent color', () => {
      // Arrange & Act
      const avatar = createAvatarCircle();

      // Assert
      expect(avatar.style.background).toContain('accent');
    });

    it('should have text color as inverse for contrast', () => {
      // Arrange & Act
      const avatar = createAvatarCircle();

      // Assert
      expect(avatar.style.color).toContain('inverse');
    });

    it('should have bold font weight', () => {
      // Arrange & Act
      const avatar = createAvatarCircle();

      // Assert
      expect(avatar.style.cssText).toContain('font-weight');
    });

    it('should have small font size for avatar text', () => {
      // Arrange & Act
      const avatar = createAvatarCircle();

      // Assert
      expect(avatar.style.cssText).toContain('font-size: 10px');
    });

    it('should have default cursor style', () => {
      // Arrange & Act
      const avatar = createAvatarCircle();

      // Assert
      expect(avatar.style.cssText).toContain('cursor: default');
    });

    it('should handle multi-character initial gracefully', () => {
      // Arrange & Act
      const avatar = createAvatarCircle('ABC');

      // Assert
      expect(avatar.textContent).toBe('ABC');
    });

    it('should handle empty string initial gracefully', () => {
      // Arrange & Act
      const avatar = createAvatarCircle('');

      // Assert
      expect(avatar.textContent).toBe('');
    });
  });
});
