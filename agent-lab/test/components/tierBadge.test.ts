import { describe, expect, it } from 'vitest';
import { tierBadge } from '../../src/components/tier-badge';

describe('tierBadge', () => {
  it('should label the two tiers of the current agent index', () => {
    expect(tierBadge('specialist')).toEqual({ label: 'SPC', className: 'tier-specialist' });
    expect(tierBadge('skill-scoped')).toEqual({ label: 'SKL', className: 'tier-skill' });
  });

  it('should keep the labels of the tiers found in stored history', () => {
    expect(tierBadge('challenger').label).toBe('CHL');
    expect(tierBadge('master').label).toBe('MST');
    expect(tierBadge('diamond').label).toBe('DIA');
    expect(tierBadge('emerald').label).toBe('EMR');
  });

  it('should ignore letter case', () => {
    expect(tierBadge('Specialist').label).toBe('SPC');
  });

  it('should show a neutral badge instead of a wrong tier for anything else', () => {
    const neutral = { label: '---', className: 'tier-unknown' };

    expect(tierBadge('unknown')).toEqual(neutral);
    expect(tierBadge('')).toEqual(neutral);
    expect(tierBadge(undefined)).toEqual(neutral);
    expect(tierBadge(null)).toEqual(neutral);
    expect(tierBadge('constructor')).toEqual(neutral);
  });
});
