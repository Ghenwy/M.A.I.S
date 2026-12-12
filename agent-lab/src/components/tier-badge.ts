/**
 * Label and CSS class of the tier badge shown next to an agent.
 *
 * `specialist` and `skill-scoped` are the tiers the agent index records today. The four
 * older names stay because stored history rows were written before the agents were
 * consolidated. Any other value gets a neutral badge: a wrong label would be worse than none.
 */

export interface TierBadge {
  label: string;
  className: string;
}

const UNKNOWN_BADGE: TierBadge = { label: '---', className: 'tier-unknown' };

const BADGES: Record<string, TierBadge> = {
  specialist: { label: 'SPC', className: 'tier-specialist' },
  'skill-scoped': { label: 'SKL', className: 'tier-skill' },
  challenger: { label: 'CHL', className: 'tier-c' },
  master: { label: 'MST', className: 'tier-m' },
  diamond: { label: 'DIA', className: 'tier-d' },
  emerald: { label: 'EMR', className: 'tier-e' }
};

export function tierBadge(tier: string | null | undefined): TierBadge {
  const normalized = (tier ?? '').toLowerCase();
  const badge = Object.hasOwn(BADGES, normalized) ? BADGES[normalized] : UNKNOWN_BADGE;
  return badge;
}
