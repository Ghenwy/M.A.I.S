<script lang="ts">
  // G-05: Tier donut — 34 agents por tier (DS-05)
  // Challenger=1, Master=7, Diamond=12, Emerald=14

  interface Tier {
    label: string;
    count: number;
    color: string;
    model: string;
  }

  const TIERS: Tier[] = [
    { label: 'Challenger', count: 1,  color: '#FFD700', model: 'opus' },
    { label: 'Master',     count: 7,  color: '#00BFFF', model: 'opus' },
    { label: 'Diamond',    count: 12, color: '#32CD32', model: 'sonnet' },
    { label: 'Emerald',    count: 14, color: '#87CEEB', model: 'haiku' },
  ];

  const TOTAL = TIERS.reduce((s, t) => s + t.count, 0);
  const CX = 54;
  const CY = 54;
  const R = 38;
  const R_INNER = 24;
  const CIRCUMFERENCE = 2 * Math.PI * R;
  const GAP = 0.03; // gap fraction between segments

  interface Segment {
    tier: Tier;
    dasharray: string;
    dashoffset: number;
    rotation: number;
  }

  const segments: Segment[] = (() => {
    const result: Segment[] = [];
    let offset = -Math.PI / 2; // start at top
    for (const tier of TIERS) {
      const fraction = tier.count / TOTAL;
      const arcFraction = fraction - GAP;
      const arcLength = arcFraction * CIRCUMFERENCE;
      const gapLength = GAP * CIRCUMFERENCE;
      const rotation = (offset / (2 * Math.PI)) * 360 + 90;
      result.push({
        tier,
        dasharray: `${arcLength} ${CIRCUMFERENCE - arcLength}`,
        dashoffset: -(offset * R) + (gapLength / 2),
        rotation,
      });
      offset += fraction * 2 * Math.PI;
    }
    return result;
  })();
</script>

<section class="card tier-card" aria-labelledby="tier-title">
  <header class="card-header">
    <h3 id="tier-title" class="card-title">Agent Tier Distribution</h3>
    <span class="badge badge-green">G-05</span>
  </header>

  <div class="card-body">
    <div class="donut-wrap" role="img" aria-label="Tier donut: Challenger 1, Master 7, Diamond 12, Emerald 14">
      <svg width="108" height="108" viewBox="0 0 108 108" aria-hidden="true">
        <!-- Track -->
        <circle cx={CX} cy={CY} r={R} fill="none" style="stroke: var(--db-border-sub)" stroke-width="14"/>
        <!-- Segments -->
        {#each segments as seg}
          <circle
            cx={CX} cy={CY} r={R}
            fill="none"
            stroke={seg.tier.color}
            stroke-width="14"
            stroke-dasharray={seg.dasharray}
            stroke-dashoffset="0"
            transform="rotate({seg.rotation} {CX} {CY})"
            opacity="0.88"
          />
        {/each}
        <!-- Center text -->
        <text x={CX} y={CY - 5} text-anchor="middle" font-size="18" font-weight="700" style="fill: var(--db-text)" font-family="'DM Sans', sans-serif">{TOTAL}</text>
        <text x={CX} y={CY + 10} text-anchor="middle" font-size="9" style="fill: var(--db-text-mute)" font-family="'DM Sans', sans-serif">agents</text>
      </svg>

      <ul class="tier-legend" aria-label="Tier legend">
        {#each TIERS as tier}
          <li class="tier-row">
            <span class="tier-dot" style="background:{tier.color}"></span>
            <span class="tier-name">{tier.label}</span>
            <span class="tier-count">{tier.count}</span>
            <span class="tier-model">{tier.model}</span>
          </li>
        {/each}
      </ul>
    </div>
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid var(--db-border-sub);
  }
  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text);
    margin: 0;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-green { background: rgba(50, 205, 50, 0.15); color: var(--mais-green); }

  .card-body { padding: var(--mais-space-3) var(--mais-space-4); }

  .donut-wrap {
    display: flex;
    align-items: center;
    gap: var(--mais-space-4);
  }

  .tier-legend {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
    flex: 1;
  }
  .tier-row {
    display: grid;
    grid-template-columns: 8px 1fr auto auto;
    align-items: center;
    gap: var(--mais-space-2);
    font-size: var(--mais-text-xs);
  }
  .tier-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .tier-name { color: var(--db-text-dim); }
  .tier-count { font-weight: 700; color: var(--db-text); text-align: right; }
  .tier-model { font-size: 10px; color: var(--db-text-faint); font-family: 'Courier New', monospace; }
</style>
