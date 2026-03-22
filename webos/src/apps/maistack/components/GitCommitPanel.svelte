<script lang="ts">
  interface Props {
    message: string;
    onCommit: () => void;
    onMessageChange: (msg: string) => void;
    opLoading: boolean;
  }
  const { message, onCommit, onMessageChange, opLoading }: Props = $props();

  let localMessage = $state(message);
  $effect(() => { localMessage = message; });

  function handleSubmit(e: Event) {
    e.preventDefault();
    onCommit();
  }

  function handleInput(e: Event) {
    const target = e.currentTarget as HTMLTextAreaElement;
    localMessage = target.value;
    onMessageChange(target.value);
  }
</script>

<div class="git-commit-panel">
  <form onsubmit={handleSubmit}>
    <textarea
      class="git-commit-input"
      bind:value={localMessage}
      oninput={handleInput}
      placeholder="Commit message..."
      rows={2}
      aria-label="Commit message"
    ></textarea>
    <button
      class="git-btn git-btn--primary git-btn--commit"
      type="submit"
      disabled={opLoading || !localMessage.trim()}
      aria-label="Commit"
    >Commit</button>
  </form>
</div>

<style>
  .git-commit-panel {
    display: flex;
    gap: 6px;
    padding: 8px 10px;
    border-top: 1px solid var(--ms-glass-border, rgba(255,255,255,0.6));
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    background: var(--ms-glass-input, rgba(255,255,255,0.88));
    box-shadow: 0 -2px 12px rgba(0,0,0,0.05);
    flex-shrink: 0;
    align-items: flex-end;
  }

  .git-commit-panel form {
    display: flex;
    gap: 6px;
    width: 100%;
    align-items: flex-end;
  }

  .git-commit-input {
    flex: 1;
    padding: 8px 12px;
    background: rgba(255,255,255,0.85);
    border: 1px solid var(--ms-border);
    border-radius: 8px;
    color: var(--ms-text);
    font-size: 12px;
    font-family: var(--ms-font-ui);
    resize: none;
    outline: none;
    transition: border-color var(--ms-transition), box-shadow var(--ms-transition);
    line-height: 1.4;
    min-width: 0;
  }

  .git-commit-input:focus {
    border-color: var(--ms-orange);
    box-shadow: 0 0 0 3px var(--ms-orange-dim);
  }

  .git-btn {
    padding: 4px 10px;
    background: var(--ms-surface);
    border: 1px solid var(--ms-border);
    border-radius: 4px;
    color: var(--ms-text);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: var(--ms-neuro-subtle);
    transition: box-shadow var(--ms-transition), transform var(--ms-transition), opacity var(--ms-transition);
    white-space: nowrap;
  }

  .git-btn:hover {
    box-shadow: var(--ms-neuro-raised);
    transform: translateY(-1px);
  }

  .git-btn:active {
    box-shadow: var(--ms-neuro-pressed);
    transform: translateY(0);
  }

  .git-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; box-shadow: none; }
  .git-btn:focus-visible { outline: 2px solid var(--ms-orange); outline-offset: 1px; }

  .git-btn--primary {
    background: var(--ms-orange-gradient);
    color: #fff;
    border: none;
    box-shadow: 3px 3px 8px rgba(194,65,12,0.3), -1px -1px 4px rgba(255,130,50,0.2);
  }

  .git-btn--primary:hover {
    transform: translateY(-1px);
    box-shadow: 4px 4px 12px rgba(194,65,12,0.4), -1px -1px 4px rgba(255,130,50,0.25);
    opacity: 1;
  }

  .git-btn--primary:active {
    transform: translateY(0);
    box-shadow: var(--ms-neuro-pressed);
  }

  .git-btn--commit { align-self: flex-end; height: 32px; }
</style>
