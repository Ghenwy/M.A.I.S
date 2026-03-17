<script lang="ts">
  import type { TreeNode, InlineEditState } from '../domain/filetree/types';
  import FileTreeNode from './FileTreeNode.svelte';
  import FileTreeInlineEdit from './FileTreeInlineEdit.svelte';
  import { calculateInlineEditIndex } from '../domain/filetree/TreeFilter';

  interface Props {
    visibleNodes: TreeNode[];
    selectedPath: string | null;
    inlineEdit: InlineEditState | null;
    onClick: (node: TreeNode) => void;
    onDoubleClick: (node: TreeNode) => void;
    onInlineEditCommit: (value: string) => void;
    onInlineEditCancel: () => void;
  }

  const {
    visibleNodes,
    selectedPath,
    inlineEdit,
    onClick,
    onDoubleClick,
    onInlineEditCommit,
    onInlineEditCancel,
  }: Props = $props();

  const inlineIdx = $derived(
    inlineEdit ? calculateInlineEditIndex(visibleNodes, inlineEdit) : -1
  );
</script>

<ul class="file-tree-list" role="tree" aria-label="File system">
  {#each visibleNodes as node, i (node.path)}
    {#if inlineEdit && inlineEdit.mode === 'rename' && inlineEdit.oldPath === node.path}
      <FileTreeInlineEdit
        inlineEdit={inlineEdit}
        node={node}
        depth={node.depth}
        onCommit={onInlineEditCommit}
        onCancel={onInlineEditCancel}
      />
    {:else}
      {#if inlineEdit && inlineEdit.mode !== 'rename' && i === inlineIdx}
        <FileTreeInlineEdit
          inlineEdit={inlineEdit}
          depth={inlineEdit.depth}
          onCommit={onInlineEditCommit}
          onCancel={onInlineEditCancel}
        />
      {/if}
      <FileTreeNode
        node={node}
        selectedPath={selectedPath}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
      />
    {/if}
  {/each}
  {#if inlineEdit && inlineEdit.mode !== 'rename' && inlineIdx >= visibleNodes.length}
    <FileTreeInlineEdit
      inlineEdit={inlineEdit}
      depth={inlineEdit.depth}
      onCommit={onInlineEditCommit}
      onCancel={onInlineEditCancel}
    />
  {/if}
</ul>
