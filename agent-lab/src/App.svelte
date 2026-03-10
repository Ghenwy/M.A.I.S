<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { AgentScore, EvalBenchmarkResult, IterStatus, RsiHistoryEntry, RealBenchmarkResult, AgentTaskScore } from './types/eval';
  import { fetchBenchmark, subscribeSSE } from './services/EvalBridge';
  import { getHistory } from './services/RsiClient';
  import { fetchTrends } from './services/TrendsClient';
  import type { AgentHistoryPoint, ImprovementMap } from './types/eval';

  import LabLayout from './components/LabLayout.svelte';
  import ScoreMatrix from './components/ScoreMatrix.svelte';
  import IterStatusBar from './components/IterStatusBar.svelte';
  import EvalControlPanel from './components/EvalControlPanel.svelte';
  import RegressionAlert from './components/RegressionAlert.svelte';
  import AgentDetailPane from './components/AgentDetailPane.svelte';
  import TaskEvidencePane from './components/TaskEvidencePane.svelte';
  import RsiHistoryPanel from './components/RsiHistoryPanel.svelte';
  import TerminalPane from './components/TerminalPane.svelte';
  import DiagnosePanel from './components/DiagnosePanel.svelte';

  let agents: AgentScore[] = $state([]);
  let regressions: Array<{ agent: string; current: number; baseline: number; delta: number }> = $state([]);
  let selectedAgent: string = $state('');
  let running: boolean = $state(false);
  let iterations: IterStatus[] = $state([
    { iteration: 1, status: 'pending', progress: 0 },
    { iteration: 2, status: 'pending', progress: 0 },
    { iteration: 3, status: 'pending', progress: 0 },
    { iteration: 4, status: 'pending', progress: 0 },
    { iteration: 5, status: 'pending', progress: 0 },
    { iteration: 6, status: 'pending', progress: 0 }
  ]);
  let rsiHistory: RsiHistoryEntry[] = $state([]);
  let terminalRef: TerminalPane;
  let _sseUnsub: (() => void) | undefined;
  // UC-10: trend data for sparklines
  let agentTrends: Record<string, AgentHistoryPoint[]> = $state({});
  let agentImprovements: Record<string, ImprovementMap> = $state({});
  let currentMode: 'eval' | 'rsi' | 'diagnose' | 'benchmark' | 'pipeline' = $state('rsi');
  let diagnoseTrigger: number = $state(0);
  let realBenchmark: RealBenchmarkResult | null = $state(null);

  let selectedAgentData = $derived(
    agents.find(a => a.agent === selectedAgent) || null
  );

  onMount(async () => {
    // Load initial data
    const benchmark = await fetchBenchmark();
    if (benchmark) {
      agents = benchmark.agents || [];
      regressions = benchmark.regression?.regressions || [];
    }

    const history = await getHistory();
    rsiHistory = history;

    // UC-10: load sparkline trend data
    const trendsData = await fetchTrends();
    agentTrends = trendsData.agents;
    agentImprovements = trendsData.improvements;

    // Subscribe to SSE for live updates
    _sseUnsub = subscribeSSE((event) => {
      if (event.type === 'progress') {
        terminalRef?.appendLine(String(event.data));
      }
      if (event.type === 'iter:start') {
        const { iteration } = event.data as { iteration: number };
        iterations = iterations.map(it =>
          it.iteration === iteration ? { ...it, status: 'running', progress: 0 } : it
        );
      }
      if (event.type === 'iter:done') {
        const { iteration, status } = event.data as { iteration: number; status: string };
        iterations = iterations.map(it =>
          it.iteration === iteration
            ? { ...it, status: (status === 'error' ? 'error' : 'done') as IterStatus['status'], progress: 100 }
            : it
        );
      }
      if (event.type === 'done') {
        running = false;
        diagnoseTrigger += 1;
        if (currentMode === 'benchmark') {
          fetch('/api/benchmark/real').then(r => r.json()).then(bm => {
            realBenchmark = bm;
          });
        } else {
          fetchBenchmark().then(bm => {
            if (bm) {
              agents = bm.agents || [];
              regressions = bm.regression?.regressions || [];
            }
          });
        }
        getHistory().then(h => { rsiHistory = h; });
      }
      if (event.type === 'pipeline:gate') {
        const { scoreBefore, scoreAfter, delta, passed } = event.data as { scoreBefore: number; scoreAfter: number; delta: number; passed: boolean };
        terminalRef?.appendLine(`[GATE] ${scoreBefore}→${scoreAfter} (${delta > 0 ? '+' : ''}${delta}) ${passed ? 'PASS' : 'FAIL'}`);
      }
      if (event.type === 'pipeline:done') {
        running = false;
        fetch('/api/benchmark/real').then(r => r.json()).then(bm => {
          if (bm) realBenchmark = bm;
        }).catch(() => null);
      }
    });
  });

  onDestroy(() => { _sseUnsub?.(); });

  async function handleRunEval() {
    running = true;
    currentMode = 'eval';
    iterations = [1,2,3,4].map(n => ({ iteration: n, status: 'pending' as const, progress: 0 }));
    terminalRef?.appendLine('[EVAL] Starting full evaluation...');
    try {
      await fetch('/api/eval/run', { method: 'POST' });
    } finally {
      running = false;
    }
  }

  async function handleRunRsi() {
    running = true;
    currentMode = 'rsi';
    iterations = [1,2,3,4,5,6].map(n => ({ iteration: n, status: 'pending' as const, progress: 0 }));
    terminalRef?.appendLine('[RSI] Starting RSI cycle...');
    try {
      await fetch('/api/rsi/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedAgent ? { mode: 'full', agent: selectedAgent } : { mode: 'full', allEligible: true })
      });
    } finally {
      running = false;
    }
  }

  async function handleDiagnoseOnly() {
    running = true;
    currentMode = 'diagnose';
    iterations = [1,2,3].map(n => ({ iteration: n, status: 'pending' as const, progress: 0 }));
    terminalRef?.appendLine('[RSI] Running diagnosis only...');
    try {
      await fetch('/api/rsi/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'diagnose', allEligible: true })
      });
    } finally {
      running = false;
    }
  }

  async function handleRunBenchmark() {
    running = true;
    currentMode = 'benchmark';
    iterations = [1].map(n => ({ iteration: n, status: 'pending' as const, progress: 0 }));
    terminalRef?.appendLine('[BENCHMARK] Starting real pipeline benchmark...');
    try {
      await fetch('/api/benchmark/real', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedAgent ? { agent: selectedAgent } : {})
      });
    } finally {
      running = false;
    }
  }

  async function handleRunPipeline() {
    if (!selectedAgent) return;
    running = true;
    currentMode = 'pipeline';
    iterations = [1,2,3,4,5].map(n => ({ iteration: n, status: 'pending' as const, progress: 0 }));
    terminalRef?.appendLine(`[PIPELINE] Starting for ${selectedAgent}...`);
    try {
      await fetch('/api/pipeline/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent: selectedAgent })
      });
    } finally {
      running = false;
    }
  }

  let taskScores = $derived(
    realBenchmark ? Object.fromEntries(realBenchmark.agents.map(a => [a.agent, a])) : {}
  );
</script>

<LabLayout>
  {#snippet sidebar()}
    <div class="sidebar-content">
      <div class="logo crt-glow">MAIS+ AGENT LAB</div>
      <div class="pipeline-guide">PIPELINE: Analyze &rarr; Diagnose &rarr; RSI &rarr; Re-Eval &rarr; Gate</div>
      <EvalControlPanel
        {running}
        onRunEval={handleRunEval}
        onRunRsi={handleRunRsi}
        onDiagnoseOnly={handleDiagnoseOnly}
        onRunBenchmark={handleRunBenchmark}
        onRunPipeline={handleRunPipeline}
      />
      <IterStatusBar {iterations} mode={currentMode} />
      <RegressionAlert {regressions} />
      <RsiHistoryPanel entries={rsiHistory} />
      <DiagnosePanel refreshTrigger={diagnoseTrigger} />
    </div>
  {/snippet}

  {#snippet main()}
    <div class="main-content">
      <ScoreMatrix
        {agents}
        {selectedAgent}
        onSelect={(a) => selectedAgent = a}
        trends={agentTrends}
        improvements={agentImprovements}
        {taskScores}
      />
      <AgentDetailPane agent={selectedAgentData} />
      <TaskEvidencePane taskScore={taskScores[selectedAgent] ?? null} />
    </div>
  {/snippet}

  {#snippet bottom()}
    <TerminalPane bind:this={terminalRef} />
  {/snippet}
</LabLayout>

<style>
  .sidebar-content { display: flex; flex-direction: column; gap: var(--space-sm); }
  .pipeline-guide { font-size: var(--font-size-sm); color: var(--crt-text-dim); text-align: center; padding: var(--space-xs) 0; letter-spacing: 1px; }
  .main-content { display: flex; flex-direction: column; gap: var(--space-sm); }
  .logo { font-size: var(--font-size-xl); padding: var(--space-md) 0; text-align: center; letter-spacing: 2px; }
</style>
