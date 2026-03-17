<script lang="ts">
  interface Props {
    commitMessage: string;
    onCommitMessageChange: (msg: string) => void;
    onCommit: () => void;
    opLoading: boolean;
  }

  let { commitMessage, onCommitMessageChange, onCommit, opLoading }: Props = $props();
</script>

<div class="git-commit-panel">
  <textarea
    class="git-commit-input"
    value={commitMessage}
    oninput={(e) => onCommitMessageChange(e.currentTarget.value)}
    placeholder="Commit message..."
    rows={2}
    aria-label="Commit message"
  ></textarea>
  <button
    class="git-btn git-btn--primary git-btn--commit"
    onclick={onCommit}
    disabled={opLoading || !commitMessage.trim()}
    aria-label="Commit"
  >Commit</button>
</div>
