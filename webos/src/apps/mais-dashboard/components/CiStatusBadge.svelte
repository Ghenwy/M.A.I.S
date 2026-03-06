<script lang="ts">
  interface Run {
    status: string;
    conclusion: string | null;
    name: string;
    html_url?: string;
  }
  interface Props { run: Run | null; }
  const { run }: Props = $props();

  type BadgeVariant = 'no-data' | 'running' | 'success' | 'failure' | 'neutral';

  const variant = $derived<BadgeVariant>(
    run === null             ? 'no-data'
    : run.status === 'in_progress' ? 'running'
    : run.status === 'completed' && run.conclusion === 'success' ? 'success'
    : run.status === 'completed' && run.conclusion !== 'success' ? 'failure'
    : 'neutral'
  );

  const label = $derived(
    run === null       ? 'No CI data'
    : variant === 'running'  ? `Running: ${run.name}`
    : variant === 'success'  ? `Passed: ${run.name}`
    : variant === 'failure'  ? `Failed: ${run.name}`
    : run.name
  );
</script>

<span class="ci-badge ci-badge--{variant}" role="status" aria-label="CI status: {label}">
  <span class="dot" aria-hidden="true"></span>
  <span class="badge-label">{label}</span>
  {#if run?.html_url}
    <a href={run.html_url} target="_blank" rel="noopener noreferrer" class="view-link" aria-label="View CI run on GitHub">view</a>
  {/if}
</span>

<style>
  .ci-badge {
    display: inline-flex; align-items: center; gap: 6px;
    font-family: 'DM Sans', sans-serif; font-size: 0.8rem; font-weight: 500;
    padding: 4px 10px; border-radius: 100px; border: 1px solid transparent; white-space: nowrap;
  }
  .dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .badge-label { line-height: 1; }

  .ci-badge--no-data  { color: rgba(255,255,255,.40); background: rgba(255,255,255,.05); border-color: rgba(255,255,255,.08); }
  .ci-badge--no-data  .dot { background: rgba(255,255,255,.25); }
  .ci-badge--running  { color: #FFCC44; background: rgba(255,204,68,.10); border-color: rgba(255,204,68,.22); }
  .ci-badge--running  .dot { background: #FFCC44; box-shadow: 0 0 0 2px rgba(255,204,68,.25); animation: pulse 1.4s ease-in-out infinite; }
  .ci-badge--success  { color: var(--mais-green,#22c55e); background: rgba(34,197,94,.10); border-color: rgba(34,197,94,.22); }
  .ci-badge--success  .dot { background: var(--mais-green,#22c55e); }
  .ci-badge--failure  { color: #FF6B6B; background: rgba(255,107,107,.10); border-color: rgba(255,107,107,.22); }
  .ci-badge--failure  .dot { background: #FF6B6B; }
  .ci-badge--neutral  { color: var(--mais-sky,#87CEEB); background: rgba(135,206,235,.08); border-color: rgba(135,206,235,.18); }
  .ci-badge--neutral  .dot { background: var(--mais-sky,#87CEEB); }

  .view-link { font-size: .7rem; color: var(--mais-blue,#1E90FF); text-decoration: none; border-bottom: 1px solid transparent; transition: border-color .12s; }
  .view-link:hover { border-bottom-color: var(--mais-blue,#1E90FF); }
  .view-link:focus-visible { outline: 2px solid var(--mais-blue,#1E90FF); outline-offset: 2px; border-radius: 2px; }

  @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:.45; } }
  @media (prefers-reduced-motion: reduce) { .ci-badge--running .dot { animation: none; } .view-link { transition: none; } }
</style>
