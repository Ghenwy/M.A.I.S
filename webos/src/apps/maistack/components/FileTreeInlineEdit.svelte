<script lang="ts">
  import type { TreeNode, InlineEditState } from '../domain/filetree/types';
  import { getFileIcon } from '../domain/filetree/TreeFilter';

  interface Props {
    inlineEdit: InlineEditState;
    node?: TreeNode;
    depth: number;
    onCommit: (value: string) => void;
    onCancel: () => void;
  }

  const { inlineEdit, node, depth, onCommit, onCancel }: Props = $props();

  function focusSelectAll(input: HTMLInputElement) {
    input.focus();
    input.select();
  }
</script>

<li class="file-tree-node">
  <div class="file-tree-node-btn" style="padding-left: {8 + depth * 14}px">
    {#if inlineEdit.mode === 'rename' && node}
      {#if node.isDir}
        <span class="file-tree-node-arrow" aria-hidden="true">&#9656;</span>
        <span class="file-tree-node-icon" aria-hidden="true">[d]</span>
      {:else}
        <span class="file-tree-node-arrow file-tree-node-arrow--spacer" aria-hidden="true"></span>
        <span class="file-tree-node-icon" aria-hidden="true">{getFileIcon(node.name)}</span>
      {/if}
      <input
        class="file-tree-inline-input"
        type="text"
        value={inlineEdit.initialValue}
        use:focusSelectAll
        onblur={(e) => onCommit((e.currentTarget as HTMLInputElement).value)}
        onkeydown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onCommit((e.currentTarget as HTMLInputElement).value);
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          }
        }}
      />
    {:else}
      <span class="file-tree-node-arrow file-tree-node-arrow--spacer" aria-hidden="true"></span>
      <span class="file-tree-node-icon" aria-hidden="true">{inlineEdit.isDir ? '[d]' : '[+]'}</span>
      <input
        class="file-tree-inline-input"
        type="text"
        placeholder={inlineEdit.mode === 'new-folder' ? 'New folder...' : 'New file...'}
        use:focusSelectAll
        onblur={(e) => onCommit((e.currentTarget as HTMLInputElement).value)}
        onkeydown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onCommit((e.currentTarget as HTMLInputElement).value);
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          }
        }}
      />
    {/if}
  </div>
</li>
