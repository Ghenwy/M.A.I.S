<script lang="ts">
  import { onMount } from 'svelte';
  import { SyntaxHighlighter, type Language } from './SyntaxHighlighter';
  import { UndoManager } from './UndoManager';
  import FindReplace from './FindReplace.svelte';

  interface Tab {
    id: string;
    name: string;
    content: string;
    language: Language;
    isDirty: boolean;
  }

  let tabs: Tab[] = $state([]);
  let activeTabId: string = $state('');
  let showFindReplace = $state(false);
  let highlighter = new SyntaxHighlighter();
  let undoManager = new UndoManager();
  let editorElement: HTMLTextAreaElement | null = $state(null);

  const languageMap: Record<string, Language> = {
    '.js': 'js',
    '.ts': 'ts',
    '.html': 'html',
    '.css': 'css',
    '.py': 'python',
    '.sh': 'bash',
    '.json': 'json',
    '.md': 'markdown',
  };

  onMount(() => {
    createNewTab();
  });

  function getLanguageFromFilename(filename: string): Language {
    const ext = filename.slice(filename.lastIndexOf('.'));
    return languageMap[ext] || 'js';
  }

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

  function handleInput(e: Event): void {
    const target = e.target as HTMLTextAreaElement;
    const activeTab = tabs.find((t) => t.id === activeTabId);
    if (activeTab) {
      activeTab.content = target.value;
      activeTab.isDirty = true;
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

  function handleSave(): void {
    const activeTab = tabs.find((t) => t.id === activeTabId);
    if (activeTab) {
      activeTab.isDirty = false;
      console.log(`[TextEditor] Saved ${activeTab.name}`);
    }
  }

  function getHighlightedHtml(text: string): string {
    const activeTab = tabs.find((t) => t.id === activeTabId);
    if (!activeTab) return text;

    const tokens = highlighter.tokenize(text);
    let html = '';
    let lastPos = 0;

    tokens.forEach((token) => {
      const start = token.colStart;
      if (start > lastPos) {
        html += escapeHtml(text.slice(lastPos, start));
      }
      const color = highlighter.getTokenColor(token.type);
      html += `<span style="color: ${color}">${escapeHtml(token.value)}</span>`;
      lastPos = start + token.value.length;
    });

    if (lastPos < text.length) {
      html += escapeHtml(text.slice(lastPos));
    }

    return html;
  }

  function escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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
      ↶ Undo
    </button>
    <button
      onclick={handleRedo}
      disabled={!undoManager.canRedo()}
      title="Redo (Ctrl+Y)"
      class="toolbar-btn"
    >
      ↷ Redo
    </button>
    <button
      onclick={() => (showFindReplace = !showFindReplace)}
      title="Find/Replace (Ctrl+F)"
      class="toolbar-btn"
    >
      🔍 Find
    </button>
    <button
      onclick={handleSave}
      title="Save file"
      class="toolbar-btn"
    >
      💾 Save
    </button>
  </div>

  <div class="tabs">
    {#each tabs as tab (tab.id)}
      <div
        class="tab"
        class:active={activeTabId === tab.id}
        onclick={() => switchTab(tab.id)}
      >
        <span class="tab-name">
          {tab.name}
          {#if tab.isDirty}<span class="dirty">●</span>{/if}
        </span>
        <button
          class="tab-close"
          onclick={(e) => {
            e.stopPropagation();
            closeTab(tab.id);
          }}
          title="Close tab"
        >
          ✕
        </button>
      </div>
    {/each}
  </div>

  {#if showFindReplace}
    <FindReplace
      on:find={handleFindReplace}
      on:close={() => (showFindReplace = false)}
    />
  {/if}

  <div class="editor-container">
    {#if activeTabId}
      {@const activeTab = tabs.find((t) => t.id === activeTabId)}
      {#if activeTab}
        <textarea
          bind:this={editorElement}
          value={activeTab.content}
          oninput={handleInput}
          onkeydown={handleKeydown}
          spellcheck="false"
          class="editor-textarea"
          aria-label="Text editor content"
        />
      {/if}
    {/if}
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

  .editor-textarea {
    width: 100%;
    height: 100%;
    padding: var(--os-space-4);
    background: var(--os-surface-base);
    color: var(--os-text-primary);
    border: none;
    border-radius: 0;
    font-family: var(--os-font-mono);
    font-size: var(--os-text-md);
    line-height: var(--os-leading-mono);
    resize: none;
    outline: none;
  }

  .editor-textarea:focus {
    box-shadow: inset 0 0 0 2px var(--os-border-focus);
  }
</style>
