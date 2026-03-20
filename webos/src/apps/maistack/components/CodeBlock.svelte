<script lang="ts">
  // CodeBlock: renders a fenced code block with language label and copy-to-clipboard.
  // Syntax highlighting is done with a lightweight token-based approach (no external dep).
  // DOMPurify is not needed here because we use textContent / createElement, never innerHTML.

  interface Props {
    code: string;
    language?: string;
  }

  const { code, language = '' }: Props = $props();

  let copied = $state(false);
  let copyTimer: ReturnType<typeof setTimeout> | null = null;

  const displayLang = $derived(language.trim() || 'text');

  // Highlight tokens: returns an array of {text, cls} segments.
  // Minimal tokeniser covering keywords, strings, comments, numbers.
  function tokenise(src: string, lang: string): Array<{ text: string; cls: string }> {
    // Only apply keyword colouring for known langs; fall through for plain text.
    const langLower = lang.toLowerCase();
    const isCode = ['js', 'ts', 'typescript', 'javascript', 'jsx', 'tsx', 'python', 'py',
      'bash', 'sh', 'css', 'html', 'json', 'yaml', 'yml', 'rust', 'go', 'java', 'c', 'cpp'].includes(langLower);
    if (!isCode) return [{ text: src, cls: '' }];

    const tokens: Array<{ text: string; cls: string }> = [];
    // Simple regex-based pass — not full AST, good enough for visual diff.
    const pattern = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b(?:const|let|var|function|class|return|if|else|for|while|import|export|from|default|async|await|new|typeof|instanceof|extends|implements|interface|type|enum|void|null|undefined|true|false|def|pass|yield|lambda|in|is|not|and|or|try|except|finally|raise|with|as|del|global|nonlocal|fn|pub|use|mod|mut|struct|impl|trait|match|Some|None|Ok|Err|func|package|var|chan|map|go|defer|select|break|continue|switch|case)\b)|(\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)/g;

    let lastIndex = 0;

    for (const match of src.matchAll(pattern)) {
      const idx = match.index ?? 0;
      if (idx > lastIndex) {
        tokens.push({ text: src.slice(lastIndex, idx), cls: '' });
      }
      const full = match[0];
      if (full.startsWith('//') || full.startsWith('/*') || full.startsWith('#')) {
        tokens.push({ text: full, cls: 'tok-comment' });
      } else if (match[1] !== undefined) {
        tokens.push({ text: full, cls: 'tok-string' });
      } else if (match[2] !== undefined) {
        tokens.push({ text: full, cls: 'tok-keyword' });
      } else if (match[3] !== undefined) {
        tokens.push({ text: full, cls: 'tok-number' });
      } else {
        tokens.push({ text: full, cls: '' });
      }
      lastIndex = idx + full.length;
    }

    if (lastIndex < src.length) {
      tokens.push({ text: src.slice(lastIndex), cls: '' });
    }
    return tokens;
  }

  const tokens = $derived(tokenise(code, displayLang));

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copied = false;
        copyTimer = null;
      }, 2000);
    } catch {
      // Clipboard API unavailable or denied: feature degrades gracefully
    }
  }

  import { onDestroy } from 'svelte';
  onDestroy(() => {
    if (copyTimer) clearTimeout(copyTimer);
  });
</script>

<div class="code-block" role="region" aria-label="Code block: {displayLang}">
  <div class="code-block-header">
    <span class="code-block-lang">{displayLang}</span>
    <button
      class="code-block-copy"
      onclick={handleCopy}
      aria-label={copied ? 'Copied!' : 'Copy code'}
      title={copied ? 'Copied!' : 'Copy code'}
    >
      {#if copied}
        Copied!
      {:else}
        Copy
      {/if}
    </button>
  </div>
  <pre
    class="code-block-pre"
    tabindex="0"
    role="region"
    aria-label="Code content"
  ><code class="code-block-code">{#each tokens as token (token.text + token.cls)}{#if token.cls}<span class={token.cls}>{token.text}</span>{:else}{token.text}{/if}{/each}</code></pre>
</div>

<style>
  .code-block {
    border-radius: 6px;
    border: 1px solid var(--os-border);
    overflow: hidden;
    font-size: 12px;
    margin: 4px 0;
  }

  .code-block-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 10px;
    background: var(--os-surface);
    border-bottom: 1px solid var(--os-border);
  }

  .code-block-lang {
    font-size: 11px;
    color: var(--os-text-secondary, #888);
    font-family: monospace;
    text-transform: lowercase;
  }

  .code-block-copy {
    padding: 2px 8px;
    font-size: 11px;
    border: 1px solid var(--os-border);
    border-radius: 4px;
    background: var(--os-surface-sunken, rgba(0, 0, 0, 0.1));
    color: var(--os-text-secondary, #888);
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }

  .code-block-copy:hover {
    background: var(--os-accent);
    color: var(--os-text-inverse);
    border-color: var(--os-accent);
  }

  .code-block-copy:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: 1px;
  }

  .code-block-pre {
    margin: 0;
    padding: 12px 14px;
    overflow-x: auto;
    background: var(--os-bg);
    font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace;
    font-size: 12px;
    line-height: 1.6;
    white-space: pre;
    tab-size: 2;
  }

  .code-block-pre:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: -2px;
  }

  .code-block-code {
    display: block;
  }

  /* Syntax tokens — colors driven by --ms-tok-* CSS vars set by SyntaxThemes.ts.
     Fallback values match MAIS Warm theme so rendering is correct before any
     syntax theme is explicitly applied. */
  :global(.tok-keyword) { color: var(--ms-tok-keyword, #c678dd); font-weight: 600; }
  :global(.tok-string) { color: var(--ms-tok-string, #98c379); }
  :global(.tok-number) { color: var(--ms-tok-number, #d19a66); }
  :global(.tok-comment) { color: var(--ms-tok-comment, #5c6370); font-style: italic; }
</style>
