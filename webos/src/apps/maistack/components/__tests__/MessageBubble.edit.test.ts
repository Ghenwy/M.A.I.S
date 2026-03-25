// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushSync } from 'svelte';
import MessageBubble from '../MessageBubble.svelte';
import type { Message } from '../../domain/chat/Message';

function expectElement<T>(value: T | null): T {
  expect(value).toBeTruthy();
  if (value === null) {
    throw new Error('Expected element to exist');
  }
  return value;
}

describe('MessageBubble - Edit functionality', () => {
  let container: HTMLDivElement;

  const createMessage = (
    id: string,
    role: 'user' | 'assistant',
    content: string,
  ): Message => ({
    id,
    role,
    content,
    timestamp: Date.now(),
    conversationId: 'conv-1',
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    if (container) {
      container.remove();
    }
    vi.clearAllMocks();
  });

  it('should display edit button only on user messages', () => {
    const userMsg = createMessage('msg-1', 'user', 'User message');
    mount(MessageBubble, {
      target: container,
      props: { message: userMsg, streaming: false },
    });

    const editBtn = container.querySelector('[aria-label="Edit message"]');
    expect(editBtn).toBeTruthy();
  });

  it('should NOT display edit button on assistant messages', () => {
    const assistantMsg = createMessage('msg-1', 'assistant', 'Assistant message');
    mount(MessageBubble, {
      target: container,
      props: { message: assistantMsg, streaming: false },
    });

    const editBtn = container.querySelector('[aria-label="Edit message"]');
    expect(editBtn).toBeFalsy();
  });

  it('should hide edit button during streaming', () => {
    const userMsg = createMessage('msg-1', 'user', 'User message');
    mount(MessageBubble, {
      target: container,
      props: { message: userMsg, streaming: true },
    });

    const editBtn = container.querySelector('[aria-label="Edit message"]');
    expect(editBtn).toBeFalsy();
  });

  it('should enter edit mode when edit button is clicked', () => {
    const userMsg = createMessage('msg-1', 'user', 'Original text');
    mount(MessageBubble, {
      target: container,
      props: { message: userMsg, streaming: false },
    });

    const editBtn = container.querySelector('[aria-label="Edit message"]') as HTMLButtonElement;
    expect(editBtn).toBeTruthy();

    editBtn.click();
    flushSync();

    const textarea = container.querySelector('textarea');
    expect(textarea).toBeTruthy();
    expect((textarea as HTMLTextAreaElement).value).toBe('Original text');
  });

  it('should emit onEditMessage when save button is clicked', () => {
    const onEditMessage = vi.fn();
    const userMsg = createMessage('msg-1', 'user', 'Original text');

    mount(MessageBubble, {
      target: container,
      props: {
        message: userMsg,
        streaming: false,
        onEditMessage,
        messageIndex: 0,
      },
    });

    const editBtn = container.querySelector('[aria-label="Edit message"]') as HTMLButtonElement;
    editBtn.click();
    flushSync();

    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    // Update textarea value and trigger input event for binding
    textarea.value = 'New text';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();

    const saveBtn = container.querySelector('[aria-label="Save edited message"]') as HTMLButtonElement;
    expect(saveBtn).toBeTruthy();
    saveBtn.click();
    flushSync();

    expect(onEditMessage).toHaveBeenCalledWith(0, 'New text');
  });

  it('should cancel edit when Escape is pressed', () => {
    const userMsg = createMessage('msg-1', 'user', 'Original text');
    mount(MessageBubble, {
      target: container,
      props: { message: userMsg, streaming: false },
    });

    const editBtn = container.querySelector('[aria-label="Edit message"]') as HTMLButtonElement;
    expect(editBtn).toBeTruthy();
    editBtn.click();
    flushSync();

    // Verify we're in edit mode
    let textarea = container.querySelector('textarea');
    expect(textarea).toBeTruthy();

    // Press Escape
    expectElement(textarea).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    flushSync();

    // Textarea should be hidden now (edit mode closed)
    textarea = container.querySelector('textarea');
    expect(textarea).toBeFalsy();

    // Edit button should be visible again
    const editBtnAfter = container.querySelector('[aria-label="Edit message"]');
    expect(editBtnAfter).toBeTruthy();
  });
});
