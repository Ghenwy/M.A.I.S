<script lang="ts">
  import { marked } from 'marked';
  import DOMPurify from 'dompurify';

  interface Props {
    content: string;
  }

  const { content }: Props = $props();

  marked.use({ gfm: true, breaks: true });

  const PURIFY: Parameters<typeof DOMPurify.sanitize>[1] = {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'del', 's', 'u',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'input',
      'blockquote',
      'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
      'code', 'pre',
      'hr',
      'a',
      'img',
      'span', 'div',
      'details', 'summary',
    ],
    ALLOWED_ATTR: ['href', 'title', 'alt', 'src', 'class', 'id', 'type', 'checked', 'disabled'],
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: /^(?:https?|ftp|mailto):/i,
  };

  const html = $derived(
    DOMPurify.sanitize(String(marked.parse(content)), PURIFY),
  );

  let containerEl: HTMLDivElement | undefined = $state();

  // Inject copy buttons on pre elements via $effect
  $effect(() => {
    if (!containerEl) return;

    const preElements = containerEl.querySelectorAll('pre');

    preElements.forEach((pre) => {
      // Guard: skip if button already exists
      if (pre.querySelector('.md-copy-btn')) {
        return;
      }

      const button = document.createElement('button');
      button.className = 'md-copy-btn';
      button.setAttribute('aria-label', 'Copy code');
      button.textContent = 'Copy';

      const preText = pre.textContent || '';
      let copyTimer: ReturnType<typeof setTimeout> | null = null;

      button.onclick = async (event) => {
        event.stopPropagation();
        try {
          await navigator.clipboard.writeText(preText);
          button.textContent = 'Copied!';
          if (copyTimer) clearTimeout(copyTimer);
          copyTimer = setTimeout(() => {
            button.textContent = 'Copy';
            copyTimer = null;
          }, 2000);
        } catch {
          // Clipboard API unavailable: degrade gracefully
        }
      };

      pre.appendChild(button);
    });

    // Cleanup: remove injected buttons on unmount or re-render
    return () => {
      if (containerEl) {
        containerEl.querySelectorAll('.md-copy-btn').forEach((btn) => {
          btn.remove();
        });
      }
    };
  });
</script>

<div class="md-body" bind:this={containerEl}>{@html html}</div>

<style>
  .md-body {
    font-size: 14px;
    line-height: var(--ms-leading-body, 1.65);
    color: var(--ms-text-body, #2a2931);
    overflow-wrap: break-word;
    word-break: break-word;
  }

  .md-body :global(p) {
    margin: 0 0 10px;
  }

  .md-body :global(p:last-child) {
    margin-bottom: 0;
  }

  .md-body :global(h1),
  .md-body :global(h2),
  .md-body :global(h3),
  .md-body :global(h4),
  .md-body :global(h5),
  .md-body :global(h6) {
    margin: 18px 0 8px;
    color: var(--ms-text-title, #16151b);
    font-weight: 700;
    letter-spacing: var(--ms-tracking-tight, -0.02em);
    line-height: 1.28;
  }

  .md-body :global(h1) {
    font-size: 1.2rem;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
  }

  .md-body :global(h2) {
    font-size: 1.08rem;
    padding-bottom: 7px;
    border-bottom: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
  }

  .md-body :global(h3) {
    font-size: 0.98rem;
  }

  .md-body :global(h4),
  .md-body :global(h5),
  .md-body :global(h6) {
    font-size: 0.92rem;
  }

  .md-body :global(h1:first-child),
  .md-body :global(h2:first-child),
  .md-body :global(h3:first-child) {
    margin-top: 0;
  }

  .md-body :global(strong) {
    color: var(--ms-text-title, #16151b);
    font-weight: 700;
  }

  .md-body :global(em) {
    font-style: italic;
  }

  .md-body :global(del),
  .md-body :global(s) {
    color: var(--ms-text-meta, #6e6979);
    text-decoration: line-through;
  }

  .md-body :global(code) {
    display: inline-block;
    padding: 1px 6px;
    border-radius: 6px;
    background: var(--ms-code-bg, #f0ebe4);
    border: 1px solid var(--ms-code-border, rgba(90, 72, 58, 0.18));
    color: var(--ms-accent-warm-deep, #c0440c);
    font-size: 12.5px;
    line-height: 1.4;
  }

  .md-body :global(pre) {
    position: relative;
    margin: 10px 0;
    padding: 14px 16px;
    border-radius: 14px;
    background: var(--ms-code-bg, #f0ebe4);
    border: 1px solid var(--ms-code-border, rgba(90, 72, 58, 0.18));
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
    overflow-x: auto;
    font-size: 12.5px;
    line-height: 1.62;
  }

  .md-body :global(.md-copy-btn) {
    position: absolute;
    top: 8px;
    right: 8px;
    padding: 4px 8px;
    font-size: 11px;
    font-weight: 500;
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.18));
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.7);
    color: var(--ms-text-label, #5c5966);
    cursor: pointer;
    transition: background 0.15s, color 0.15s, border-color 0.15s;
    z-index: 1;
  }

  .md-body :global(.md-copy-btn:hover) {
    background: var(--ms-accent-warm, #f26522);
    color: var(--ms-white, #ffffff);
    border-color: var(--ms-accent-warm, #f26522);
  }

  .md-body :global(.md-copy-btn:focus-visible) {
    outline: 2px solid var(--ms-accent-warm, #f26522);
    outline-offset: 2px;
  }

  .md-body :global(pre code) {
    display: block;
    padding: 0;
    border: none;
    background: none;
    color: var(--ms-code-text, #221f27);
    border-radius: 0;
  }

  .md-body :global(blockquote) {
    margin: 12px 0;
    padding: 10px 14px;
    border-left: 3px solid var(--ms-accent-warm, #f26522);
    border-radius: 0 12px 12px 0;
    background: rgba(242, 101, 34, 0.08);
    color: var(--ms-text-label, #5c5966);
  }

  .md-body :global(blockquote p) {
    margin: 0;
  }

  .md-body :global(ul),
  .md-body :global(ol) {
    margin: 6px 0 10px;
    padding-left: 22px;
  }

  .md-body :global(li) {
    margin: 3px 0;
  }

  .md-body :global(li > p) {
    margin: 0;
  }

  .md-body :global(input[type='checkbox']) {
    margin-right: 6px;
    accent-color: var(--ms-accent-warm, #f26522);
  }

  .md-body :global(table) {
    width: 100%;
    margin: 12px 0;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
    overflow: hidden;
    border-radius: 14px;
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    background: var(--ms-surface-3, #efe9e0);
    box-shadow: inset 0 1px 0 var(--ms-surface-ring, rgba(255, 255, 255, 0.64));
    font-size: 12.5px;
  }

  .md-body :global(thead) {
    background: rgba(255, 255, 255, 0.42);
  }

  .md-body :global(th) {
    padding: 11px 12px;
    text-align: left;
    border-bottom: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--ms-text-label, #5c5966);
    white-space: nowrap;
  }

  .md-body :global(td) {
    padding: 12px;
    border-bottom: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    color: var(--ms-text-body, #2a2931);
    vertical-align: top;
    word-break: normal;
    overflow-wrap: anywhere;
  }

  .md-body :global(tbody tr:last-child td) {
    border-bottom: none;
  }

  .md-body :global(tbody tr:hover td) {
    background: rgba(255, 255, 255, 0.26);
  }

  .md-body :global(hr) {
    margin: 16px 0;
    border: none;
    border-top: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
  }

  .md-body :global(a) {
    color: var(--ms-accent-warm-deep, #c0440c);
    font-weight: 600;
    text-decoration: none;
  }

  .md-body :global(a:hover) {
    text-decoration: underline;
  }

  .md-body :global(details) {
    margin: 12px 0;
    padding: 10px 12px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.32);
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
  }

  .md-body :global(summary) {
    cursor: pointer;
    font-weight: 600;
    color: var(--ms-text-title, #16151b);
  }
</style>
