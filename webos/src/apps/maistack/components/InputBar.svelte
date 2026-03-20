<script lang="ts">
  import CommandAutocomplete from './CommandAutocomplete.svelte';
  import ContextBar from './ContextBar.svelte';

  // InputBar: textarea + send/stop buttons.
  // - Auto-resizes textarea up to MAX_HEIGHT_PX.
  // - Submit on Ctrl/Cmd+Enter, or plain Enter (configurable).
  // - Stop button visible only during streaming.
  // - Send disabled when empty or streaming.

  interface Props {
    onSend: (text: string) => void;
    onStop: () => void;
    onQueue?: (text: string) => boolean;
    queueSize?: number;
    disabled?: boolean;
    streaming?: boolean;
    submitOnEnter?: boolean;
    gitBranch?: string;
    tokenSpeed?: number | null;
    messageCount?: number;
    contextTokens?: number;
    contextLimit?: number;
  }

  const {
    onSend,
    onStop,
    onQueue = undefined,
    queueSize = 0,
    disabled = false,
    streaming = false,
    submitOnEnter = false,
    gitBranch = '',
    tokenSpeed = null,
    messageCount = 0,
    contextTokens = 0,
    contextLimit = 128000,
  }: Props = $props();

  const MAX_HEIGHT_PX = 208;
  const MIN_HEIGHT_PX = 52;

  let value = $state('');
  let textareaEl = $state<HTMLTextAreaElement | undefined>(undefined);
  let isFocused = $state(false);
  let showAutocomplete = $state(false);
  let slashQuery = $state('');
  let autocompleteAnchor = $state({ top: 0, left: 0, bottom: 0, width: 0 });

  const canSend = $derived(value.trim().length > 0 && !streaming && !disabled);
  const canQueue = $derived(value.trim().length > 0 && streaming);

  interface SlashToken {
    query: string;
    start: number;
    end: number;
  }

  function resizeTextarea() {
    if (!textareaEl) return;
    textareaEl.style.height = `${MIN_HEIGHT_PX}px`;
    const newHeight = Math.min(textareaEl.scrollHeight, MAX_HEIGHT_PX);
    textareaEl.style.height = `${newHeight}px`;
  }

  function findActiveSlashToken(text: string, cursor: number): SlashToken | null {
    const textBeforeCursor = text.slice(0, cursor);
    const match = textBeforeCursor.match(/(^|\s)\/([^\s/]*)$/);
    if (!match) return null;

    return {
      query: match[2] ?? '',
      start: cursor - (match[2]?.length ?? 0) - 1,
      end: cursor,
    };
  }

  function updateAutocomplete() {
    if (!textareaEl) {
      showAutocomplete = false;
      return;
    }

    const cursor = textareaEl.selectionStart ?? value.length;
    const token = findActiveSlashToken(value, cursor);

    if (!token) {
      showAutocomplete = false;
      slashQuery = '';
      return;
    }

    slashQuery = token.query;
    showAutocomplete = true;

    const rect = textareaEl.getBoundingClientRect();
    autocompleteAnchor = {
      top: rect.top,
      left: rect.left,
      bottom: rect.bottom,
      width: rect.width,
    };
  }

  function handleInput() {
    resizeTextarea();
    updateAutocomplete();
  }

  function handleCaretChange() {
    updateAutocomplete();
  }

  function handleAutocompleteSelect(command: string) {
    if (!textareaEl) return;

    const cursor = textareaEl.selectionStart ?? value.length;
    const token = findActiveSlashToken(value, cursor);
    if (!token) return;

    value = `${value.slice(0, token.start)}${command} ${value.slice(token.end)}`;
    showAutocomplete = false;
    slashQuery = '';
    resizeTextarea();

    requestAnimationFrame(() => {
      if (!textareaEl) return;
      const nextCursor = token.start + command.length + 1;
      textareaEl.focus();
      textareaEl.setSelectionRange(nextCursor, nextCursor);
    });
  }

  function handleAutocompleteClose() {
    showAutocomplete = false;
    slashQuery = '';
  }

  function submit() {
    const text = value.trim();
    if (!text || streaming || disabled) return;
    value = '';
    showAutocomplete = false;
    slashQuery = '';
    // Reset height after clearing
    if (textareaEl) {
      textareaEl.style.height = `${MIN_HEIGHT_PX}px`;
    }
    onSend(text);
  }

  function queueMessage() {
    const text = value.trim();
    if (!text || !streaming || !onQueue) return;
    const accepted = onQueue(text);
    if (!accepted) return;
    value = '';
    showAutocomplete = false;
    slashQuery = '';
    if (textareaEl) textareaEl.style.height = `${MIN_HEIGHT_PX}px`;
  }

  function handleKeydown(e: KeyboardEvent) {
    const isMod = e.ctrlKey || e.metaKey;

    if (showAutocomplete && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === 'Escape')) {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
      }
      return;
    }

    // Queue during streaming: Ctrl/Cmd+Enter
    if (streaming && isMod && e.key === 'Enter') {
      e.preventDefault();
      queueMessage();
      return;
    }

    if (e.key === 'Enter') {
      if (submitOnEnter && !e.shiftKey) {
        e.preventDefault();
        submit();
      } else if (!submitOnEnter && isMod) {
        e.preventDefault();
        submit();
      }
      // Shift+Enter always inserts newline -- no action needed
    }
  }

  const hintText = $derived(
    submitOnEnter ? 'Enter to send · Shift+Enter for newline' : 'Ctrl+Enter to send',
  );
  const footerHint = $derived(
    streaming ? 'Streaming \u00B7 Ctrl+Enter to queue' : hintText,
  );
</script>

<div class="input-bar" role="region" aria-label="Message input">
  <div
    class="input-bar-card"
    class:input-bar-card--focused={isFocused}
    class:input-bar-card--streaming={streaming}
  >
    <textarea
      class="input-bar-textarea"
      bind:value
      bind:this={textareaEl}
      oninput={handleInput}
      onkeydown={handleKeydown}
      onkeyup={handleCaretChange}
      onclick={handleCaretChange}
      onfocus={() => (isFocused = true)}
      onblur={() => (isFocused = false)}
      rows="1"
      placeholder="Ask MaiStack something..."
      aria-label="Message"
      aria-multiline="true"
      disabled={disabled && !streaming}
    ></textarea>

    <div class="input-bar-footer">
      <div class="input-bar-metrics">
        {#if streaming && tokenSpeed}
          <span class="input-bar-metric input-bar-metric--live">{tokenSpeed}t/s</span>
        {/if}
        {#if messageCount > 0}
          <span class="input-bar-metric">~{messageCount}</span>
        {/if}
        {#if contextTokens > 0 || contextLimit > 0}
          <ContextBar
            tokens={contextTokens}
            limit={contextLimit}
            {gitBranch}
          />
        {:else if gitBranch}
          <span class="input-bar-metric">{gitBranch}</span>
        {/if}
      </div>
      <span class="input-bar-hint" aria-live="polite">{footerHint}</span>
      <div class="input-bar-actions">
        {#if streaming}
          <button
            class="input-bar-action input-bar-action--queue"
            onclick={queueMessage}
            disabled={!canQueue}
            aria-label="Queue message"
            title="Queue message (Ctrl+Enter)"
          >
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" width="11" height="11" aria-hidden="true"><circle cx="6" cy="6" r="5"/><polyline points="6,3 6,6 8.2,7.4"/></svg>
            Queue
            {#if queueSize > 0}
              <span class="input-bar-queue-badge" aria-label="{queueSize} queued">{queueSize}</span>
            {/if}
          </button>
          <button
            class="input-bar-action input-bar-action--stop"
            onclick={onStop}
            aria-label="Stop generation"
            title="Stop generation"
          >
            <svg viewBox="0 0 12 12" fill="currentColor" width="10" height="10" aria-hidden="true"><rect width="12" height="12" rx="2"/></svg>
            Stop
          </button>
        {:else}
          <button
            class="input-bar-action input-bar-action--send"
            onclick={submit}
            disabled={!canSend}
            aria-label="Send message"
            title="Send message (Ctrl+Enter)"
          >
            Send
            <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12" aria-hidden="true"><line x1="7" y1="1" x2="7" y2="13"/><polyline points="3,5 7,1 11,5"/></svg>
          </button>
        {/if}
      </div>
    </div>
  </div>
</div>

{#if showAutocomplete}
  <CommandAutocomplete
    query={slashQuery}
    anchorRect={autocompleteAnchor}
    onSelect={handleAutocompleteSelect}
    onClose={handleAutocompleteClose}
  />
{/if}

<style>
  @import './input-bar.css';
</style>
