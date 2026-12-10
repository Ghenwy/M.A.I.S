// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { resolveClaudeBin } from '../../server/claude-bin.js';

describe('resolveClaudeBin', () => {
  it('should use CLAUDE_BIN when it is set', () => {
    const bin = resolveClaudeBin({ CLAUDE_BIN: '/opt/tools/claude' }, '/home/alice');
    expect(bin).toBe('/opt/tools/claude');
  });

  it('should default to ~/.local/bin/claude of the current user', () => {
    const bin = resolveClaudeBin({}, '/home/alice');
    expect(bin).toBe('/home/alice/.local/bin/claude');
  });

  it('should ignore an empty CLAUDE_BIN', () => {
    const bin = resolveClaudeBin({ CLAUDE_BIN: '' }, '/Users/bob');
    expect(bin).toBe('/Users/bob/.local/bin/claude');
  });
});
