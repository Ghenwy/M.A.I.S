// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import InputBar from './InputBar.svelte';

describe('InputBar', () => {
  let target: HTMLDivElement;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('submits a typed message through the send action', () => {
    const onSend = vi.fn();
    const onStop = vi.fn();

    const app = mount(InputBar, {
      target,
      props: {
        onSend,
        onStop,
        disabled: false,
        streaming: false,
      },
    });
    flushSync();

    const textarea = target.querySelector('.input-bar-textarea') as HTMLTextAreaElement;
    const sendButton = target.querySelector('.input-bar-action--send') as HTMLButtonElement;

    textarea.value = 'Audit the repo';
    textarea.dispatchEvent(new Event('input'));
    flushSync();

    expect(sendButton.disabled).toBe(false);

    sendButton.click();
    flushSync();

    expect(onSend).toHaveBeenCalledWith('Audit the repo');
    expect(textarea.value).toBe('');

    unmount(app);
  });

  it('shows the integrated stop state while streaming', () => {
    const onSend = vi.fn();
    const onStop = vi.fn();

    const app = mount(InputBar, {
      target,
      props: {
        onSend,
        onStop,
        disabled: false,
        streaming: true,
      },
    });
    flushSync();

    expect(target.querySelector('.input-bar-card--streaming')).not.toBeNull();
    expect(target.querySelector('.input-bar-action--stop')?.textContent).toContain('Stop');
    expect(target.textContent).toContain('Streaming response');

    unmount(app);
  });
});
