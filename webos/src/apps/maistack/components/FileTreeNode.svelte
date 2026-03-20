<script lang="ts">
  import type { TreeNode } from '../domain/filetree/types';
  import { getFileIcon } from '../domain/filetree/TreeFilter';

  interface Props {
    node: TreeNode;
    selectedPath: string | null;
    onClick: (node: TreeNode) => void;
    onDoubleClick: (node: TreeNode) => void;
  }

  const { node, selectedPath, onClick, onDoubleClick }: Props = $props();
</script>

<li
  class="file-tree-node"
  class:file-tree-node--dir={node.isDir}
  class:file-tree-node--file={!node.isDir}
  class:file-tree-node--selected={selectedPath === node.path}
  role="treeitem"
  aria-expanded={node.isDir ? node.expanded : undefined}
  aria-selected={selectedPath === node.path}
  aria-level={node.depth + 1}
  data-node-path={node.path}
  data-testid="file-tree-entry"
>
  <button
    class="file-tree-node-btn"
    onclick={() => onClick(node)}
    ondblclick={() => onDoubleClick(node)}
    aria-label="{node.isDir ? (node.expanded ? 'Collapse' : 'Expand') : 'Open'} {node.name}"
    title={node.path}
    style="padding-left: {8 + node.depth * 14}px"
  >
    {#if node.isDir}
      <span class="file-tree-node-arrow" aria-hidden="true">{node.expanded ? '\u25BE' : '\u25B8'}</span>
      <span class="file-tree-node-icon" aria-hidden="true">[d]</span>
    {:else}
      <span class="file-tree-node-arrow file-tree-node-arrow--spacer" aria-hidden="true"></span>
      <span class="file-tree-node-icon" aria-hidden="true">{getFileIcon(node.name)}</span>
    {/if}
    <span class="file-tree-node-name">{node.name}</span>
  </button>
</li>

<style>
  .file-tree-node {
    display: block;
  }

  .file-tree-node--selected > .file-tree-node-btn {
    background: var(--ms-orange-dim, rgba(242, 101, 34, 0.10));
  }

  .file-tree-node-btn {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-top: 2px;
    padding-bottom: 2px;
    padding-right: 6px;
    background: transparent;
    border: none;
    cursor: pointer;
    width: 100%;
    text-align: left;
    font-size: 12px;
    color: var(--ms-text, #2a2931);
    border-radius: 4px;
    transition: background 0.1s;
    white-space: nowrap;
    overflow: hidden;
  }

  .file-tree-node-btn:hover {
    background: var(--ms-surface-hover, rgba(255, 255, 255, 0.68));
  }

  .file-tree-node-btn:focus-visible {
    outline: 2px solid var(--ms-accent-warm, #f26522);
    outline-offset: -2px;
  }

  .file-tree-node-arrow {
    font-size: 9px;
    color: var(--ms-text-meta, #8c8896);
    flex-shrink: 0;
    width: 10px;
    display: inline-block;
  }

  .file-tree-node-arrow--spacer {
    visibility: hidden;
  }

  .file-tree-node-icon {
    font-size: 10px;
    color: var(--ms-text-meta, #8c8896);
    flex-shrink: 0;
    font-family: monospace;
  }

  .file-tree-node-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }

  .file-tree-node--dir .file-tree-node-name {
    font-weight: 600;
  }
</style>
