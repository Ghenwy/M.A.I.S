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
  import PipelineProgress from './components/PipelineProgress.svelte';
  import ScoreDelta from './components/ScoreDelta.svelte';
  import PipelineRunHistory from './components/PipelineRunHistory.svelte';
  import { fetchPipelineHistory } from './services/PipelineHistoryClient';
  import type { PipelineRunEntry } from './types/eval';

  const API_BASE = '/api/v2';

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

  // Pipeline progress state
  let pipelineStep: number = $state(0);
  let pipelineStepStatus: 'idle' | 'running' | 'done' | 'failed' = $state('idle');
  let pipelineStatusMsg: string = $state('');
  let pipelineElapsed: number = $state(0);
  let scoreBefore: number | null = $state(null);
  let scoreAfter: number | null = $state(null);
  let pipelineElapsedTimer: ReturnType<typeof setInterval> | null = null;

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

    pipelineHistory = await fetchPipelineHistory();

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
          fetch(`${API_BASE}/benchmark/real`).then(r => r.json()).then(bm => {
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

      // Pipeline-specific events
      if (event.type === 'pipeline:step') {
        const d = event.data as { step: number; loop?: number };
        pipelineStep = d.step;
        pipelineStepStatus = 'running';
        pipelineElapsed = 0;
        if (pipelineElapsedTimer) clearInterval(pipelineElapsedTimer);
        pipelineElapsedTimer = setInterval(() => { pipelineElapsed += 100; }, 100);
        const names = ['', 'ANALYZE', 'DIAGNOSE', 'RSI', 'RE-EVAL', 'GATE'];
        pipelineStatusMsg = `${names[d.step]} — loop ${d.loop ?? 1}`;
      }
      if (event.type === 'pipeline:analyze') {
        const d = event.data as { result?: { task_score?: number } };
        scoreBefore = d.result?.task_score ?? null;
        pipelineStepStatus = 'done';
      }
      if (event.type === 'pipeline:reeval') {
        const d = event.data as { result?: { task_score?: number } };
        scoreAfter = d.result?.task_score ?? null;
        pipelineStepStatus = 'done';
      }
      if (event.type === 'pipeline:gate') {
        const d = event.data as { scoreBefore: number; scoreAfter: number; delta: number; passed: boolean };
        terminalRef?.appendLine(`[GATE] ${d.scoreBefore}->${d.scoreAfter} (${d.delta > 0 ? '+' : ''}${d.delta}) ${d.passed ? 'PASS' : 'FAIL'}`);
        pipelineStepStatus = d.passed ? 'done' : 'failed';
        pipelineStatusMsg = d.passed ? `PASS +${d.delta}` : `FAIL — looping back`;
      }
      if (event.type === 'pipeline:done') {
        const d = event.data as { status: string; delta?: number; loops?: number; reason?: string };
        pipelineStep = d.status === 'IMPROVED' ? 5 : 0;
        pipelineStepStatus = d.status === 'IMPROVED' ? 'done' : 'idle';
        pipelineStatusMsg = d.status === 'IMPROVED'
          ? `Done — improved +${d.delta} in ${d.loops} loop(s)`
          : d.reason
            ? `Aborted — ${d.reason}`
            : `No improvement after ${d.loops} loop(s)`;
        if (pipelineElapsedTimer) { clearInterval(pipelineElapsedTimer); pipelineElapsedTimer = null; }
        running = false;
        fetch(`${API_BASE}/benchmark/real`).then(r => r.json()).then(bm => {
          if (bm) realBenchmark = bm;
        }).catch(() => null);
        fetchPipelineHistory().then(h => { pipelineHistory = h; });
      }
    });
  });

  onDestroy(() => {
    _sseUnsub?.();
    if (pipelineElapsedTimer) clearInterval(pipelineElapsedTimer);
  });

  async function handleRunEval() {
    running = true;
    currentMode = 'eval';
    iterations = [1,2,3,4].map(n => ({ iteration: n, status: 'pending' as const, progress: 0 }));
    terminalRef?.appendLine('[EVAL] Starting full evaluation...');
    try {
      await fetch(`${API_BASE}/eval/run`, { method: 'POST' });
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
      await fetch(`${API_BASE}/rsi/run`, {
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
      await fetch(`${API_BASE}/rsi/run`, {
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
      await fetch(`${API_BASE}/benchmark/real`, {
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
    pipelineStep = 0;
    pipelineStepStatus = 'idle';
    pipelineStatusMsg = '';
    pipelineElapsed = 0;
    scoreBefore = null;
    scoreAfter = null;
    iterations = [1,2,3,4,5].map(n => ({ iteration: n, status: 'pending' as const, progress: 0 }));
    terminalRef?.appendLine(`[PIPELINE] Starting for ${selectedAgent}...`);
    try {
      await fetch(`${API_BASE}/pipeline/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent: selectedAgent })
      });
    } finally {
      running = false;
    }
  }

  let taskScores: Record<string, AgentTaskScore> = $derived(
    (() => {
      const benchmark = realBenchmark as RealBenchmarkResult | null;
      if (!benchmark) return {};
      return Object.fromEntries(benchmark.agents.map((a: AgentTaskScore) => [a.agent, a]));
    })()
  );

  let pipelineHistory: PipelineRunEntry[] = $state([]);
</script>

<LabLayout>
  {#snippet header()}
    <div class="header-bar">
      <span class="logo crt-glow">MAIS+ AGENT LAB</span>
      <EvalControlPanel
        {running}
        {selectedAgent}
        onRunPipeline={handleRunPipeline}
        onRunEval={handleRunEval}
        onRunRsi={handleRunRsi}
        onDiagnoseOnly={handleDiagnoseOnly}
        onRunBenchmark={handleRunBenchmark}
      />
    </div>
    <PipelineProgress
      currentStep={pipelineStep}
      stepStatus={pipelineStepStatus}
      statusMessage={pipelineStatusMsg}
      elapsedMs={pipelineElapsed}
    />
  {/snippet}

  {#snippet main()}
    <div class="main-layout" data-testid="main-layout">
      <div class="agent-list-col" data-testid="agent-list-column">
        <ScoreMatrix
          {agents}
          {selectedAgent}
          onSelect={(a) => { selectedAgent = a; scoreBefore = null; scoreAfter = null; }}
          trends={agentTrends}
          improvements={agentImprovements}
          {taskScores}
        />
        <RegressionAlert {regressions} />
        <RsiHistoryPanel entries={rsiHistory} />
      </div>
      <div class="agent-detail-col" data-testid="agent-detail-column">
        <ScoreDelta before={scoreBefore} after={scoreAfter} agent={selectedAgent} />
        <PipelineRunHistory entries={pipelineHistory} agent={selectedAgent} />
        <TaskEvidencePane taskScore={taskScores[selectedAgent] ?? null} />
        <AgentDetailPane agent={selectedAgentData} />
        <DiagnosePanel refreshTrigger={diagnoseTrigger} />
        {#if currentMode !== 'pipeline'}
          <IterStatusBar {iterations} mode={currentMode} />
        {/if}
      </div>
    </div>
  {/snippet}

  {#snippet bottom()}
    <TerminalPane bind:this={terminalRef} />
  {/snippet}
</LabLayout>

<style>
  .header-bar {
    display: flex;
    align-items: center;
    gap: var(--space-md);
    padding: var(--space-sm) var(--space-md);
    flex-wrap: wrap;
  }

  .logo {
    font-size: var(--font-size-lg);
    letter-spacing: 2px;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .main-layout {
    display: grid;
    grid-template-columns: 365px 1fr;
    gap: var(--space-sm);
    height: 100%;
  }

  .agent-list-col {
    display: flex;
    flex-direction: column;
    gap: var(--space-sm);
    overflow-y: auto;
    min-width: 0;
  }

  .agent-detail-col {
    display: flex;
    flex-direction: column;
    gap: var(--space-sm);
    overflow-y: auto;
    min-width: 0;
  }
</style>
