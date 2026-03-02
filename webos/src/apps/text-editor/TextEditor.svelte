<script lang="ts">
  import { onMount } from 'svelte';
  import { SyntaxHighlighter, type Language } from './SyntaxHighlighter';
  import { UndoManager } from './UndoManager';
  import FindReplace from './FindReplace.svelte';
  import type { VirtualFileSystem } from '../../vfs/types';

  interface Props {
    vfs?: VirtualFileSystem;
    filePath?: string;
  }

  let { vfs, filePath }: Props = $props();

  interface Tab {
    id: string;
    name: string;
    content: string;
    language: Language;
    isDirty: boolean;
    path?: string;
  }

  let tabs: Tab[] = $state([]);
  let activeTabId: string = $state('');
  let showFindReplace = $state(false);
  let highlighter = new SyntaxHighlighter();
  let undoManager = new UndoManager();
  let editorElement: HTMLTextAreaElement | null = $state(null);
  let lineNumbersElement: HTMLDivElement | null = $state(null);
  let syntaxOverlayElement: HTMLPreElement | null = $state(null);

  // Status bar state
  let cursorLine: number = $state(1);
  let cursorCol: number = $state(1);

  onMount(() => {
    if (filePath && vfs) {
      openFile(filePath);
    } else {
      createNewTab();
    }
  });

  function createNewTab(): void {
    const id = `tab-${Date.now()}`;
    const tab: Tab = {
      id,
      name: `Untitled ${tabs.length + 1}`,
      content: '',
      language: 'js',
      isDirty: false,
    };
    tabs.push(tab);
    activeTabId = id;
    undoManager.clear();
  }

  function closeTab(id: string): void {
    const idx = tabs.findIndex((t) => t.id === id);
    if (idx === -1) return;

    tabs.splice(idx, 1);
    if (activeTabId === id) {
      activeTabId = tabs[Math.max(0, idx - 1)]?.id || tabs[0]?.id || '';
      if (activeTabId) {
        const activeTab = tabs.find((t) => t.id === activeTabId);
        if (activeTab) {
          highlighter.setLanguage(activeTab.language);
          undoManager.clear();
        }
      }
    }
  }

  function switchTab(id: string): void {
    activeTabId = id;
    const activeTab = tabs.find((t) => t.id === id);
    if (activeTab) {
      highlighter.setLanguage(activeTab.language);
      undoManager.clear();
    }
  }

  let undoDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  function handleInput(e: Event): void {
    const target = e.target as HTMLTextAreaElement;
    const activeTab = tabs.find((t) => t.id === activeTabId);
    if (activeTab) {
      activeTab.content = target.value;
      activeTab.isDirty = true;
      syncScroll();

      if (undoDebounceTimer) clearTimeout(undoDebounceTimer);
      undoDebounceTimer = setTimeout(() => {
        undoManager.push(target.value, target.selectionStart);
      }, 300);
    }
  }

  function handleUndo(): void {
    const entry = undoManager.undo();
    if (entry && editorElement) {
      const activeTab = tabs.find((t) => t.id === activeTabId);
      if (activeTab) {
        activeTab.content = entry.text;
        editorElement.value = entry.text;
        editorElement.setSelectionRange(entry.cursorPos, entry.cursorPos);
        syncScroll();
      }
    }
  }

  function handleRedo(): void {
    const entry = undoManager.redo();
    if (entry && editorElement) {
      const activeTab = tabs.find((t) => t.id === activeTabId);
      if (activeTab) {
        activeTab.content = entry.text;
        editorElement.value = entry.text;
        editorElement.setSelectionRange(entry.cursorPos, entry.cursorPos);
        syncScroll();
      }
    }
  }

  function handleKeydown(e: KeyboardEvent): void {
    const isCtrl = e.ctrlKey || e.metaKey;

    if (isCtrl && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      handleUndo();
    } else if (isCtrl && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
      e.preventDefault();
      handleRedo();
    } else if (isCtrl && e.key === 'f') {
      e.preventDefault();
      showFindReplace = !showFindReplace;
    } else if (isCtrl && e.key === 'n') {
      e.preventDefault();
      createNewTab();
    } else if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) {
      const activeTab = tabs.find((t) => t.id === activeTabId);
      if (activeTab && editorElement) {
        const pos = editorElement.selectionStart;
        const indent = getIndentation(editorElement.value, pos);
        const newContent =
          editorElement.value.slice(0, pos) +
          '\n' +
          indent +
          editorElement.value.slice(pos);
        activeTab.content = newContent;
        activeTab.isDirty = true;
        editorElement.value = newContent;
        setTimeout(() => {
          editorElement?.setSelectionRange(pos + 1 + indent.length, pos + 1 + indent.length);
          syncScroll();
          updateCursorPosition();
        }, 0);
      }
    }
  }

  function getIndentation(text: string, pos: number): string {
    const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    const line = text.slice(lineStart, text.indexOf('\n', lineStart));
    const match = line.match(/^(\s*)/);
    return match ? match[1] : '';
  }

  async function handleSave(): Promise<void> {
    const activeTab = tabs.find((t) => t.id === activeTabId);
    if (!activeTab) return;

    if (vfs && activeTab.path) {
      await vfs.write(activeTab.path, activeTab.content);
    }
    activeTab.isDirty = false;
  }

  async function openFile(path: string): Promise<void> {
    if (!vfs) return;
    const result = await vfs.readText(path);
    if (!result.ok) return;

    const name = path.split('/').pop() || 'Untitled';
    const ext = name.split('.').pop()?.toLowerCase() || '';
    const langMap: Record<string, Language> = {
      js: 'js', ts: 'ts', html: 'html', css: 'css',
      py: 'python', sh: 'bash', json: 'json', md: 'markdown',
    };
    const language: Language = langMap[ext] || 'js';

    const id = `tab-${Date.now()}`;
    const tab: Tab = { id, name, content: result.data || '', language, isDirty: false, path };
    tabs.push(tab);
    activeTabId = id;
    highlighter.setLanguage(language);
    undoManager.clear();
    undoManager.push(tab.content, 0);
  }


  function handleFind(query: string): void {
    if (query && editorElement) {
      const activeTab = tabs.find((t) => t.id === activeTabId);
      if (activeTab) {
        const idx = activeTab.content.indexOf(query);
        if (idx !== -1) {
          editorElement.focus();
          editorElement.setSelectionRange(idx, idx + query.length);
        }
      }
    }
  }

  function handleReplace(query: string, replacement: string): void {
    if (query && editorElement) {
      const activeTab = tabs.find((t) => t.id === activeTabId);
      if (activeTab) {
        activeTab.content = activeTab.content.replaceAll(query, replacement);
        activeTab.isDirty = true;
        editorElement.value = activeTab.content;
      }
    }
  }

  function handleCloseFindReplace(): void {
    showFindReplace = false;
  }

  // Sync line numbers and syntax overlay scroll with textarea
  function syncScroll(): void {
    if (!editorElement) return;
    if (lineNumbersElement) {
      lineNumbersElement.scrollTop = editorElement.scrollTop;
    }
    if (syntaxOverlayElement) {
      syntaxOverlayElement.scrollTop = editorElement.scrollTop;
      syntaxOverlayElement.scrollLeft = editorElement.scrollLeft;
    }
  }

  // Track cursor position for status bar
  function updateCursorPosition(): void {
    if (!editorElement) return;
    const pos = editorElement.selectionStart;
    const textBefore = editorElement.value.slice(0, pos);
    const lines = textBefore.split('\n');
    cursorLine = lines.length;
    cursorCol = lines[lines.length - 1].length + 1;
  }

  // Compute line numbers array from content
  function getLineNumbers(content: string): number[] {
    const count = (content || '').split('\n').length;
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  // Build syntax-highlighted HTML for the overlay
  function getHighlightedHtml(content: string): string {
    if (!content) return '';
    try {
      const activeTab = tabs.find((t) => t.id === activeTabId);
      if (!activeTab) return escapeHtml(content);
      // Tokenize line by line
      const lines = content.split('\n');
      const highlightedLines = lines.map(line => {
        const tokens = highlighter.tokenize(line);
        if (!tokens || tokens.length === 0) return escapeHtml(line);
        return tokens.map((token: { type: string; value: string }) => {
          const color = highlighter.getTokenColor(token.type);
          const escaped = escapeHtml(token.value);
          if (color) {
            return `<span style="color:${color}">${escaped}</span>`;
          }
          return escaped;
        }).join('');
      });
      return highlightedLines.join('\n');
    } catch {
      return escapeHtml(content);
    }
  }

  function escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
</script>

<div class="text-editor">
  <div class="toolbar">
    <button
      onclick={createNewTab}
      title="New tab (Ctrl+N)"
      class="toolbar-btn"
    >
      + New
    </button>
    <button
      onclick={handleUndo}
      disabled={!undoManager.canUndo()}
      title="Undo (Ctrl+Z)"
      class="toolbar-btn"
    >
      Undo
    </button>
    <button
      onclick={handleRedo}
      disabled={!undoManager.canRedo()}
      title="Redo (Ctrl+Y)"
      class="toolbar-btn"
    >
      Redo
    </button>
    <button
      onclick={() => (showFindReplace = !showFindReplace)}
      title="Find/Replace (Ctrl+F)"
      class="toolbar-btn"
    >
      Find
    </button>
    <button
      onclick={handleSave}
      title="Save file"
      class="toolbar-btn"
    >
      Save
    </button>
  </div>

  <div class="tabs">
    {#each tabs as tab (tab.id)}
      <div
        class="tab"
        class:active={activeTabId === tab.id}
        onclick={() => switchTab(tab.id)}
        onkeydown={(e) => e.key === 'Enter' && switchTab(tab.id)}
        role="tab"
        aria-selected={activeTabId === tab.id}
        tabindex={activeTabId === tab.id ? 0 : -1}
      >
        <span class="tab-name">
          {tab.name}
          {#if tab.isDirty}<span class="dirty">*</span>{/if}
        </span>
        <button
          class="tab-close"
          onclick={(e) => {
            e.stopPropagation();
            closeTab(tab.id);
          }}
          title="Close tab"
        >
          x
        </button>
      </div>
    {/each}
  </div>

  {#if showFindReplace}
    <FindReplace
      onFind={handleFind}
      onReplace={handleReplace}
      onClose={handleCloseFindReplace}
    />
  {/if}

  <div class="editor-container">
    {#if activeTabId}
      {@const activeTab = tabs.find((t) => t.id === activeTabId)}
      {#if activeTab}
        <div class="editor-inner">
          <!-- Line numbers column -->
          <div
            class="line-numbers"
            bind:this={lineNumbersElement}
            aria-hidden="true"
          >
            {#each getLineNumbers(activeTab.content) as num}
              <div class="line-number">{num}</div>
            {/each}
          </div>

          <!-- Code area: overlay + textarea stacked -->
          <div class="code-area">
            <!-- Syntax highlight overlay (pointer-events: none, sits on top) -->
            <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
            <pre
              class="syntax-overlay"
              bind:this={syntaxOverlayElement}
              aria-hidden="true"
            >{@html getHighlightedHtml(activeTab.content)}</pre>

            <!-- Transparent textarea for input -->
            <textarea
              bind:this={editorElement}
              value={activeTab.content}
              oninput={handleInput}
              onkeydown={handleKeydown}
              onscroll={syncScroll}
              onclick={updateCursorPosition}
              onkeyup={updateCursorPosition}
              spellcheck="false"
              class="editor-textarea"
              aria-label="Text editor content"
            ></textarea>
          </div>
        </div>
      {/if}
    {/if}
  </div>

  <!-- Status bar -->
  <div class="editor-status-bar">
    <span class="status-cursor">Ln {cursorLine}, Col {cursorCol}</span>
    <span class="status-sep">|</span>
    {#if activeTabId}
      {@const activeTab = tabs.find((t) => t.id === activeTabId)}
      {#if activeTab}
        <span class="status-lang">{activeTab.language}</span>
        <span class="status-sep">|</span>
      {/if}
    {/if}
    <span class="status-encoding">UTF-8</span>
  </div>
</div>

<style>
  .text-editor {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background: var(--os-surface-base);
    font-family: var(--os-font-ui);
    color: var(--os-text-primary);
  }

  .toolbar {
    display: flex;
    gap: var(--os-space-2);
    padding: var(--os-space-2);
    background: var(--os-surface-soft);
    border-bottom: 1px solid var(--os-border-default);
    flex-shrink: 0;
  }

  .toolbar-btn {
    padding: var(--os-space-2) var(--os-space-3);
    background: var(--os-accent);
    color: var(--os-accent-on);
    border: none;
    border-radius: var(--os-radius-sm);
    cursor: pointer;
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    transition:
      background-color var(--os-dur-fast) var(--os-ease-default),
      opacity var(--os-dur-fast) var(--os-ease-default);
  }

  .toolbar-btn:hover:not(:disabled) {
    background: var(--os-accent-hover);
  }

  .toolbar-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .tabs {
    display: flex;
    gap: var(--os-space-1);
    padding: var(--os-space-2);
    background: var(--os-surface-soft);
    border-bottom: 1px solid var(--os-border-default);
    overflow-x: auto;
    flex-shrink: 0;
  }

  .tab {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    padding: var(--os-space-2) var(--os-space-3);
    background: var(--os-surface-sunken);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    cursor: pointer;
    transition:
      background-color var(--os-dur-fast) var(--os-ease-default),
      border-color var(--os-dur-fast) var(--os-ease-default);
    user-select: none;
  }

  .tab:hover {
    background: var(--os-surface-raised);
  }

  .tab.active {
    background: var(--os-accent);
    color: var(--os-accent-on);
    border-color: var(--os-accent);
  }

  .tab-name {
    font-size: var(--os-text-sm);
    white-space: nowrap;
  }

  .dirty {
    color: var(--os-warning);
    font-size: var(--os-text-xs);
    margin-left: 2px;
  }

  .tab-close {
    padding: 0;
    width: 20px;
    height: 20px;
    background: transparent;
    border: none;
    cursor: pointer;
    font-size: var(--os-text-sm);
    color: inherit;
    transition: opacity var(--os-dur-fast) var(--os-ease-default);
  }

  .tab-close:hover {
    opacity: 0.7;
  }

  .editor-container {
    flex: 1;
    overflow: hidden;
  }

  .editor-inner {
    display: flex;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  /* Line numbers column */
  .line-numbers {
    width: 48px;
    flex-shrink: 0;
    overflow: hidden;
    background: var(--os-surface-soft);
    border-right: 1px solid var(--os-border-subtle);
    padding: var(--os-space-4) var(--os-space-2);
    box-sizing: border-box;
    font-family: var(--os-font-mono);
    font-size: var(--os-text-md);
    line-height: var(--os-leading-mono);
    color: var(--os-text-secondary);
    text-align: right;
    user-select: none;
    /* Hide scrollbar but still scrollable via JS */
    scrollbar-width: none;
  }

  .line-numbers::-webkit-scrollbar {
    display: none;
  }

  .line-number {
    display: block;
    white-space: pre;
  }

  /* Code area: relative container for overlay + textarea */
  .code-area {
    flex: 1;
    position: relative;
    overflow: hidden;
  }

  /* Syntax highlight overlay */
  .syntax-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: var(--os-space-4);
    box-sizing: border-box;
    background: transparent;
    font-family: var(--os-font-mono);
    font-size: var(--os-text-md);
    line-height: var(--os-leading-mono);
    white-space: pre-wrap;
    word-wrap: break-word;
    overflow: auto;
    pointer-events: none;
    color: var(--os-text-primary);
    /* Hide scrollbar on overlay */
    scrollbar-width: none;
    border: none;
    border-radius: 0;
    tab-size: 2;
  }

  .syntax-overlay::-webkit-scrollbar {
    display: none;
  }

  /* Transparent textarea on top */
  .editor-textarea {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    padding: var(--os-space-4);
    box-sizing: border-box;
    background: transparent;
    color: transparent;
    caret-color: var(--os-text-primary);
    border: none;
    border-radius: 0;
    font-family: var(--os-font-mono);
    font-size: var(--os-text-md);
    line-height: var(--os-leading-mono);
    resize: none;
    outline: none;
    overflow: auto;
    white-space: pre-wrap;
    word-wrap: break-word;
    tab-size: 2;
    z-index: 1;
  }

  .editor-textarea:focus {
    box-shadow: inset 0 0 0 2px var(--os-border-focus);
  }

  /* Status bar */
  .editor-status-bar {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    padding: 2px var(--os-space-3);
    background: var(--os-surface-soft);
    border-top: 1px solid var(--os-border-default);
    font-family: var(--os-font-mono);
    font-size: var(--os-text-xs);
    color: var(--os-text-secondary);
    flex-shrink: 0;
    user-select: none;
  }

  .status-sep {
    opacity: 0.4;
  }

  .status-lang {
    font-weight: var(--os-weight-medium);
    color: var(--os-accent);
  }
</style>
