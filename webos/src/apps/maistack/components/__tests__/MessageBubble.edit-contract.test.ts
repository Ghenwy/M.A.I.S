// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushSync } from 'svelte';
import MessageBubble from '../MessageBubble.svelte';
import type { Message } from '../../domain/chat/Message';

describe('MessageBubble Edit Button Contract', () => {
  let container: HTMLDivElement;

  function expectPresent<T>(value: T | null | undefined, label: string): T {
    expect(value, label).not.toBeNull();
    expect(value, label).not.toBeUndefined();
    return value as T;
  }

  function createMessage(
    role: 'user' | 'assistant',
    content: string,
  ): Message {
    return {
      id: 'msg-' + Math.random().toString(36).slice(2, 8),
      role,
      content,
      timestamp: Date.now(),
      conversationId: 'conv-contract-1',
    };
  }

  function queryEditButton(): HTMLButtonElement | null {
    return container.querySelector('[aria-label="Edit message"]');
  }

  function querySaveButton(): HTMLButtonElement | null {
    return container.querySelector('[aria-label="Save edited message"]');
  }

  function queryCancelButton(): HTMLButtonElement | null {
    return container.querySelector('[aria-label="Cancel editing"]');
  }

  function queryTextarea(): HTMLTextAreaElement | null {
    return container.querySelector('[aria-label="Edit message content"]');
  }

  function enterEditMode(): void {
    const editBtn = expectPresent(queryEditButton(), 'Expected edit button');
    editBtn.click();
    flushSync();
  }

  function setTextareaValue(value: string): void {
    const textarea = expectPresent(queryTextarea(), 'Expected textarea');
    textarea.value = value;
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
  }

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
    vi.clearAllMocks();
  });

  describe('Conditional rendering: (role x streaming) matrix', () => {
    it('should show edit button when role=user and streaming=false', () => {
      const message = createMessage('user', 'Hello');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false },
      });
      const editBtn = queryEditButton();
      expect(editBtn).not.toBeNull();
      const requiredEditButton = expectPresent(editBtn, 'Expected edit button');
      expect(requiredEditButton.getAttribute('aria-label')).toBe('Edit message');
    });

    it('should hide edit button when role=user and streaming=true', () => {
      const message = createMessage('user', 'Hello');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: true },
      });
      expect(queryEditButton()).toBeNull();
    });

    it('should hide edit button when role=assistant and streaming=false', () => {
      const message = createMessage('assistant', 'Response');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false },
      });
      expect(queryEditButton()).toBeNull();
    });

    it('should hide edit button when role=assistant and streaming=true', () => {
      const message = createMessage('assistant', 'Response');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: true },
      });
      expect(queryEditButton()).toBeNull();
    });

    it('should hide edit button when in edit mode (user, not streaming)', () => {
      const message = createMessage('user', 'Hello');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false },
      });
      enterEditMode();
      expect(queryEditButton()).toBeNull();
      expect(queryTextarea()).not.toBeNull();
    });
  });

  describe('Callback contract: onEditMessage(messageIndex, newContent)', () => {
    it('should call onEditMessage with correct (number, string) arguments on save', () => {
      const onEditMessage = vi.fn();
      const message = createMessage('user', 'Original content');
      const messageIndex = 3;
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false, onEditMessage, messageIndex },
      });
      enterEditMode();
      setTextareaValue('Updated content');
      expectPresent(querySaveButton(), 'Expected save button').click();
      flushSync();
      expect(onEditMessage).toHaveBeenCalledTimes(1);
      const callArgs = onEditMessage.mock.calls[0];
      expect(callArgs).toHaveLength(2);
      expect(typeof callArgs[0]).toBe('number');
      expect(callArgs[0]).toBe(3);
      expect(typeof callArgs[1]).toBe('string');
      expect(callArgs[1]).toBe('Updated content');
    });

    it('should pass the original content when saved without modification', () => {
      const onEditMessage = vi.fn();
      const message = createMessage('user', 'Unchanged text');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false, onEditMessage, messageIndex: 0 },
      });
      enterEditMode();
      expectPresent(querySaveButton(), 'Expected save button').click();
      flushSync();
      expect(onEditMessage).toHaveBeenCalledWith(0, 'Unchanged text');
    });
  });

  describe('Props default contract: undefined onEditMessage', () => {
    it('should not throw when save is clicked and onEditMessage is undefined', () => {
      const message = createMessage('user', 'Click save safely');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false },
      });
      enterEditMode();
      setTextareaValue('Changed text');
      const saveBtn = querySaveButton();
      expect(saveBtn).not.toBeNull();
      expect(() => {
        expectPresent(saveBtn, 'Expected save button').click();
        flushSync();
      }).not.toThrow();
    });

    it('should exit edit mode after save even when onEditMessage is undefined', () => {
      const message = createMessage('user', 'Test exit');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false },
      });
      enterEditMode();
      expectPresent(querySaveButton(), 'Expected save button').click();
      flushSync();
      expect(queryTextarea()).toBeNull();
      expect(queryEditButton()).not.toBeNull();
    });
  });

  describe('Edit mode lifecycle', () => {
    it('should populate textarea with message.content on entering edit mode', () => {
      const message = createMessage('user', 'Pre-filled content');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false },
      });
      enterEditMode();
      const textarea = queryTextarea();
      expect(textarea).not.toBeNull();
      const requiredTextarea = expectPresent(textarea, 'Expected textarea');
      expect(requiredTextarea.value).toBe('Pre-filled content');
    });

    it('should show save and cancel buttons in edit mode', () => {
      const message = createMessage('user', 'Content');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false },
      });
      enterEditMode();
      expect(querySaveButton()).not.toBeNull();
      expect(queryCancelButton()).not.toBeNull();
      expect(expectPresent(querySaveButton(), 'Expected save button').textContent).toContain('Save');
      expect(expectPresent(queryCancelButton(), 'Expected cancel button').textContent).toContain('Cancel');
    });

    it('should exit edit mode and restore edit button after save', () => {
      const onEditMessage = vi.fn();
      const message = createMessage('user', 'Original');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false, onEditMessage, messageIndex: 0 },
      });
      enterEditMode();
      setTextareaValue('Modified');
      expectPresent(querySaveButton(), 'Expected save button').click();
      flushSync();
      expect(queryTextarea()).toBeNull();
      expect(querySaveButton()).toBeNull();
      expect(queryCancelButton()).toBeNull();
      expect(queryEditButton()).not.toBeNull();
    });
  });

  describe('Cancel button contract', () => {
    it('should exit edit mode when cancel button is clicked', () => {
      const message = createMessage('user', 'Original text');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false },
      });
      enterEditMode();
      setTextareaValue('This change should be discarded');
      expectPresent(queryCancelButton(), 'Expected cancel button').click();
      flushSync();
      expect(queryTextarea()).toBeNull();
      expect(queryEditButton()).not.toBeNull();
    });

    it('should not call onEditMessage when cancel button is clicked', () => {
      const onEditMessage = vi.fn();
      const message = createMessage('user', 'Original text');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false, onEditMessage, messageIndex: 0 },
      });
      enterEditMode();
      setTextareaValue('Modified but cancelled');
      expectPresent(queryCancelButton(), 'Expected cancel button').click();
      flushSync();
      expect(onEditMessage).not.toHaveBeenCalled();
    });

    it('should preserve original content display after cancel', () => {
      const message = createMessage('user', 'Must survive cancel');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false },
      });
      enterEditMode();
      setTextareaValue('Temporary garbage');
      expectPresent(queryCancelButton(), 'Expected cancel button').click();
      flushSync();
      expect(container.textContent || '').toContain('Must survive cancel');
    });
  });

  describe('Keyboard shortcut contract', () => {
    it('should commit edit on Ctrl+Enter', () => {
      const onEditMessage = vi.fn();
      const message = createMessage('user', 'Original');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false, onEditMessage, messageIndex: 2 },
      });
      enterEditMode();
      setTextareaValue('Ctrl+Enter save');
      const textarea = expectPresent(queryTextarea(), 'Expected textarea');
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          ctrlKey: true,
          bubbles: true,
        }),
      );
      flushSync();
      expect(onEditMessage).toHaveBeenCalledWith(2, 'Ctrl+Enter save');
      expect(queryTextarea()).toBeNull();
    });

    it('should commit edit on Cmd+Enter (metaKey)', () => {
      const onEditMessage = vi.fn();
      const message = createMessage('user', 'Original');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false, onEditMessage, messageIndex: 5 },
      });
      enterEditMode();
      setTextareaValue('Cmd+Enter save');
      const textarea = expectPresent(queryTextarea(), 'Expected textarea');
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          metaKey: true,
          bubbles: true,
        }),
      );
      flushSync();
      expect(onEditMessage).toHaveBeenCalledWith(5, 'Cmd+Enter save');
      expect(queryTextarea()).toBeNull();
    });

    it('should cancel edit and clear editText on Escape', () => {
      const onEditMessage = vi.fn();
      const message = createMessage('user', 'Original');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false, onEditMessage, messageIndex: 0 },
      });
      enterEditMode();
      setTextareaValue('Will be discarded');
      const textarea = expectPresent(queryTextarea(), 'Expected textarea');
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      );
      flushSync();
      expect(queryTextarea()).toBeNull();
      expect(onEditMessage).not.toHaveBeenCalled();
      expect(queryEditButton()).not.toBeNull();
    });

    it('should not commit on Enter without Ctrl or Meta modifier', () => {
      const onEditMessage = vi.fn();
      const message = createMessage('user', 'Original');
      mount(MessageBubble, {
        target: container,
        props: { message, streaming: false, onEditMessage, messageIndex: 0 },
      });
      enterEditMode();
      setTextareaValue('Newline, not submit');
      const textarea = expectPresent(queryTextarea(), 'Expected textarea');
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          ctrlKey: false,
          metaKey: false,
          bubbles: true,
        }),
      );
      flushSync();
      expect(queryTextarea()).not.toBeNull();
      expect(onEditMessage).not.toHaveBeenCalled();
    });
  });
});
