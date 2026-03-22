// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Sidebar from './Sidebar.svelte';
import type { SessionMeta } from '../domain/sessions/SessionManager';

describe('Sidebar', () => {
  let target: HTMLDivElement;

  const sessions: SessionMeta[] = [
    {
      id: 'session-1',
      providerId: 'claude-cli',
      title: 'Active session',
      createdAt: Date.now() - 1_000,
      updatedAt: Date.now(),
      messageCount: 3,
      favorite: true,
    },
    {
      id: 'session-2',
      providerId: 'claude-cli',
      title: 'Other session',
      createdAt: Date.now() - 5_000,
      updatedAt: Date.now() - 3_000,
      messageCount: 1,
      favorite: false,
    },
  ];

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('highlights the active session and wires the new chat action', () => {
    const onNewChat = vi.fn();
    const onLoadSession = vi.fn();

    const app = mount(Sidebar, {
      target,
      props: {
        sessions,
        activeSessionId: 'session-1',
        loadingSession: false,
        onNewChat,
        onLoadSession,
      },
    });
    flushSync();

    expect(target.querySelector('.ssi-row--active')).not.toBeNull();

    const newChatButton = target.querySelector('.sidebar-new-chat') as HTMLButtonElement;
    newChatButton.click();
    flushSync();

    expect(onNewChat).toHaveBeenCalledTimes(1);

    unmount(app);
  });
});
