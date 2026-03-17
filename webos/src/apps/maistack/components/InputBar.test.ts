// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import InputBar from './InputBar.svelte';

describe('InputBar', () => {
  let target: HTMLDivElement;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
    fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.includes('skills.json')) {
        return {
          ok: true,
          json: async () => ({
            ok: true,
            data: JSON.stringify({
              skills: [
                {
                  name: 'mais-critical-memory',
                  description: 'Critical memory operations for MAIS.',
                  invocation: { cli: '/mais-critical-memory' },
                },
              ],
            }),
          }),
        };
      }

      if (url.includes('context_tree.json')) {
        return {
          ok: true,
          json: async () => ({
            ok: true,
            data: JSON.stringify({
              commands: [
                { name: 'mais_executor', path: '.claude/commands/mais_executor.md' },
              ],
            }),
          }),
        };
      }

      return {
        ok: false,
        json: async () => ({ ok: false }),
      };
    });

    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  async function settleAutocomplete() {
    await Promise.resolve();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
    flushSync();
  }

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

  it('shows slash autocomplete and inserts a selected skill', async () => {
    const app = mount(InputBar, {
      target,
      props: {
        onSend: vi.fn(),
        onStop: vi.fn(),
        disabled: false,
        streaming: false,
      },
    });
    flushSync();

    const textarea = target.querySelector('.input-bar-textarea') as HTMLTextAreaElement;
    textarea.focus();
    textarea.value = '/crit';
    textarea.setSelectionRange(5, 5);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();

    await settleAutocomplete();

    const option = document.querySelector('.autocomplete-item') as HTMLButtonElement;
    expect(option?.textContent).toContain('/mais-critical-memory');

    option.click();
    flushSync();

    expect(textarea.value).toBe('/mais-critical-memory ');
    expect(document.querySelector('.autocomplete-dropdown')).toBeNull();

    unmount(app);
  });

  it('shows commands from context_tree when typing slash', async () => {
    const app = mount(InputBar, {
      target,
      props: {
        onSend: vi.fn(),
        onStop: vi.fn(),
        disabled: false,
        streaming: false,
      },
    });
    flushSync();

    const textarea = target.querySelector('.input-bar-textarea') as HTMLTextAreaElement;
    textarea.focus();
    textarea.value = '/exec';
    textarea.setSelectionRange(5, 5);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();

    await settleAutocomplete();

    expect(document.querySelector('.autocomplete-item')?.textContent).toContain('/mais_executor');

    unmount(app);
  });
});
