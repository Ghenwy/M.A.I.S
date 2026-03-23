// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import MarkdownBody from '../MarkdownBody.svelte';

describe('MarkdownBody copy button injection', () => {
  let container: HTMLDivElement;
  let component: ReturnType<typeof mount> | null = null;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);

    // Mock navigator.clipboard
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  afterEach(() => {
    if (component) {
      unmount(component);
      component = null;
    }
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
    vi.restoreAllMocks();
  });

  it('should inject copy buttons on pre elements via $effect', () => {
    const markdown = '```js\nconst x = 1;\n```';

    component = mount(MarkdownBody, {
      target: container,
      props: {
        content: markdown,
      },
    });

    flushSync();

    const preElements = container.querySelectorAll('pre');
    expect(preElements.length).toBe(1);

    const copyButton = preElements[0].querySelector('.md-copy-btn') as HTMLButtonElement | null;
    expect(copyButton).toBeTruthy();
    expect(copyButton?.textContent).toBe('Copy');
    expect(copyButton?.getAttribute('aria-label')).toBe('Copy code');
  });

  it('should call navigator.clipboard.writeText with pre textContent on button click', async () => {
    const markdown = '```js\nconst x = 1;\n```';

    component = mount(MarkdownBody, {
      target: container,
      props: {
        content: markdown,
      },
    });

    flushSync();

    const preElements = container.querySelectorAll('pre');
    const copyButton = preElements[0].querySelector('.md-copy-btn') as HTMLButtonElement;

    copyButton.click();

    await vi.waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalled();
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('const x = 1')
    );
  });

  it('should show "Copied!" text for 2s then revert to "Copy"', async () => {
    const markdown = '```js\nconst x = 1;\n```';

    component = mount(MarkdownBody, {
      target: container,
      props: {
        content: markdown,
      },
    });

    flushSync();

    const preElements = container.querySelectorAll('pre');
    const copyButton = preElements[0].querySelector('.md-copy-btn') as HTMLButtonElement;

    copyButton.click();
    flushSync();

    // Wait for the "Copied!" state change
    await vi.waitFor(() => {
      expect(copyButton.textContent).toBe('Copied!');
    });

    // Wait for the automatic revert after 2 seconds
    await vi.waitFor(() => {
      expect(copyButton.textContent).toBe('Copy');
    }, { timeout: 3000 });
  });

  it('should not inject copy buttons on inline code elements', () => {
    const markdown = 'This is inline `code` within a paragraph.';

    component = mount(MarkdownBody, {
      target: container,
      props: {
        content: markdown,
      },
    });

    flushSync();

    const codeElements = container.querySelectorAll('code');
    expect(codeElements.length).toBeGreaterThan(0);

    codeElements.forEach(code => {
      const copyButton = code.querySelector('.md-copy-btn');
      expect(copyButton).toBeNull();
    });
  });

  it('should not create duplicate buttons on re-render', () => {
    let markdown = '```js\nconst x = 1;\n```';

    component = mount(MarkdownBody, {
      target: container,
      props: {
        content: markdown,
      },
    });

    flushSync();

    let preElements = container.querySelectorAll('pre');
    const buttonsBefore = preElements[0].querySelectorAll('.md-copy-btn').length;
    expect(buttonsBefore).toBe(1);

    // Unmount and remount with the same content to simulate re-render
    unmount(component);
    flushSync();

    component = mount(MarkdownBody, {
      target: container,
      props: {
        content: markdown,
      },
    });

    flushSync();

    preElements = container.querySelectorAll('pre');
    const buttonsAfter = preElements[0].querySelectorAll('.md-copy-btn').length;
    expect(buttonsAfter).toBe(1); // Should still be 1, not 2
  });

  it('should handle multiple pre blocks independently', async () => {
    const markdown = '```js\nblock1\n```\n\n```ts\nblock2\n```';

    component = mount(MarkdownBody, {
      target: container,
      props: {
        content: markdown,
      },
    });

    flushSync();

    const preElements = container.querySelectorAll('pre');
    expect(preElements.length).toBe(2);

    const button1 = preElements[0].querySelector('.md-copy-btn') as HTMLButtonElement;
    const button2 = preElements[1].querySelector('.md-copy-btn') as HTMLButtonElement;

    expect(button1).toBeTruthy();
    expect(button2).toBeTruthy();

    button1.click();

    await vi.waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining('block1')
      );
    });

    vi.mocked(navigator.clipboard.writeText).mockClear();

    button2.click();

    await vi.waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining('block2')
      );
    });
  });
});
