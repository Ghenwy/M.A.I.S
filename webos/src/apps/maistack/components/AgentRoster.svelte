<script lang="ts">
  interface AgentRosterRow {
    index?: string;
    agent: string;
    domain: string;
    scope: string;
  }

  interface Props {
    rows: AgentRosterRow[];
    showIndex?: boolean;
    indexLabel?: string;
    domainLabel?: string;
    scopeLabel?: string;
  }

  const {
    rows,
    showIndex = false,
    indexLabel = '#',
    domainLabel = 'Dominio',
    scopeLabel = 'Alcance',
  }: Props = $props();
</script>

<div class="agent-roster" role="region" aria-label="Agent roster">
  <div class="agent-roster-shell">
    <table class="agent-roster-table">
      <thead>
        <tr>
          {#if showIndex}
            <th class="agent-roster-col agent-roster-col--index">{indexLabel}</th>
          {/if}
          <th class="agent-roster-col agent-roster-col--agent">Agente</th>
          <th class="agent-roster-col agent-roster-col--domain">{domainLabel}</th>
          <th class="agent-roster-col agent-roster-col--scope">{scopeLabel}</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row, index (`${row.agent}-${index}`)}
          <tr>
            {#if showIndex}
              <td class="agent-roster-cell agent-roster-cell--index">
                {row.index ?? String(index + 1)}
              </td>
            {/if}
            <td class="agent-roster-cell agent-roster-cell--agent">
              <span class="agent-roster-ellipsis">{row.agent}</span>
            </td>
            <td class="agent-roster-cell agent-roster-cell--domain">
              <span class="agent-roster-ellipsis">{row.domain}</span>
            </td>
            <td class="agent-roster-cell agent-roster-cell--scope">{row.scope}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>

<style>
  .agent-roster {
    width: 100%;
    border-radius: 18px;
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.16), transparent 18%),
      var(--ms-surface-1, rgba(255, 255, 255, 0.92));
    box-shadow: var(--ms-shadow-1);
    overflow: hidden;
  }

  .agent-roster-shell {
    padding: 14px 16px 12px;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.12), transparent 22%),
      var(--ms-surface-3, #efe9e0);
  }

  .agent-roster-table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
    overflow: hidden;
    border-radius: 12px;
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    background: var(--ms-surface-1, rgba(255, 255, 255, 0.92));
    box-shadow: inset 0 1px 0 var(--ms-surface-ring, rgba(255, 255, 255, 0.64));
  }

  .agent-roster-col {
    padding: 12px 14px;
    background: rgba(255, 255, 255, 0.46);
    border-bottom: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    text-align: left;
    font-size: 11px;
    font-weight: 700;
    color: var(--ms-text-label, #5c5966);
    letter-spacing: 0.05em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .agent-roster-col--index {
    width: 40px;
  }

  .agent-roster-col--agent {
    width: 180px;
  }

  .agent-roster-col--domain {
    width: 132px;
  }

  .agent-roster-cell {
    padding: 13px 14px;
    border-bottom: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    color: var(--ms-text-body, #2a2931);
    font-size: 13px;
    line-height: 1.55;
    vertical-align: top;
  }

  tbody tr:last-child .agent-roster-cell {
    border-bottom: none;
  }

  tbody tr:hover .agent-roster-cell {
    background: rgba(255, 255, 255, 0.32);
  }

  .agent-roster-cell--index {
    font-variant-numeric: tabular-nums;
    color: var(--ms-text-meta, #6e6979);
  }

  .agent-roster-cell--agent {
    font-family: var(--ms-font-mono, ui-monospace, monospace);
    font-size: 12.3px;
    font-weight: 600;
    color: var(--ms-text-title, #16151b);
  }

  .agent-roster-cell--domain {
    color: var(--ms-text-label, #5c5966);
    white-space: nowrap;
  }

  .agent-roster-cell--scope {
    color: var(--ms-text-body, #2a2931);
  }

  .agent-roster-ellipsis {
    display: inline-block;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: top;
  }

  @media (max-width: 920px) {
    .agent-roster-shell {
      padding: 12px;
    }

    .agent-roster-col--agent {
      width: 158px;
    }

    .agent-roster-col--domain {
      width: 110px;
    }

    .agent-roster-col,
    .agent-roster-cell {
      padding-inline: 11px;
    }
  }
</style>
