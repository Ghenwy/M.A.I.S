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
  /* WCAG: --mais-amber (#FFCC44) fails 4.5:1 on light surfaces. Use --os-warning-text
   * which is #FBC25A (dark mode) / accessible amber tokens on light surfaces.
   * The badge is currently dark-mode-only (used in dark dashboard) so amber text
   * on dark surface is acceptable. --mais-amber itself as dot/bg accent is fine. */
  .ci-badge--running  { color: var(--os-warning-text); background: var(--os-warning-subtle); border-color: rgba(245,166,35,.22); }
  .ci-badge--running  .dot { background: var(--mais-amber); box-shadow: 0 0 0 2px rgba(255,204,68,.25); animation: pulse 1.4s ease-in-out infinite; }
  .ci-badge--success  { color: var(--mais-green); background: rgba(50,205,50,.10); border-color: rgba(50,205,50,.22); }
  .ci-badge--success  .dot { background: var(--mais-green); }
  .ci-badge--failure  { color: var(--os-error); background: var(--os-error-subtle); border-color: rgba(230,57,70,.22); }
  .ci-badge--failure  .dot { background: var(--os-error); }
  .ci-badge--neutral  { color: var(--mais-sky); background: rgba(135,206,235,.08); border-color: rgba(135,206,235,.18); }
  .ci-badge--neutral  .dot { background: var(--mais-sky); }

  .view-link { font-size: .7rem; color: var(--mais-blue); text-decoration: none; border-bottom: 1px solid transparent; transition: border-color .12s; }
  .view-link:hover { border-bottom-color: var(--mais-blue); }
  .view-link:focus-visible { outline: 2px solid var(--mais-blue); outline-offset: 2px; border-radius: 2px; }

  @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:.45; } }
  @media (prefers-reduced-motion: reduce) { .ci-badge--running .dot { animation: none; } .view-link { transition: none; } }
</style>
