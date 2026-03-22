import { describe, expect, it } from 'vitest';
import { deriveEditDiffPreviews } from './EditDiff';
import type { ToolUse } from './Message';

describe('deriveEditDiffPreviews', () => {
  it('builds a preview for Edit tool inputs', () => {
    const tools: ToolUse[] = [
      {
        id: 'tool-edit-1',
        name: 'Edit',
        rawName: 'Edit',
        displayName: 'Edit',
        kind: 'tool',
        status: 'done',
        input: {
          file_path: 'src/MaiStack.svelte',
          old_string: 'const engine = provider;\nconst eventProcessor = processor;',
          new_string: 'const currentEngine = engine;\nconst currentEventProcessor = processor;',
        },
        dispatchId: 'dispatch-1',
      },
    ];

    const previews = deriveEditDiffPreviews(tools);

    expect(previews).toHaveLength(1);
    expect(previews[0]).toMatchObject({
      id: 'tool-edit-1',
      dispatchId: 'dispatch-1',
      title: 'Edit MaiStack.svelte',
      filePath: 'src/MaiStack.svelte',
    });
    expect(previews[0].addedLines).toBeGreaterThan(0);
    expect(previews[0].removedLines).toBeGreaterThan(0);
  });

  it('builds one preview per MultiEdit entry', () => {
    const tools: ToolUse[] = [
      {
        id: 'tool-edit-2',
        name: 'MultiEdit',
        rawName: 'MultiEdit',
        displayName: 'MultiEdit',
        kind: 'tool',
        status: 'done',
        input: {
          file_path: 'src/components/MaiStackHeader.svelte',
          edits: [
            {
              old_string: 'export interface ToolbarProps {',
              new_string: 'interface ToolbarProps {',
            },
            {
              old_string: 'let {\n  runPanelVisible,\n',
              new_string: 'let [\n  runPanelVisible,\n',
            },
          ],
        },
      },
    ];

    const previews = deriveEditDiffPreviews(tools);

    expect(previews).toHaveLength(2);
    expect(previews[0].summary).toContain('Edit 1/2');
    expect(previews[1].summary).toContain('Edit 2/2');
  });
});
