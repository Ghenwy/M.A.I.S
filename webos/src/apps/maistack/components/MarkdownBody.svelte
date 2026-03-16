<script lang="ts">
  // MarkdownBody: renders Markdown as styled HTML for assistant messages.
  // marked → parse to HTML  |  DOMPurify → sanitize XSS  |  {@html} → render.
  // SECURITY: NEVER skip DOMPurify. Allowlist covers all standard Markdown output.

  import { marked } from 'marked';
  import DOMPurify from 'dompurify';

  interface Props {
    content: string;
  }

  const { content }: Props = $props();

  // GFM (GitHub Flavored Markdown): tables, strikethrough, task lists, autolinks.
  // breaks: true → \n inside paragraphs becomes <br>.
  marked.use({ gfm: true, breaks: true });

  // DOMPurify allowlist — all elements produced by standard Markdown.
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
    ],
    ALLOWED_ATTR: ['href', 'title', 'alt', 'src', 'class', 'id', 'type', 'checked', 'disabled'],
    ALLOW_DATA_ATTR: false,
    // Prevent javascript: URLs in href/src
    ALLOWED_URI_REGEXP: /^(?:https?|ftp|mailto):/i,
  };

  const html = $derived(
    DOMPurify.sanitize(String(marked.parse(content)), PURIFY)
  );
</script>

<div class="md-body">{@html html}</div>

<style>
  .md-body {
    font-size: 13px;
    line-height: 1.65;
    color: var(--ms-text, #18181B);
    overflow-wrap: break-word;
    word-break: break-word;
  }

  /* ── Paragraphs ─────────────────────────────────────────── */
  .md-body :global(p) {
    margin: 0 0 8px;
  }
  .md-body :global(p:last-child) {
    margin-bottom: 0;
  }

  /* ── Headings ───────────────────────────────────────────── */
  .md-body :global(h1),
  .md-body :global(h2),
  .md-body :global(h3),
  .md-body :global(h4),
  .md-body :global(h5),
  .md-body :global(h6) {
    font-weight: 600;
    line-height: 1.3;
    margin: 14px 0 5px;
    color: var(--ms-text, #18181B);
  }
  .md-body :global(h1) { font-size: 17px; border-bottom: 1px solid var(--ms-border, #E4E4E7); padding-bottom: 5px; }
  .md-body :global(h2) { font-size: 15px; border-bottom: 1px solid var(--ms-border, #E4E4E7); padding-bottom: 4px; }
  .md-body :global(h3) { font-size: 14px; }
  .md-body :global(h4),
  .md-body :global(h5),
  .md-body :global(h6) { font-size: 13px; }
  .md-body :global(h1:first-child),
  .md-body :global(h2:first-child),
  .md-body :global(h3:first-child) { margin-top: 0; }

  /* ── Bold / Italic / Strike ─────────────────────────────── */
  .md-body :global(strong) { font-weight: 600; }
  .md-body :global(em)     { font-style: italic; }
  .md-body :global(del),
  .md-body :global(s)      { text-decoration: line-through; color: var(--ms-text-secondary, #71717A); }

  /* ── Inline code ────────────────────────────────────────── */
  .md-body :global(code) {
    background: var(--ms-code-bg, #F4F4F5);
    border: 1px solid var(--ms-code-border, #D4D4D8);
    color: var(--ms-orange-dark, #C2410C);
    padding: 1px 5px;
    border-radius: 4px;
    font-family: var(--ms-font-mono, monospace);
    font-size: 12px;
  }

  /* ── Code blocks (pre > code from marked) ───────────────── */
  .md-body :global(pre) {
    background: var(--ms-code-bg, #F4F4F5);
    border: 1px solid var(--ms-code-border, #D4D4D8);
    border-radius: 6px;
    padding: 12px 14px;
    overflow-x: auto;
    font-family: var(--ms-font-mono, monospace);
    font-size: 12px;
    line-height: 1.6;
    margin: 6px 0;
  }
  .md-body :global(pre code) {
    background: none;
    border: none;
    padding: 0;
    color: var(--ms-text, #18181B);
    font-size: inherit;
    border-radius: 0;
  }

  /* ── Blockquote ─────────────────────────────────────────── */
  .md-body :global(blockquote) {
    border-left: 3px solid var(--ms-orange, #F26522);
    background: var(--ms-orange-dim, rgba(242, 101, 34, 0.06));
    margin: 8px 0;
    padding: 6px 12px;
    border-radius: 0 4px 4px 0;
    color: var(--ms-text-secondary, #71717A);
    font-style: italic;
  }
  .md-body :global(blockquote p) { margin: 0; }

  /* ── Lists ──────────────────────────────────────────────── */
  .md-body :global(ul),
  .md-body :global(ol) {
    padding-left: 22px;
    margin: 4px 0 8px;
  }
  .md-body :global(li) {
    margin: 2px 0;
    line-height: 1.6;
  }
  .md-body :global(li > p) { margin: 0; }

  /* Task list checkboxes */
  .md-body :global(input[type="checkbox"]) {
    margin-right: 5px;
    accent-color: var(--ms-orange, #F26522);
  }

  /* ── Tables ─────────────────────────────────────────────── */
  .md-body :global(table) {
    border-collapse: collapse;
    width: 100%;
    font-size: 12.5px;
    margin: 8px 0;
    border: 1px solid var(--ms-border, #E4E4E7);
    border-radius: 6px;
    overflow: hidden;
  }
  .md-body :global(thead) {
    background: var(--ms-surface-alt, #F4F4F5);
  }
  .md-body :global(th) {
    font-weight: 600;
    padding: 8px 12px;
    text-align: left;
    border-bottom: 2px solid var(--ms-border, #E4E4E7);
    white-space: nowrap;
    color: var(--ms-text, #18181B);
  }
  .md-body :global(td) {
    padding: 7px 12px;
    border-bottom: 1px solid var(--ms-border, #E4E4E7);
    vertical-align: top;
  }
  .md-body :global(tr:last-child td) {
    border-bottom: none;
  }
  .md-body :global(tbody tr:hover td) {
    background: var(--ms-surface-hover, #F0F0F1);
    transition: background 0.1s;
  }

  /* ── HR ─────────────────────────────────────────────────── */
  .md-body :global(hr) {
    border: none;
    border-top: 1px solid var(--ms-border, #E4E4E7);
    margin: 12px 0;
  }

  /* ── Links ──────────────────────────────────────────────── */
  .md-body :global(a) {
    color: var(--ms-orange, #F26522);
    text-decoration: none;
    font-weight: 500;
  }
  .md-body :global(a:hover) {
    text-decoration: underline;
  }
</style>
