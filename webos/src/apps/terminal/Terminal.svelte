<script lang="ts">
  import { onMount, tick } from 'svelte';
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

  // Ctrl+R reverse search state
  let isReverseSearch: boolean = $state(false);
  let reverseQuery: string = $state('');

  const ALL_COMMANDS = [
    'help', 'pwd', 'ls', 'dir', 'cat', 'echo', 'mkdir', 'cd', 'rm', 'clear',
    'stat', 'touch', 'tree', 'rmdir', 'cp', 'mv', 'head', 'tail', 'history',
    'env', 'export', 'grep', 'wc', 'ps', 'exit',
  ];

  let interpreter: CommandInterpreter;
  const historyObj = new TerminalHistory();
  let historyArray: string[] = [];

  let scrollContainer: HTMLDivElement;

  async function scrollToBottom() {
    await tick();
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

    historyObj.add(command);
    historyArray.push(command);
    inputValue = '';
    isProcessing = false;
    isReverseSearch = false;
    reverseQuery = '';
    await scrollToBottom();
  }

  async function handleTabCompletion() {
    const partial = inputValue;
    if (!partial) return;

    const matches = ALL_COMMANDS.filter(c => c.startsWith(partial));

    if (matches.length === 1) {
      inputValue = matches[0] + ' ';
    } else if (matches.length > 1) {
      outputLines.push(`${currentPath}$ ${partial}`);
      outputLines.push(matches.join('  '));
      await scrollToBottom();
    }
  }

  async function handleKeydown(e: KeyboardEvent) {
    // Ctrl+R reverse search toggle
    if (e.ctrlKey && e.key === 'r') {
      e.preventDefault();
      isReverseSearch = true;
      reverseQuery = '';
      outputLines.push('(reverse-i-search): ');
      await scrollToBottom();
      return;
    }

    if (isReverseSearch) {
      if (e.key === 'Enter') {
        e.preventDefault();
        // Execute matched command if any
        const match = historyArray.slice().reverse().find(h => h.includes(reverseQuery));
        if (match) {
          inputValue = match;
        }
        isReverseSearch = false;
        reverseQuery = '';
        if (inputValue) {
          handleCommand();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        isReverseSearch = false;
        reverseQuery = '';
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        reverseQuery = reverseQuery.slice(0, -1);
        const match = historyArray.slice().reverse().find(h => h.includes(reverseQuery));
        inputValue = match || '';
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        reverseQuery += e.key;
        const match = historyArray.slice().reverse().find(h => h.includes(reverseQuery));
        inputValue = match || '';
        return;
      }

      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      handleTabCompletion();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleCommand();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = historyObj.previous();
      if (prev) inputValue = prev;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = historyObj.next();
      inputValue = next || '';
    }
  }

  onMount(async () => {
    interpreter = new CommandInterpreter(vfs);
    interpreter.setHistory(historyArray);

    // Fetch real system info for home directory and user
    try {
      const res = await fetch('/api/system/info');
      const json = await res.json();
      if (json.ok && json.data) {
        const info = json.data;
        interpreter.setSystemInfo({
          user: info.user,
          homeDir: info.homeDir,
          hostname: info.hostname,
        });
        currentPath = info.homeDir || '/home';
        outputLines.push(`MAIS WebOS Terminal — ${info.user}@${info.hostname}`);
      } else {
        outputLines.push('MAIS WebOS Terminal');
      }
    } catch {
      outputLines.push('MAIS WebOS Terminal');
    }

    outputLines.push('Type "help" for available commands');
    await scrollToBottom();
  });
</script>

<div class="terminal-container">
  <div class="terminal-output" bind:this={scrollContainer}>
    {#each outputLines as line, i (i)}
      <div class="terminal-line">{line}</div>
    {/each}
  </div>

  <div class="terminal-input-area">
    <div class="terminal-prompt">
      <span class="path">
        {#if isReverseSearch}
          (reverse-i-search)`{reverseQuery}':
        {:else}
          {currentPath}$
        {/if}
      </span>
      <input
        type="text"
        class="terminal-input"
        bind:value={inputValue}
        onkeydown={handleKeydown}
        disabled={isProcessing}
        placeholder={isReverseSearch ? '' : 'Enter command...'}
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
    user-select: text;
    cursor: text;
  }

  .terminal-line {
    margin: 0;
    padding: 2px 0;
    white-space: pre-wrap;
    word-wrap: break-word;
    color: #00ff00;
    user-select: text;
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
