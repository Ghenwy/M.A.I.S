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
  }

  const {
    onSend,
    onStop,
    disabled = false,
    streaming = false,
    submitOnEnter = false,
  }: Props = $props();

  const MAX_HEIGHT_PX = 200;
  const MIN_HEIGHT_PX = 40;

  let value = $state('');
  let textareaEl: HTMLTextAreaElement;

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
      // Shift+Enter always inserts newline — no action needed
    }
  }

  const hintText = $derived(
    submitOnEnter ? 'Enter to send · Shift+Enter for newline' : 'Ctrl+Enter to send',
  );
</script>

<div class="input-bar" role="region" aria-label="Message input">
  <textarea
    class="input-bar-textarea"
    bind:value
    bind:this={textareaEl}
    oninput={handleInput}
    onkeydown={handleKeydown}
    rows="1"
    placeholder="Ask Claude something..."
    aria-label="Message"
    aria-multiline="true"
    disabled={disabled && !streaming}
  ></textarea>

  <div class="input-bar-actions">
    <span class="input-bar-hint" aria-live="polite">{hintText}</span>

    {#if streaming}
      <button
        class="input-bar-stop"
        onclick={onStop}
        aria-label="Stop generation"
        title="Stop generation"
      >
        &#9632; Stop
      </button>
    {:else}
      <button
        class="input-bar-send"
        onclick={submit}
        disabled={!canSend}
        aria-label="Send message"
        title="Send message"
      >
        Send &#8593;
      </button>
    {/if}
  </div>
</div>

<style>
  .input-bar {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 12px 10px;
    border-top: 1px solid var(--os-border);
    background: var(--os-surface);
    flex-shrink: 0;
  }

  .input-bar-textarea {
    width: 100%;
    min-height: 40px;
    max-height: 200px;
    padding: 8px 10px;
    border: 1px solid var(--os-border);
    border-radius: 8px;
    background: var(--os-bg);
    color: var(--os-text);
    font-size: 13px;
    font-family: inherit;
    line-height: 1.5;
    resize: none;
    box-sizing: border-box;
    overflow-y: auto;
    transition: border-color 0.15s;
  }

  .input-bar-textarea:focus {
    outline: none;
    border-color: var(--os-accent);
  }

  .input-bar-textarea:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: -1px;
  }

  .input-bar-textarea:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .input-bar-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .input-bar-hint {
    font-size: 11px;
    color: var(--os-text-secondary, #888);
    flex: 1;
  }

  .input-bar-send,
  .input-bar-stop {
    padding: 5px 14px;
    border-radius: 6px;
    border: none;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.15s, background 0.15s;
    white-space: nowrap;
  }

  .input-bar-send {
    background: var(--os-accent);
    color: var(--os-text-inverse);
  }

  .input-bar-send:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .input-bar-send:not(:disabled):hover {
    opacity: 0.88;
  }

  .input-bar-send:focus-visible,
  .input-bar-stop:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: 2px;
  }

  .input-bar-stop {
    background: var(--os-error);
    color: var(--os-text-inverse);
  }

  .input-bar-stop:hover {
    opacity: 0.88;
  }
</style>
