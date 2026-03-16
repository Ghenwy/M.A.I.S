// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import MessageBubble from './MessageBubble.svelte';
import type { Message } from '../domain/chat/Message';

describe('MessageBubble', () => {
  let target: HTMLDivElement;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('renders structured assistant blocks in text-dispatch-text order', () => {
    const message: Message = {
      id: 'msg-1',
      role: 'assistant',
      content: 'Despacho tres Emeralds.\nResumen final.',
      timestamp: Date.now(),
      conversationId: 'conv-1',
      renderBlocks: [
        {
          type: 'text',
          id: 'text-1',
          content: 'Despacho tres Emeralds.',
        },
        {
          type: 'dispatch',
          dispatchId: 'dispatch-1',
          status: 'done',
          startedAt: 1_000,
          completedAt: 4_000,
          collapsed: true,
          agents: [
            {
              id: 'agent-1',
              name: 'TaskCreate',
              rawName: 'TaskCreate',
              displayName: 'mais_tech_worker_one',
              kind: 'agent',
              status: 'done',
              input: {},
              startedAt: 1_000,
              completedAt: 3_000,
              summary: 'Tech health: lint, dead code, LOC',
            },
            {
              id: 'agent-2',
              name: 'TaskCreate',
              rawName: 'TaskCreate',
              displayName: 'mais_sec_worker_one',
              kind: 'agent',
              status: 'done',
              input: {},
              startedAt: 1_100,
              completedAt: 4_000,
              summary: 'Security scan: secrets, OWASP patterns',
            },
          ],
          toolGroups: [
            {
              groupKey: 'read',
              displayName: 'Read',
              count: 2,
              runningCount: 0,
              doneCount: 2,
              errorCount: 0,
              cancelledCount: 0,
              status: 'done',
              toolIds: ['tool-1', 'tool-2'],
            },
          ],
        },
        {
          type: 'text',
          id: 'text-2',
          content: [
            '2 Masters despachados en paralelo:',
            '',
            '| # | Agente | Dominio | Alcance |',
            '|---|--------|---------|---------|',
            '| 1 | **mais_front_master** | Frontend | Arquitectura, TS strict, a11y |',
            '| 2 | **mais_qa_master** | QA | Test coverage map, a11y tests |',
            '',
            'Resumen final.',
          ].join('\n'),
        },
      ],
    };

    const app = mount(MessageBubble, {
      target,
      props: { message, streaming: false },
    });
    flushSync();

    const sections = [...target.querySelectorAll('.msg-phase')].map((node) =>
      node.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );

    expect(sections[0]).toContain('Despacho tres Emeralds.');
    expect(sections[1]).toContain('2 agentes completados');
    expect(sections[1]).toContain('Read');
    expect(target.querySelector('.agent-roster')).not.toBeNull();
    expect(sections[2]).toContain('2 Masters despachados en paralelo:');
    expect(sections[3]).toContain('mais_front_master');
    expect(sections[4]).toContain('Resumen final.');

    unmount(app);
  });
});
