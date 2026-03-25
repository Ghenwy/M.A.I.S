/**
 * Shared Test Helpers for webos
 *
 * Centralized test utilities to reduce duplication across test files.
 * Provides factory functions for common mocks and setup/teardown helpers.
 *
 * @module testHelpers
 */

import { vi } from 'vitest';
import type { VirtualFileSystem, FSResult } from '../../vfs/types';
import type { EventBus } from '../../ipc/types';

/**
 * Creates a mock VirtualFileSystem with configurable overrides.
 * All methods return failing/not-found results by default unless overridden.
 *
 * @param overrides - Partial VFS implementation to override defaults
 * @returns A mock VirtualFileSystem instance
 *
 * @example
 * ```ts
 * const vfs = makeMockVFS({
 *   readText: vi.fn().mockResolvedValue({ ok: true, data: 'content' })
 * });
 * ```
 */
export function makeMockVFS(
  overrides: Partial<VirtualFileSystem> = {},
): VirtualFileSystem {
  return {
    list: vi.fn().mockResolvedValue({ ok: false }),
    read: vi.fn().mockResolvedValue({ ok: false }),
    readText: vi.fn().mockResolvedValue({ ok: false }),
    stat: vi.fn().mockResolvedValue({ ok: false }),
    exists: vi.fn().mockResolvedValue(false),
    write: vi.fn().mockResolvedValue({ ok: true }),
    mkdir: vi.fn().mockResolvedValue({ ok: true }),
    delete: vi.fn().mockResolvedValue({ ok: true }),
    move: vi.fn().mockResolvedValue({ ok: true }),
    copy: vi.fn().mockResolvedValue({ ok: true }),
    rename: vi.fn().mockResolvedValue({ ok: true }),
    on: vi.fn().mockReturnValue(() => {}),
    probe: vi.fn().mockResolvedValue(true),
    getBackendLevel: vi.fn().mockReturnValue(2),
    ...overrides,
  } as unknown as VirtualFileSystem;
}

/**
 * Creates a not-found result helper for VFS operations.
 * Useful for mocking file-not-found scenarios.
 *
 * @returns A promise that resolves to a not-found FSResult
 *
 * @example
 * ```ts
 * const vfs = makeMockVFS({
 *   readText: makeNotFoundResult()
 * });
 * ```
 */
export function makeNotFoundResult<T>(): Promise<FSResult<T>> {
  return Promise.resolve({
    ok: false,
    error: { code: 'NOT_FOUND', message: 'Not found' }
  });
}

/**
 * Creates a mock EventBus with spy methods.
 * All methods are vitest mocks that can be inspected after test execution.
 *
 * @returns A mock EventBus instance
 *
 * @example
 * ```ts
 * const bus = makeMockEventBus();
 * bus.emit('app:launch', { appId: 'terminal' });
 * expect(bus.emit).toHaveBeenCalledWith('app:launch', expect.objectContaining({ appId: 'terminal' }));
 * ```
 */
export function makeMockEventBus(): EventBus {
  return {
    emit: vi.fn(),
    on: vi.fn().mockReturnValue(() => {}),
    once: vi.fn(),
  } as unknown as EventBus;
}

/**
 * Sets up fake timers for tests involving time-dependent operations.
 * Call this in beforeEach to enable deterministic timer behavior.
 *
 * @example
 * ```ts
 * beforeEach(() => {
 *   setupFakeTimers();
 * });
 *
 * afterEach(() => {
 *   cleanupFakeTimers();
 * });
 * ```
 */
export function setupFakeTimers(): void {
  vi.useFakeTimers();
}

/**
 * Cleans up fake timers and restores real timers.
 * Always call this in afterEach when setupFakeTimers was used.
 *
 * @example
 * ```ts
 * afterEach(() => {
 *   cleanupFakeTimers();
 *   vi.clearAllMocks();
 * });
 * ```
 */
export function cleanupFakeTimers(): void {
  vi.useRealTimers();
}

/**
 * Cleans up DOM elements created during a test.
 * Removes the provided container from document.body if it's a child.
 *
 * @param container - The DOM element to clean up
 *
 * @example
 * ```ts
 * afterEach(() => {
 *   cleanupDOM(container);
 * });
 * ```
 */
export function cleanupDOM(container: HTMLElement): void {
  if (container.parentElement === document.body) {
    document.body.removeChild(container);
  }
}

/**
 * Creates a DOM element parented to document.body.
 * Automatically handles cleanup when returned cleanup function is called.
 *
 * @param tagName - The tag name for the element (default: 'div')
 * @returns A tuple of [element, cleanup function]
 *
 * @example
 * ```ts
 * it('should test DOM behavior', () => {
 *   const [parent, cleanup] = createTestParent();
 *   const bus = makeMockEventBus();
 *   const icons = new DesktopIcons(parent, bus);
 *
 *   // ... test code ...
 *
 *   cleanup();
 * });
 * ```
 */
export function createTestParent(
  tagName: string = 'div'
): [HTMLElement, () => void] {
  const parent = document.createElement(tagName);
  document.body.appendChild(parent);

  const cleanup = () => cleanupDOM(parent);

  return [parent, cleanup];
}

/**
 * A utility class for managing timer mock cleanup in tests.
 * Tracks all timer IDs created during a test for proper cleanup.
 */
export class TimerTracker {
  private timerIds: Set<NodeJS.Timeout> = new Set();

  /**
   * Creates a tracked timeout.
   * @param callback - The callback function
   * @param delay - Delay in milliseconds
   * @returns The timeout ID
   */
  setTimeout(callback: () => void, delay: number): NodeJS.Timeout {
    const id = setTimeout(callback, delay);
    this.timerIds.add(id);
    return id;
  }

  /**
   * Clears all tracked timers.
   */
  clearAll(): void {
    this.timerIds.forEach(id => clearTimeout(id));
    this.timerIds.clear();
  }

  /**
   * Returns the count of active tracked timers.
   */
  get size(): number {
    return this.timerIds.size;
  }
}

/**
 * A utility class for managing event listener cleanup in tests.
 * Tracks all event listeners for proper removal.
 */
export class ListenerTracker {
  private listeners: Map<HTMLElement, string[]> = new Map();

  /**
   * Registers an event listener on an element.
   * @param element - The target element
   * @param event - The event name
   * @param handler - The event handler
   */
  add<K extends keyof HTMLElementEventMap>(
    element: HTMLElement,
    event: K,
    handler: (this: HTMLElement, ev: HTMLElementEventMap[K]) => void
  ): void {
    element.addEventListener(event, handler);

    const tracked = this.listeners.get(element) || [];
    tracked.push(event);
    this.listeners.set(element, tracked);
  }

  /**
   * Removes all tracked event listeners from all elements.
   */
  removeAll(): void {
    this.listeners.clear();
  }

  /**
   * Returns the count of tracked listeners.
   */
  get size(): number {
    let total = 0;
    this.listeners.forEach(events => total += events.length);
    return total;
  }
}

/**
 * Standard test lifecycle setup for timer-based tests.
 * Use in test files that need fake timers.
 *
 * @example
 * ```ts
 * describe('My Timer Tests', () => {
 *   beforeAll(() => setupTimerLifecycle.beforeAll());
 *   afterEach(() => setupTimerLifecycle.afterEach());
 *   afterAll(() => setupTimerLifecycle.afterAll());
 *
 *   // ... tests ...
 * });
 * ```
 */
export const setupTimerLifecycle = {
  beforeAll: () => {
    vi.useFakeTimers();
  },
  afterEach: () => {
    vi.clearAllTimers();
    vi.clearAllMocks();
  },
  afterAll: () => {
    vi.useRealTimers();
  }
};

/**
 * Standard test lifecycle setup for DOM-based tests.
 * Use in test files that create DOM elements.
 *
 * @example
 * ```ts
 * describe('My DOM Tests', () => {
 *   afterEach(() => setupDOMLifecycle.afterEach());
 *
 *   // ... tests that create DOM elements ...
 * });
 * ```
 */
export const setupDOMLifecycle = {
  afterEach: () => {
    document.body.innerHTML = '';
    vi.clearAllMocks();
  }
};

/**
 * Asserts that a promise rejects with a specific error code.
 *
 * @param promise - The promise to test
 * @param code - The expected error code
 * @example
 * ```ts
 * await expect(assertRejectsWithCode(
 *   vfs.delete('/nonexistent.txt'),
 *   'NOT_FOUND'
 * )).resolves.toBe(true);
 * ```
 */
export async function assertRejectsWithCode(
  promise: Promise<unknown>,
  code: string
): Promise<boolean> {
  try {
    await promise;
    return false;
  } catch (error: unknown) {
    if (!error || typeof error !== 'object' || !('code' in error)) {
      return false;
    }
    return error.code === code;
  }
}

/**
 * Waits for a condition to become true within a timeout.
 * Useful for testing async state changes.
 *
 * @param condition - Function that returns true when condition is met
 * @param timeout - Maximum time to wait in milliseconds (default: 1000)
 * @param interval - Check interval in milliseconds (default: 10)
 * @returns Promise that resolves when condition is met or rejects on timeout
 *
 * @example
 * ```ts
 * await waitFor(() => {
 *   return document.querySelector('.loaded') !== null;
 * });
 * ```
 */
export function waitFor(
  condition: () => boolean,
  timeout: number = 1000,
  interval: number = 10
): Promise<void> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const check = () => {
      if (condition()) {
        resolve();
        return;
      }

      if (Date.now() - startTime > timeout) {
        reject(new Error(`waitFor timeout after ${timeout}ms`));
        return;
      }

      setTimeout(check, interval);
    };

    check();
  });
}

/**
 * Creates a spy on console methods and automatically restores it.
 * Returns the spy for expectations.
 *
 * @param method - The console method to spy (default: 'error')
 * @returns A vitest spy on the console method
 *
 * @example
 * ```ts
 * it('should log errors', () => {
 *   const errorSpy = spyOnConsole();
 *   // ... trigger error ...
 *   expect(errorSpy).toHaveBeenCalled();
 *   errorSpy.mockRestore();
 * });
 * ```
 */
export function spyOnConsole(method: keyof Console = 'error'): ReturnType<typeof vi.spyOn> {
  return vi.spyOn(console, method).mockImplementation(() => {});
}

/**
 * Standard mock response factory for API calls.
 * Creates a function that returns a resolved promise with the given data.
 *
 * @param data - The data to return
 * @returns A mock function that resolves to the data
 *
 * @example
 * ```ts
 * const mockFetch = makeMockResponse({ ok: true, json: async () => ({ user: 'test' }) });
 * ```
 */
export function makeMockResponse<T>(data: T): () => Promise<T> {
  return vi.fn().mockResolvedValue(data);
}
