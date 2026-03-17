<script lang="ts">
  // InputBar: textarea + send/stop buttons.
  // - Auto-resizes textarea up to MAX_HEIGHT_PX.
  // - Submit on Ctrl/Cmd+Enter, or plain Enter (configurable).
  // - Stop button visible only during streaming.
  // - Send disabled when empty or streaming.

  interface Props {
    onSend: (text: string) => void;
    onStop: () => void;
    disabled?: boolean;
    streaming?: boolean;
    submitOnEnter?: boolean;
    gitBranch?: string;
    tokenSpeed?: number | null;
    messageCount?: number;
  }

  const {
    onSend,
    onStop,
    disabled = false,
    streaming = false,
    submitOnEnter = false,
    gitBranch = '',
    tokenSpeed = null,
    messageCount = 0,
  }: Props = $props();

  const MAX_HEIGHT_PX = 208;
  const MIN_HEIGHT_PX = 52;

  let value = $state('');
  let textareaEl: HTMLTextAreaElement;
  let isFocused = $state(false);

  const canSend = $derived(value.trim().length > 0 && !streaming && !disabled);

  function resizeTextarea() {
    if (!textareaEl) return;
    textareaEl.style.height = `${MIN_HEIGHT_PX}px`;
    const newHeight = Math.min(textareaEl.scrollHeight, MAX_HEIGHT_PX);
    textareaEl.style.height = `${newHeight}px`;
  }

  function handleInput() {
    resizeTextarea();
  }

  function submit() {
    const text = value.trim();
    if (!text || streaming || disabled) return;
    value = '';
    // Reset height after clearing
    if (textareaEl) {
      textareaEl.style.height = `${MIN_HEIGHT_PX}px`;
    }
    onSend(text);
  }

  function handleKeydown(e: KeyboardEvent) {
    const isMod = e.ctrlKey || e.metaKey;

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
    streaming ? 'Streaming response · Stop to interrupt' : hintText,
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
        {#if gitBranch}
          <span class="input-bar-metric">{gitBranch}</span>
        {/if}
      </div>
      <span class="input-bar-hint" aria-live="polite">{footerHint}</span>
      <div class="input-bar-actions">
        {#if streaming}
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

<style>
  .input-bar {
    padding: 14px 16px 16px;
    background: transparent;
    border-top: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    flex-shrink: 0;
  }

  .input-bar-card {
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.26), transparent 34%),
      var(--ms-glass-input, rgba(255, 255, 255, 0.94));
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    border-radius: 18px;
    box-shadow:
      var(--ms-shadow-2),
      inset 0 1px 0 rgba(255, 255, 255, 0.26);
    transition:
      border-color var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      box-shadow var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      background var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease);
    overflow: hidden;
  }

  .input-bar-card--focused {
    border-color: rgba(242, 101, 34, 0.26);
    box-shadow:
      0 0 0 4px rgba(242, 101, 34, 0.10),
      var(--ms-shadow-2),
      inset 0 1px 0 rgba(255, 255, 255, 0.26);
  }

  .input-bar-card--streaming {
    border-color: rgba(242, 101, 34, 0.22);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.22), transparent 34%),
      color-mix(in srgb, var(--ms-glass-input, rgba(255, 255, 255, 0.94)) 88%, rgba(242, 101, 34, 0.08));
  }

  .input-bar-textarea {
    width: 100%;
    min-height: 52px;
    max-height: 196px;
    padding: 16px 16px 12px;
    border: none;
    background: transparent;
    color: var(--ms-text-body, #2a2931);
    font-size: 14px;
    font-family: inherit;
    line-height: var(--ms-leading-body, 1.65);
    resize: none;
    box-sizing: border-box;
    overflow-y: auto;
    outline: none;
  }

  .input-bar-textarea::placeholder {
    color: var(--ms-text-meta, #8c8896);
  }

  .input-bar-textarea:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .input-bar-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 7px 12px 8px;
    border-top: 1px solid rgba(90, 72, 58, 0.10);
    background: rgba(255, 255, 255, 0.18);
  }

  .input-bar-hint {
    font-size: 10.5px;
    color: var(--ms-text-meta, #8c8896);
    letter-spacing: 0.01em;
  }

  .input-bar-metrics {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 10.5px;
    color: var(--ms-text-meta, #8c8896);
  }

  .input-bar-metric {
    font-family: var(--ms-font-mono, 'SF Mono', Monaco, 'Cascadia Code', monospace);
    white-space: nowrap;
    padding: 2px 6px;
    background: rgba(90, 72, 58, 0.06);
    border-radius: 4px;
  }

  .input-bar-metric--live {
    color: var(--ms-orange, #F26522);
    font-weight: 600;
  }

  .input-bar-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .input-bar-action {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 96px;
    min-height: 32px;
    padding: 6px 14px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition:
      box-shadow var(--ms-transition),
      transform var(--ms-transition),
      opacity var(--ms-transition),
      border-color var(--ms-transition),
      background var(--ms-transition),
      color var(--ms-transition);
    white-space: nowrap;
  }

  .input-bar-action--send {
    background: var(--ms-orange-gradient, linear-gradient(135deg, #F26522, #C2410C));
    color: #fff;
    border: none;
    box-shadow:
      0 14px 24px rgba(242, 101, 34, 0.20),
      inset 0 1px 0 rgba(255, 255, 255, 0.16);
  }

  .input-bar-action--send:not(:disabled):hover {
    box-shadow: 0 18px 28px rgba(242, 101, 34, 0.24);
    transform: translateY(-1px);
  }

  .input-bar-action--send:not(:disabled):active,
  .input-bar-action--stop:active {
    transform: translateY(0);
  }

  .input-bar-action--send:disabled {
    opacity: 0.38;
    cursor: not-allowed;
    box-shadow: none;
    background: rgba(126, 115, 103, 0.22);
    color: var(--ms-text-meta, #8c8896);
  }

  .input-bar-action--stop {
    background: rgba(217, 54, 54, 0.08);
    color: var(--ms-danger, #d93636);
    border: 1px solid rgba(217, 54, 54, 0.18);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
  }

  .input-bar-action--stop:hover {
    background: rgba(217, 54, 54, 0.12);
    box-shadow: 0 10px 18px rgba(217, 54, 54, 0.12);
    transform: translateY(-1px);
  }

  .input-bar-action:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: 2px;
  }

  @media (max-width: 920px) {
    .input-bar {
      padding: 12px 14px 14px;
    }

    .input-bar-footer {
      flex-direction: column;
      align-items: stretch;
    }

    .input-bar-actions {
      justify-content: flex-end;
    }
  }
</style>
