// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import AgentDispatch from './AgentDispatch.svelte';
import type { DispatchRenderBlock } from '../domain/chat/Message';

describe('AgentDispatch', () => {
  let target: HTMLDivElement;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('renders live agent cards and telemetry chips while running', () => {
    const block: DispatchRenderBlock = {
      type: 'dispatch',
      dispatchId: 'dispatch-running',
      status: 'running',
      startedAt: Date.now() - 12_000,
      collapsed: false,
      agents: [
        {
          id: 'agent-1',
          name: 'TaskCreate',
          rawName: 'TaskCreate',
          displayName: 'mais_front_master',
          kind: 'agent',
          status: 'running',
          input: {},
          startedAt: Date.now() - 9_000,
          summary: 'Frontend gap review webOS',
        },
      ],
      toolGroups: [
        {
          groupKey: 'read',
          displayName: 'Read',
          count: 12,
          runningCount: 1,
          doneCount: 11,
          errorCount: 0,
          cancelledCount: 0,
          status: 'running',
          toolIds: ['tool-1'],
        },
      ],
    };

    const app = mount(AgentDispatch, {
      target,
      props: { block },
    });
    flushSync();

    expect(target.querySelector('.dispatch-kicker')?.textContent).toContain('Agent dispatch');
    expect(target.querySelector('.dispatch-card-name')?.textContent).toContain('mais_front_master');
    expect(target.querySelector('.dispatch-bar-fill--running')).not.toBeNull();
    expect(target.querySelector('.dispatch-tool-count')?.textContent).toBe('x12');
    expect(target.querySelector('.dispatch-tool-chip--running')).not.toBeNull();

    unmount(app);
  });

  it('shows a resolved summary state when collapsed and done', () => {
    const block: DispatchRenderBlock = {
      type: 'dispatch',
      dispatchId: 'dispatch-done',
      status: 'done',
      startedAt: 1_000,
      completedAt: 9_000,
      collapsed: true,
      agents: [
        {
          id: 'agent-1',
          name: 'TaskCreate',
          rawName: 'TaskCreate',
          displayName: 'mais_front_master',
          kind: 'agent',
          status: 'done',
          input: {},
          startedAt: 1_000,
          completedAt: 7_000,
        },
        {
          id: 'agent-2',
          name: 'TaskCreate',
          rawName: 'TaskCreate',
          displayName: 'mais_qa_master',
          kind: 'agent',
          status: 'done',
          input: {},
          startedAt: 1_200,
          completedAt: 9_000,
        },
      ],
      toolGroups: [
        {
          groupKey: 'bash',
          displayName: 'Bash',
          count: 4,
          runningCount: 0,
          doneCount: 4,
          errorCount: 0,
          cancelledCount: 0,
          status: 'done',
          toolIds: ['tool-1', 'tool-2', 'tool-3', 'tool-4'],
        },
      ],
    };

    const app = mount(AgentDispatch, {
      target,
      props: { block },
    });
    flushSync();

    expect(target.querySelector('.dispatch-header--done')).not.toBeNull();
    expect(target.textContent).toContain('2 agentes completados');
    expect(target.querySelector('.dispatch-list-shell')).toBeNull();
    expect(target.querySelector('.dispatch-tool-chip--done')).not.toBeNull();

    unmount(app);
  });
});
