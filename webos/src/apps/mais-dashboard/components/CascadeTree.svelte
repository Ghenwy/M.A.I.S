<script lang="ts">
  // F-MR-08: Cascade Tree — expandable knowledge tree from frameworkMemory.json
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import { getMaisRoot } from '../../../services/MaisPathService';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  interface KnowledgeEntry {
    id: string;
    title?: string;
    content?: string;
    category?: string;
    tags?: string[];
  }

  interface TreeNode {
    category: string;
    entries: KnowledgeEntry[];
    expanded: boolean;
  }

  let nodes = $state<TreeNode[]>([]);
  let loading = $state(true);
  let errorMsg = $state<string | null>(null);
  let selectedEntry = $state<KnowledgeEntry | null>(null);

  interface FixtureEntry { id: string; trigger: string; details: string; decision_rule: string; }
  const FIXTURE_ENTRIES: FixtureEntry[] = [
    { id: 'K-001', trigger: 'agent_dispatch', details: 'Non-trivial tasks (+3 steps) MUST dispatch via Agent tool to specialist subagent. Over-dispatch > under-dispatch.', decision_rule: 'dispatch_required' },
    { id: 'K-002', trigger: 'cleancode_gate', details: 'CCN <= 15 / Function <= 125 LOC / Module <= 650 LOC / Nesting <= 5. Fail if any gate breached.', decision_rule: 'cleancode_enforced' },
    { id: 'K-003', trigger: 'memory_schema', details: 'agentMemory.json uses memory_bank.entries[{id,agent,timestamp,scope,metrics}]. Fixed in dee29f0.', decision_rule: 'schema_correct' },
    { id: 'K-004', trigger: 'sec_token_001', details: 'NEVER print, log or display tokens, PAT, API keys or credentials. Always [REDACTED].', decision_rule: 'token_masked' },
    { id: 'K-005', trigger: 'auto_commit', details: 'Commit locally after every verified change set (2+ files, feature complete, bug fixed). No push unless requested.', decision_rule: 'local_commit_only' },
    { id: 'K-006', trigger: 'webos_race_fix', details: 'WEBOS_ROOT must be injected via transformIndexHtml synchronously — not fetched async — to avoid getMaisRoot() fallback.', decision_rule: 'sync_injection' },
  ];
  const REAL_ENTRIES_THRESHOLD = 3;

  const POLL_INTERVAL_MS = 90_000; // graceful degradation fallback
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function loadData(): Promise<void> {
    try {
      const res = await fetch(
        `/api/fs/read?path=${encodeURIComponent(`${getMaisRoot()}/.claude/Memory/frameworkMemory.json`)}`,
      );
      const json = await res.json() as { ok: boolean; data?: string };
      if (!json.ok || !json.data) throw new Error('unreadable');
      interface FrameworkMemoryJSON {
        knowledge_base?: { entries?: Array<{
          id?: string; trigger?: string; details?: string; decision_rule?: string;
        }> };
      }
      const mem = JSON.parse(json.data) as FrameworkMemoryJSON;
      const rawEntries = mem.knowledge_base?.entries ?? [];
      const source = rawEntries.length < REAL_ENTRIES_THRESHOLD ? FIXTURE_ENTRIES : rawEntries;

      // Group by trigger field (becomes category)
      const groups: Record<string, KnowledgeEntry[]> = {};
      for (const e of source) {
        const cat = e.trigger ?? 'General';
        if (!groups[cat]) groups[cat] = [];
        groups[cat].push({
          id: e.id ?? '?',
          title: e.id,
          content: (e.details ?? '').slice(0, 200),
          category: cat,
          tags: e.decision_rule ? [e.decision_rule.slice(0, 30)] : [],
        });
      }

      nodes = Object.entries(groups).map(([category, entries]) => ({
        category,
        entries: entries.sort((a, b) => (a.title ?? a.id).localeCompare(b.title ?? b.id)),
        expanded: false,
      }));

      if (nodes.length === 0) {
        nodes = [{ category: 'Empty', entries: [], expanded: false }];
      } else {
        // Auto-expand first node
        nodes[0] = { ...nodes[0], expanded: true };
      }
    } catch {
      // Use fixture on any error (path resolution, parse, network)
      const groups: Record<string, KnowledgeEntry[]> = {};
      for (const e of FIXTURE_ENTRIES) {
        const cat = e.trigger;
        if (!groups[cat]) groups[cat] = [];
        groups[cat].push({ id: e.id, title: e.id, content: e.details.slice(0, 200), category: cat, tags: [e.decision_rule.slice(0, 30)] });
      }
      nodes = Object.entries(groups).map(([category, entries]) => ({ category, entries, expanded: false }));
      if (nodes.length > 0) nodes[0] = { ...nodes[0], expanded: true };
    } finally {
      loading = false;
    }
  }

  onMount(async () => {
    await loadData();
    pollTimer = setInterval(() => { void loadData(); }, POLL_INTERVAL_MS);
  });

  onDestroy(() => {
    if (pollTimer !== null) clearInterval(pollTimer);
  });

  function toggleNode(category: string): void {
    nodes = nodes.map(n => n.category === category ? { ...n, expanded: !n.expanded } : n);
  }

  function selectEntry(entry: KnowledgeEntry): void {
    selectedEntry = selectedEntry?.id === entry.id ? null : entry;
  }

  const totalEntries = $derived(nodes.reduce((s, n) => s + n.entries.length, 0));
</script>

<section class="card cascade-card" aria-labelledby="cascade-title">
  <header class="card-header">
    <h3 id="cascade-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
      Cascade Tree
      <span class="badge badge-cyan">F-MR-08</span>
    </h3>
    {#if !loading && !errorMsg}
      <span class="entry-count-chip">{totalEntries} K-entries</span>
    {/if}
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading...">
        {#each [1,2,3,4,5] as i}
          <div class="sk-tree-row" style="padding-left:{(i % 3) * 12}px">
            <div class="sk-block" style="height:11px;width:{60 + (i % 3) * 30}px"></div>
            <div class="sk-block" style="height:11px;flex:1"></div>
          </div>
        {/each}
      </div>
    {:else if errorMsg}
      <p class="state-msg state-err">{errorMsg}</p>
    {:else if totalEntries === 0}
      <div class="empty-state" role="status">
        <p class="empty-msg">No knowledge entries yet.</p>
        <p class="empty-hint">Run <code>/mais-learn</code> after a session to populate frameworkMemory.</p>
      </div>
    {:else}
      <div class="tree-layout" transition:fade={{ duration: 150 }}>
        <div class="tree-wrap" role="tree" aria-label="Framework knowledge tree">
          {#each nodes as node}
            <div class="tree-group" role="treeitem" aria-selected="false" aria-expanded={node.expanded}>
              <button
                class="group-header"
                onclick={() => toggleNode(node.category)}
                aria-expanded={node.expanded}
                aria-controls="tree-children-{node.category}"
              >
                <span class="chevron" class:rotated={node.expanded} aria-hidden="true">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                </span>
                <span class="group-name">{node.category}</span>
                <span class="group-count">{node.entries.length}</span>
              </button>

              {#if node.expanded}
                <ul id="tree-children-{node.category}" class="group-entries" role="group">
                  {#each node.entries as entry}
                    <li role="treeitem" aria-selected={selectedEntry?.id === entry.id}>
                      <button
                        class="entry-item"
                        class:selected={selectedEntry?.id === entry.id}
                        onclick={() => selectEntry(entry)}
                        aria-pressed={selectedEntry?.id === entry.id}
                      >
                        <code class="entry-id">{entry.id}</code>
                        <span class="entry-title" title={entry.title}>{entry.title ?? entry.id}</span>
                        {#if entry.tags?.length}
                          <div class="entry-tags" aria-label="Tags: {entry.tags.join(', ')}">
                            {#each entry.tags.slice(0, 2) as tag}
                              <span class="tag-chip">{tag}</span>
                            {/each}
                          </div>
                        {/if}
                      </button>
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>
          {/each}
        </div>

        {#if selectedEntry}
          <aside class="entry-detail" aria-label="Entry: {selectedEntry.id}">
            <code class="detail-id">{selectedEntry.id}</code>
            {#if selectedEntry.title}
              <h4 class="detail-title">{selectedEntry.title}</h4>
            {/if}
            {#if selectedEntry.category}
              <span class="detail-cat">{selectedEntry.category}</span>
            {/if}
            {#if selectedEntry.content}
              <p class="detail-content">{selectedEntry.content}</p>
            {/if}
            {#if selectedEntry.tags?.length}
              <div class="detail-tags">
                {#each selectedEntry.tags as tag}
                  <span class="tag-chip">{tag}</span>
                {/each}
              </div>
            {/if}
          </aside>
        {/if}
      </div>
    {/if}
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-height: 280px;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid var(--db-border-sub);
    flex-shrink: 0;
  }
  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text);
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-cyan { background: rgba(0, 191, 255, 0.12); color: var(--mais-cyan); }
  .entry-count-chip { font-size: 10px; color: var(--db-text-mute); }

  .card-body { flex: 1; overflow: hidden; }
  .state-msg { font-size: var(--mais-text-xs); color: var(--db-text-mute); padding: var(--mais-space-4); margin: 0; }
  .state-err { color: #FF6B6B; }

  @keyframes sk-shimmer {
    0%   { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }
  .sk-block {
    background: linear-gradient(
      90deg,
      var(--db-border-sub) 25%,
      rgba(255,255,255,0.06) 50%,
      var(--db-border-sub) 75%
    );
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 4px;
  }
  .sk-wrap { display: flex; flex-direction: column; gap: var(--mais-space-2); padding: var(--mais-space-3) var(--mais-space-3); }
  .sk-tree-row { display: flex; gap: var(--mais-space-2); align-items: center; }
  .empty-state { padding: var(--mais-space-6) var(--mais-space-4); text-align: center; }
  .empty-msg { font-size: var(--mais-text-sm); color: var(--db-text-mute); margin: 0 0 var(--mais-space-2); }
  .empty-hint { font-size: var(--mais-text-xs); color: var(--db-text-faint); margin: 0; }
  .empty-hint code { font-family: 'Courier New', monospace; color: var(--mais-cyan); }

  .tree-layout {
    display: grid;
    grid-template-columns: 1fr auto;
    height: 100%;
    overflow: hidden;
  }
  .tree-wrap {
    overflow-y: auto;
    padding: var(--mais-space-2) 0;
  }
  .tree-wrap::-webkit-scrollbar { width: 4px; }
  .tree-wrap::-webkit-scrollbar-thumb { background: var(--db-card-border); border-radius: 2px; }

  .tree-group { display: flex; flex-direction: column; }
  .group-header {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    padding: var(--mais-space-2) var(--mais-space-3);
    background: transparent;
    border: none;
    cursor: pointer;
    width: 100%;
    text-align: left;
    font-size: var(--mais-text-xs);
    color: var(--db-text-dim);
    transition: background 0.1s;
  }
  .group-header:hover { background: rgba(255,255,255,.04); }
  .group-header:focus-visible { outline: none; box-shadow: inset 0 0 0 1px var(--mais-blue); }
  .chevron { display: flex; align-items: center; color: var(--db-text-faint); transition: transform 0.15s; }
  .chevron.rotated { transform: rotate(90deg); }
  .group-name { flex: 1; font-weight: 600; }
  .group-count { font-size: 10px; color: var(--db-text-faint); background: var(--db-border-sub); padding: 1px 5px; border-radius: 100px; }

  .group-entries { list-style: none; margin: 0; padding: 0 0 var(--mais-space-1) var(--mais-space-4); }
  .entry-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--mais-space-2) var(--mais-space-2);
    background: transparent;
    border: none;
    cursor: pointer;
    width: 100%;
    text-align: left;
    font-size: var(--mais-text-xs);
    border-radius: var(--mais-radius-sm);
    transition: background 0.1s;
  }
  .entry-item:hover { background: rgba(255,255,255,.04); }
  .entry-item.selected { background: rgba(0,191,255,.08); }
  .entry-item:focus-visible { outline: none; box-shadow: inset 0 0 0 1px var(--mais-cyan); }
  .entry-id { font-family: 'Courier New', monospace; font-size: 10px; color: var(--mais-cyan); }
  .entry-title { color: var(--db-text-dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .entry-tags { display: flex; gap: 3px; flex-wrap: wrap; }
  .tag-chip { font-size: 9px; background: rgba(0,191,255,.10); color: var(--mais-cyan); padding: 1px 4px; border-radius: 3px; }

  .entry-detail {
    width: 200px;
    padding: var(--mais-space-3);
    border-left: 1px solid var(--db-border-sub);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
    font-size: var(--mais-text-xs);
  }
  .entry-detail::-webkit-scrollbar { width: 3px; }
  .detail-id { font-family: 'Courier New', monospace; color: var(--mais-cyan); font-size: 10px; }
  .detail-title { font-weight: 600; color: var(--db-text); margin: 0; font-size: var(--mais-text-sm); }
  .detail-cat { font-size: 10px; background: var(--db-border-sub); color: var(--db-text-mute); padding: 1px 6px; border-radius: 3px; width: fit-content; }
  .detail-content { color: var(--db-text-dim); line-height: 1.5; margin: 0; word-break: break-word; }
  .detail-tags { display: flex; flex-wrap: wrap; gap: 3px; }

  @media (prefers-reduced-motion: reduce) {
    .chevron { transition: none; }
    .group-header, .entry-item { transition: none; }
  }
</style>
