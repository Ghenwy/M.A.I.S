<script lang="ts">
  import { onMount } from 'svelte';
  import type { VirtualFileSystem } from '../../vfs/types';
  import type { EventBus } from '../../ipc/types';
  import CommandInterpreter from './CommandInterpreter';
  import TerminalHistory from './TerminalHistory';

  interface Props {
    vfs: VirtualFileSystem;
    bus: EventBus;
  }

  let { vfs, bus: _bus }: Props = $props();

  let outputLines: string[] = $state([]);
  let inputValue: string = $state('');
  let currentPath: string = $state('/home');
  let isProcessing: boolean = $state(false);

  const interpreter = new CommandInterpreter(vfs);
  const history = new TerminalHistory();

  let scrollContainer: HTMLDivElement;

  function scrollToBottom() {
    if (scrollContainer) {
      scrollContainer.scrollTop = scrollContainer.scrollHeight;
    }
  }

  async function handleCommand() {
    if (!inputValue.trim()) return;

    const command = inputValue.trim();
    outputLines.push(`${currentPath}$ ${command}`);
    isProcessing = true;

    try {
      const result = await interpreter.execute(command, currentPath);
      if (result.output === '__CLEAR__') {
        outputLines = [];
      } else {
        outputLines.push(result.output);
      }
      if (result.newPath) {
        currentPath = result.newPath;
      }
    } catch (error) {
      outputLines.push(`error: ${error instanceof Error ? error.message : String(error)}`);
    }

    history.add(command);
    inputValue = '';
    isProcessing = false;
    scrollToBottom();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCommand();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = history.previous();
      if (prev) inputValue = prev;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = history.next();
      inputValue = next || '';
    }
  }

  onMount(() => {
    outputLines.push('MAIS WebOS Terminal');
    outputLines.push('Type "help" for available commands');
    scrollToBottom();
  });
</script>

<div class="terminal-container">
  <div class="terminal-output" bind:this={scrollContainer}>
    {#each outputLines as line (outputLines.indexOf(line))}
      <div class="terminal-line">{line}</div>
    {/each}
  </div>

  <div class="terminal-input-area">
    <div class="terminal-prompt">
      <span class="path">{currentPath}$</span>
      <input
        type="text"
        class="terminal-input"
        bind:value={inputValue}
        onkeydown={handleKeydown}
        disabled={isProcessing}
        placeholder="Enter command..."
        autocomplete="off"
      />
    </div>
  </div>
</div>

<style>
  .terminal-container {
    display: flex;
    flex-direction: column;
    height: 100%;
    background-color: var(--os-surface-base);
    color: var(--os-text-primary);
    font-family: var(--os-font-mono);
    font-size: var(--os-text-md);
    line-height: var(--os-leading-mono);
  }

  .terminal-output {
    flex: 1;
    overflow-y: auto;
    padding: var(--os-space-4);
    background-color: rgba(11, 11, 45, 0.98);
    border-bottom: 1px solid var(--os-border-subtle);
  }

  .terminal-line {
    margin: 0;
    padding: 2px 0;
    white-space: pre-wrap;
    word-wrap: break-word;
    color: #00ff00;
  }

  .terminal-input-area {
    padding: var(--os-space-4);
    background-color: rgba(11, 11, 45, 0.98);
  }

  .terminal-prompt {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
  }

  .path {
    color: #00ff00;
    white-space: nowrap;
    font-weight: var(--os-weight-semibold);
  }

  .terminal-input {
    flex: 1;
    background: transparent;
    border: none;
    color: #00ff00;
    font-family: var(--os-font-mono);
    font-size: var(--os-text-md);
    outline: none;
    padding: 0;
    margin: 0;
  }

  .terminal-input::placeholder {
    color: rgba(0, 255, 0, 0.5);
  }

  .terminal-input:disabled {
    opacity: 0.7;
  }

  :global(.dark) .terminal-output,
  :global(.dark) .terminal-input-area {
    background-color: rgba(11, 11, 45, 0.98);
  }
</style>
