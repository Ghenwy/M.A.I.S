import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseChangelog } from '../ChangelogParser';

const SAMPLE = [
  '# Changelog',
  '',
  'Intro text that is not an entry.',
  '',
  '## [Unreleased]',
  '',
  '### Added',
  '',
  '- **MaiStack**, an AI IDE chat with `SSE` heartbeat',
  '  and retry.',
  '- Second added entry, see [docs](https://example.com).',
  '',
  '### Fixed',
  '',
  '- A fix.',
  '',
  '## [10.3.2] - 2026-03-11',
  '',
  '### Removed',
  '',
  '- Old thing.',
].join('\n');

describe('parseChangelog', () => {
  it('should read Keep a Changelog bullets with their release and category', () => {
    const entries = parseChangelog(SAMPLE);
    expect(entries).toEqual([
      { release: 'Unreleased', category: 'Added', summary: 'MaiStack, an AI IDE chat with SSE heartbeat and retry.' },
      { release: 'Unreleased', category: 'Added', summary: 'Second added entry, see docs.' },
      { release: 'Unreleased', category: 'Fixed', summary: 'A fix.' },
      { release: '10.3.2', category: 'Removed', summary: 'Old thing.' },
    ]);
  });

  it('should stop at the limit', () => {
    const entries = parseChangelog(SAMPLE, 2);
    expect(entries.map((e) => e.summary)).toEqual([
      'MaiStack, an AI IDE chat with SSE heartbeat and retry.',
      'Second added entry, see docs.',
    ]);
  });

  it('should return no entries for text without releases (no fixture fallback)', () => {
    expect(parseChangelog('')).toEqual([]);
    expect(parseChangelog('- a bullet outside any release\n')).toEqual([]);
  });

  it('should ignore bullets that sit under a release but outside a category', () => {
    const raw = '## [Unreleased]\n\n- loose bullet\n\n### Added\n\n- kept\n';
    expect(parseChangelog(raw)).toEqual([{ release: 'Unreleased', category: 'Added', summary: 'kept' }]);
  });

  it('should accept CRLF line endings', () => {
    const raw = '## [1.0.0]\r\n### Added\r\n- crlf entry\r\n';
    expect(parseChangelog(raw)).toEqual([{ release: '1.0.0', category: 'Added', summary: 'crlf entry' }]);
  });

  it('should find entries in the real repository CHANGELOG.md', () => {
    const changelogPath = resolve(__dirname, '../../../../../../../CHANGELOG.md');
    const raw = readFileSync(changelogPath, 'utf8');
    const entries = parseChangelog(raw);
    expect(entries).toHaveLength(5);
    expect(entries[0].release).toBe('Unreleased');
    expect(entries.every((e) => e.summary.length > 0)).toBe(true);
  });
});
