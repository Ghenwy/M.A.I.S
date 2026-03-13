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
</script>

<div class="input-bar" role="region" aria-label="Message input">
  <div class="input-bar-card" class:input-bar-card--focused={isFocused}>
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

    <div class="input-bar-row">
      <span class="input-bar-hint" aria-live="polite">{hintText}</span>
      <div class="input-bar-actions">
        {#if streaming}
          <button
            class="input-bar-stop"
            onclick={onStop}
            aria-label="Stop generation"
            title="Stop generation"
          >
            <svg viewBox="0 0 12 12" fill="currentColor" width="10" height="10" aria-hidden="true"><rect width="12" height="12" rx="2"/></svg>
            Stop
          </button>
        {:else}
          <button
            class="input-bar-send"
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
    padding: 10px 14px 12px;
    background: var(--ms-bg, #F9FAFB);
    border-top: 1px solid var(--ms-border, #E4E4E7);
    flex-shrink: 0;
  }

  .input-bar-card {
    background: var(--ms-surface, #fff);
    border: 1.5px solid var(--ms-border, #E4E4E7);
    border-radius: 12px;
    box-shadow: var(--ms-shadow-input, 0 2px 12px rgba(0,0,0,0.06));
    transition: border-color 0.15s, box-shadow 0.15s;
    overflow: hidden;
  }

  .input-bar-card--focused {
    border-color: var(--ms-orange, #F26522);
    box-shadow: var(--ms-shadow-input, 0 2px 12px rgba(0,0,0,0.06)), 0 0 0 3px rgba(242, 101, 34, 0.10);
  }

  .input-bar-textarea {
    width: 100%;
    min-height: 40px;
    max-height: 180px;
    padding: 10px 14px 4px;
    border: none;
    background: transparent;
    color: var(--ms-text, #18181B);
    font-size: 13px;
    font-family: inherit;
    line-height: 1.55;
    resize: none;
    box-sizing: border-box;
    overflow-y: auto;
    outline: none;
  }

  .input-bar-textarea::placeholder {
    color: var(--ms-text-tertiary, #A1A1AA);
  }

  .input-bar-textarea:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .input-bar-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px 8px;
    gap: 8px;
  }

  .input-bar-hint {
    font-size: 11px;
    color: var(--ms-text-tertiary, #A1A1AA);
  }

  .input-bar-actions {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .input-bar-send {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 5px 12px;
    background: var(--ms-orange-gradient, linear-gradient(135deg, #F26522, #C2410C));
    color: #fff;
    border: none;
    border-radius: 7px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(242, 101, 34, 0.30);
    transition: box-shadow 0.15s, transform 0.15s, opacity 0.15s;
    white-space: nowrap;
  }

  .input-bar-send:not(:disabled):hover {
    box-shadow: 0 3px 10px rgba(242, 101, 34, 0.40);
    transform: translateY(-1px);
  }

  .input-bar-send:not(:disabled):active {
    transform: translateY(0);
  }

  .input-bar-send:disabled {
    opacity: 0.38;
    cursor: not-allowed;
    box-shadow: none;
    background: #D4D4D8;
  }

  .input-bar-stop {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 5px 12px;
    background: #FEF2F2;
    color: #DC2626;
    border: 1px solid #FECACA;
    border-radius: 7px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s, box-shadow 0.15s;
  }

  .input-bar-stop:hover {
    background: #FEE2E2;
    box-shadow: 0 2px 6px rgba(220, 38, 38, 0.15);
  }

  .input-bar-send:focus-visible,
  .input-bar-stop:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: 2px;
  }
</style>
