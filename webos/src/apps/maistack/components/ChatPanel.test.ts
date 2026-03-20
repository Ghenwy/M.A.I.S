// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import ChatPanel from './ChatPanel.svelte';
import type { Message } from '../domain/chat/Message';

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];

  constructor(private callback: IntersectionObserverCallback) {
    MockIntersectionObserver.instances.push(this);
  }

  private elements = new Set<Element>();

  observe(element: Element): void {
    this.elements.add(element);
  }

  unobserve(element: Element): void {
    this.elements.delete(element);
  }

  disconnect(): void {
    this.elements.clear();
  }

  emit(isIntersecting: boolean): void {
    const entries = [...this.elements].map((element) => ({
      isIntersecting,
      target: element,
    })) as IntersectionObserverEntry[];
    this.callback(entries, this as unknown as IntersectionObserver);
  }
}

class MockResizeObserver {
  static instances: MockResizeObserver[] = [];

  constructor(private callback: ResizeObserverCallback) {
    MockResizeObserver.instances.push(this);
  }

  private elements = new Set<Element>();

  observe(element: Element): void {
    this.elements.add(element);
  }

  unobserve(element: Element): void {
    this.elements.delete(element);
  }

  disconnect(): void {
    this.elements.clear();
  }

  emit(): void {
    const entries = [...this.elements].map((element) => ({
      target: element,
      contentRect: {
        width: 640,
        height: 480,
        top: 0,
        left: 0,
        right: 640,
        bottom: 480,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      },
    })) as ResizeObserverEntry[];
    this.callback(entries, this as unknown as ResizeObserver);
  }
}

describe('ChatPanel', () => {
  let target: HTMLDivElement;
  let scrollToMock: ReturnType<typeof vi.fn>;

  const messages: Message[] = [
    {
      id: 'assistant-1',
      role: 'assistant',
      content: 'Hola',
      timestamp: Date.now(),
      conversationId: 'conv-1',
    },
  ];

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
    MockIntersectionObserver.instances = [];
    MockResizeObserver.instances = [];
    scrollToMock = vi.fn();
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver as unknown as typeof IntersectionObserver);
    vi.stubGlobal('ResizeObserver', MockResizeObserver as unknown as typeof ResizeObserver);
    for (const proto of [Element.prototype, HTMLElement.prototype, HTMLDivElement.prototype]) {
      Object.defineProperty(proto, 'scrollTo', {
        configurable: true,
        value: scrollToMock,
      });
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('does not show Latest on the first prompt without manual scroll', async () => {
    const app = mount(ChatPanel, {
      target,
      props: {
        messages,
        streamingMessageId: null,
        error: null,
      },
    });

    await Promise.resolve();
    flushSync();
    MockIntersectionObserver.instances[0]?.emit(false);
    await Promise.resolve();
    flushSync();

    expect(target.querySelector('.chat-panel-scroll-btn')).toBeNull();

    unmount(app);
  });

  it('shows Latest only after a real manual scroll away from the bottom', async () => {
    const app = mount(ChatPanel, {
      target,
      props: {
        messages,
        streamingMessageId: 'assistant-1',
        error: null,
      },
    });

    await Promise.resolve();
    flushSync();
    await new Promise((resolve) => setTimeout(resolve, 150));

    const panel = target.querySelector('.chat-panel') as HTMLDivElement;
    Object.defineProperty(panel, 'scrollHeight', { configurable: true, value: 900 });
    Object.defineProperty(panel, 'clientHeight', { configurable: true, value: 300 });
    Object.defineProperty(panel, 'scrollTop', { configurable: true, value: 120, writable: true });

    panel.dispatchEvent(new Event('scroll'));
    await Promise.resolve();
    flushSync();
    await Promise.resolve();
    flushSync();

    expect(target.querySelector('.chat-panel-scroll-btn')).not.toBeNull();

    unmount(app);
  });
});
