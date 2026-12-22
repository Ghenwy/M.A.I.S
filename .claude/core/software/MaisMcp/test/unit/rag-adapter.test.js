'use strict';
/**
 * Unit tests -- RagAdapter helpers and status paths
 * Tests pure scoring functions (no subprocess, no YAML I/O)
 * and settings-resolution paths via settingsPath override.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const os = require('os');
const path = require('path');
const fs = require('fs');

const {
  RagAdapter,
  buildIndexData,
  scoreDomains,
  scoreEntries,
  mapFinding,
  readDomainEntries,
  resolveDomainIndexPath,
  MAX_DOMAINS,
  MAX_FINDINGS,
  CACHE_MAX_SIZE,
  CACHE_TTL_MS
} = require('../../src/adapters/rag/rag-adapter');

// ─── buildIndexData ───────────────────────────────────────────────────────────

describe('buildIndexData', function () {
  it('should extract domains array with name, summary, last_verified', function () {
    // Arrange
    const rootIndex = {
      domains: [
        { name: 'shell_lib', summary: '10 files', last_verified: '2026-03-26', path: 'shell_lib', index: 'shell_lib/_index.yaml' },
        { name: 'services', summary: '5 files', last_verified: '2026-03-25', path: 'services', index: 'services/_index.yaml' }
      ]
    };

    // Act
    const result = buildIndexData(rootIndex);

    // Assert
    assert.equal(result.domains.length, 2);
    assert.equal(result.domains[0].name, 'shell_lib');
    assert.equal(result.domains[0].summary, '10 files');
    assert.equal(result.domains[0].last_verified, '2026-03-26');
    assert.equal(Object.keys(result.domains[0]).length, 3, 'should only have 3 keys');
  });

  it('should handle empty domains array', function () {
    const result = buildIndexData({ domains: [] });
    assert.deepEqual(result, { domains: [] });
  });

  it('should use empty string for missing optional fields', function () {
    const result = buildIndexData({ domains: [{ name: 'only_name' }] });
    assert.equal(result.domains[0].summary, '');
    assert.equal(result.domains[0].last_verified, '');
  });
});

// ─── scoreDomains ─────────────────────────────────────────────────────────────

describe('scoreDomains', function () {
  const domains = [
    { name: 'shell_lib', summary: 'dock and top panel files', path: 'shell_lib', index: 'shell_lib/_index.yaml' },
    { name: 'services', summary: 'service workers and background tasks', path: 'services', index: 'services/_index.yaml' },
    { name: 'maistack_components', summary: 'ai chat components', path: 'maistack_components', index: 'maistack_components/_index.yaml' },
    { name: 'unrelated', summary: 'no match here', path: 'unrelated', index: 'unrelated/_index.yaml' }
  ];

  it('should rank domain by keyAreas bonus (+10)', function () {
    const result = scoreDomains(domains, ['dock'], ['shell_lib']);
    assert.equal(result[0].name, 'shell_lib', 'shell_lib should rank first');
    assert.equal(result[0]._score, 11, '+10 keyArea bonus + 1 summary match');
  });

  it('should score domain with term in name', function () {
    const result = scoreDomains(domains, ['shell'], []);
    assert.ok(result.length > 0);
    assert.equal(result[0].name, 'shell_lib');
    assert.equal(result[0]._score, 1);
  });

  it('should score domain with term in summary', function () {
    const result = scoreDomains(domains, ['dock'], []);
    const shellDomain = result.find(function (d) { return d.name === 'shell_lib'; });
    assert.ok(shellDomain, 'shell_lib should be in results (dock in summary)');
    assert.ok(shellDomain._score >= 1);
  });

  it('should filter out zero-score domains', function () {
    const result = scoreDomains(domains, ['dock'], []);
    const unrelated = result.find(function (d) { return d.name === 'unrelated'; });
    assert.equal(unrelated, undefined, 'unrelated domain should be filtered out');
  });

  it('should return at most MAX_DOMAINS entries', function () {
    // All domains share term 'a' in their name or summary
    const allMatch = [
      { name: 'alpha', summary: 'module a' },
      { name: 'beta', summary: 'module a' },
      { name: 'gamma', summary: 'module a' },
      { name: 'delta', summary: 'module a' },
      { name: 'epsilon', summary: 'module a' }
    ];
    const result = scoreDomains(allMatch, ['a'], []);
    assert.ok(result.length <= MAX_DOMAINS, `Should return at most ${MAX_DOMAINS}, got ${result.length}`);
  });

  it('should return empty array when no terms match', function () {
    const result = scoreDomains(domains, ['xyzzy12345'], []);
    assert.equal(result.length, 0);
  });
});

// ─── scoreEntries ─────────────────────────────────────────────────────────────

describe('scoreEntries', function () {
  const entries = [
    {
      path: '/webos/src/shell/Dock.ts',
      summary: 'Main dock with autohide and keyboard navigation support',
      importance: 'critical',
      lines: { start: 1, end: 300 },
      see_also: []
    },
    {
      path: '/webos/src/shell/TopPanel.ts',
      summary: 'Top panel with CPU ring and clock',
      importance: 'high',
      lines: { start: 1, end: 200 },
      see_also: []
    },
    {
      path: '/webos/src/apps/wallpaper/Wallpaper.svelte',
      summary: 'Background wallpaper switcher',
      importance: 'low',
      lines: { start: 1, end: 50 },
      see_also: []
    }
  ];

  it('should score entry by term in summary', function () {
    const result = scoreEntries(entries, ['dock'], 'shell_lib');
    const dockEntry = result.find(function (e) { return e.path.endsWith('Dock.ts'); });
    assert.ok(dockEntry, 'Dock.ts should be in results');
    assert.ok(dockEntry._score >= 1, 'dock in summary: score >= 1');
  });

  it('should score entry by term in file basename', function () {
    const result = scoreEntries(entries, ['dock'], 'shell_lib');
    const dockEntry = result.find(function (e) { return e.path.endsWith('Dock.ts'); });
    assert.ok(dockEntry._score >= 2, 'dock in summary (+1) and basename (+1) = 2');
  });

  it('should filter out zero-score entries', function () {
    const result = scoreEntries(entries, ['dock'], 'shell_lib');
    const wallpaper = result.find(function (e) { return e.path.includes('Wallpaper'); });
    assert.equal(wallpaper, undefined, 'Wallpaper has no match');
  });

  it('should attach domain name to each entry', function () {
    const result = scoreEntries(entries, ['dock'], 'shell_lib');
    assert.ok(result.length > 0);
    assert.equal(result[0]._domain, 'shell_lib');
  });

  it('should tiebreak by importance weight (critical > high > medium > low)', function () {
    // Both match 'panel' -- TopPanel in summary, Dock does not
    const result = scoreEntries(entries, ['panel'], 'shell_lib');
    assert.ok(result.length >= 1);
    // TopPanel matches 'panel' in both summary and basename
    assert.ok(result[0].path.endsWith('TopPanel.ts'));
  });

  it('should return empty array when no terms match', function () {
    const result = scoreEntries(entries, ['xyzzy12345'], 'shell_lib');
    assert.equal(result.length, 0);
  });
});

describe('scoreEntries sections', function () {
  const entries = [
    {
      path: '.claude/core/scripts/changelog/generate.js',
      summary: 'Builds the git activity report for the framework',
      importance: 'high',
      lines: { start: 1, end: 492 },
      sections: [
        { name: 'parseCommits', lines: { start: 40, end: 120 }, summary: 'Reads git log output into commit records' },
        { name: 'main', lines: { start: 400, end: 492 }, summary: 'CLI entry point and flag parsing' }
      ]
    }
  ];

  it('should find an entry whose only match is a section', function () {
    const result = scoreEntries(entries, ['flag'], 'changelog');
    assert.equal(result.length, 1);
    assert.equal(result[0]._score, 1);
  });

  it('should point the finding at the best matching section', function () {
    const result = scoreEntries(entries, ['git', 'commit', 'records'], 'changelog');
    const finding = mapFinding(result[0]);
    assert.equal(finding.section, 'parseCommits');
    assert.deepEqual(finding.lines, { start: 40, end: 120 });
  });

  it('should keep the entry lines and no section when no section matches', function () {
    const result = scoreEntries(entries, ['activity'], 'changelog');
    const finding = mapFinding(result[0]);
    assert.equal(finding.section, undefined);
    assert.deepEqual(finding.lines, { start: 1, end: 492 });
  });
});

// ─── mapFinding ───────────────────────────────────────────────────────────────

describe('mapFinding', function () {
  it('should return all required finding fields', function () {
    // Arrange
    const entry = {
      path: '/webos/src/shell/Dock.ts',
      lines: { start: 1, end: 300 },
      summary: 'Main dock',
      importance: 'critical',
      see_also: ['/webos/src/shell/Boot.ts'],
      _domain: 'shell_lib',
      _score: 3,
      _importanceWeight: 4
    };

    // Act
    const finding = mapFinding(entry);

    // Assert: all public fields present
    assert.equal(finding.file, entry.path);
    assert.deepEqual(finding.lines, { start: 1, end: 300 });
    assert.equal(finding.summary, 'Main dock');
    assert.equal(finding.importance, 'critical');
    assert.equal(finding.domain, 'shell_lib');
    assert.deepEqual(finding.see_also, ['/webos/src/shell/Boot.ts']);
    assert.equal(finding.score, 3);
  });

  it('should not expose internal _score, _domain, _importanceWeight fields', function () {
    const entry = {
      path: '/some/file.ts', lines: { start: 1, end: 10 },
      summary: 'x', importance: 'low', see_also: [],
      _domain: 'test', _score: 1, _importanceWeight: 1
    };
    const finding = mapFinding(entry);
    assert.equal(finding._score, undefined);
    assert.equal(finding._domain, undefined);
    assert.equal(finding._importanceWeight, undefined);
  });

  it('should use safe defaults for missing fields', function () {
    const finding = mapFinding({});
    assert.equal(finding.file, '');
    assert.deepEqual(finding.lines, { start: 1, end: 1 });
    assert.equal(finding.summary, '');
    assert.equal(finding.importance, 'low');
    assert.equal(finding.domain, '');
    assert.deepEqual(finding.see_also, []);
    assert.equal(finding.score, 0);
  });
});

// ─── RagAdapter settings resolution ──────────────────────────────────────────

describe('RagAdapter settings resolution', function () {
  it('should return RAG_NOT_CONFIGURED with empty settings file', async function () {
    // Arrange: temp settings file with no registrations
    const tmpPath = path.join(os.tmpdir(), `rag-test-${Date.now()}.json`);
    fs.writeFileSync(tmpPath, JSON.stringify({ mais_rag: { registrations: [] } }), 'utf8');

    let result;
    try {
      const adapter = new RagAdapter({ settingsPath: tmpPath });
      result = await adapter.query('dock autohide');
    } finally {
      fs.unlinkSync(tmpPath);
    }

    assert.equal(result.status, 'RAG_NOT_CONFIGURED');
  });

  it('should return RAG_NOT_FOUND when name does not match registrations', async function () {
    // Arrange: temp settings with one registration
    const tmpPath = path.join(os.tmpdir(), `rag-test-${Date.now()}.json`);
    const settings = {
      mais_rag: {
        registrations: [
          { name: 'my-rag', path: '/tmp/fake', index: '/tmp/fake/_index.yaml', active: true }
        ]
      }
    };
    fs.writeFileSync(tmpPath, JSON.stringify(settings), 'utf8');

    let result;
    try {
      const adapter = new RagAdapter({ settingsPath: tmpPath });
      result = await adapter.query('dock', 'nonexistent-rag');
    } finally {
      fs.unlinkSync(tmpPath);
    }

    assert.equal(result.status, 'RAG_NOT_FOUND');
    assert.equal(result.ragName, 'nonexistent-rag');
  });
});

describe('RagAdapter LRU cache', function () {
  it('_getCachedIndex returns null for missing key', function () {
    const adapter = new RagAdapter();
    const result = adapter._getCachedIndex('/some/path/_index.yaml');
    assert.equal(result, null);
  });

  it('_setCachedIndex and _getCachedIndex round-trip', function () {
    const adapter = new RagAdapter();
    const fakePath = '/fake/domain/_index.yaml';
    const fakeData = { entries: [{ path: '/fake/file.ts', importance: 'high' }] };
    adapter._setCachedIndex(fakePath, fakeData);
    const retrieved = adapter._getCachedIndex(fakePath);
    assert.deepEqual(retrieved, fakeData);
  });

  it('_getCachedIndex returns null after TTL expiry', function () {
    const adapter = new RagAdapter();
    const fakePath = '/fake/expired/_index.yaml';
    const fakeData = { entries: [] };
    adapter._setCachedIndex(fakePath, fakeData);
    // Backdate the timestamp past TTL
    const entry = adapter._indexCache.get(fakePath);
    entry.timestamp = Date.now() - CACHE_TTL_MS - 1;
    const result = adapter._getCachedIndex(fakePath);
    assert.equal(result, null);
    // Entry should also be removed from cache after expiry
    assert.equal(adapter._indexCache.has(fakePath), false);
  });

  it('_setCachedIndex evicts oldest entry at CACHE_MAX_SIZE', function () {
    const adapter = new RagAdapter();
    // Fill cache to max
    for (let i = 0; i < CACHE_MAX_SIZE; i++) {
      adapter._setCachedIndex('/fake/domain' + i + '/_index.yaml', { entries: [] });
    }
    const firstKey = '/fake/domain0/_index.yaml';
    assert.equal(adapter._indexCache.has(firstKey), true);
    // Insert one more to trigger eviction
    adapter._setCachedIndex('/fake/domain_overflow/_index.yaml', { entries: [] });
    // Oldest (domain0) should have been evicted
    assert.equal(adapter._indexCache.has(firstKey), false);
    assert.equal(adapter._indexCache.size, CACHE_MAX_SIZE);
  });

  it('CACHE_MAX_SIZE and CACHE_TTL_MS are exported', function () {
    assert.equal(typeof CACHE_MAX_SIZE, 'number');
    assert.equal(typeof CACHE_TTL_MS, 'number');
    assert.ok(CACHE_MAX_SIZE > 0);
    assert.ok(CACHE_TTL_MS > 0);
  });
});

// --- generated index shape (children[].location, written by mais-rag build.js) ---

describe('readDomainEntries', function () {
  it('should map children[].location to path so the finding carries the file', function () {
    const domainIndex = {
      children: [{ name: 'boot.js', location: 'src/boot.js', summary: 'Starts the kernel', importance: 'high' }]
    };

    const entries = readDomainEntries(domainIndex);

    assert.equal(entries.length, 1);
    assert.equal(entries[0].path, 'src/boot.js');
    assert.equal(entries[0].summary, 'Starts the kernel');
  });

  it('should still read the legacy entries[] shape', function () {
    const domainIndex = { entries: [{ path: 'src/legacy.js', summary: 'Legacy entry' }] };

    const entries = readDomainEntries(domainIndex);

    assert.equal(entries[0].path, 'src/legacy.js');
  });

  it('should return null when the index has neither children nor entries', function () {
    assert.equal(readDomainEntries({ domain: 'empty' }), null);
    assert.equal(readDomainEntries(null), null);
  });
});

describe('resolveDomainIndexPath', function () {
  it('should resolve an index relative to the RAG root', function () {
    const ragRoot = path.join(os.tmpdir(), 'rag-root-relative');

    const resolved = resolveDomainIndexPath(ragRoot, { name: 'shell', index: 'shell/_index.yaml' });

    assert.equal(resolved, path.join(ragRoot, 'shell', '_index.yaml'));
  });

  it('should reject an index that escapes the RAG root', function () {
    const ragRoot = path.join(os.tmpdir(), 'rag-root-escape');

    const resolved = resolveDomainIndexPath(ragRoot, { name: 'evil', index: '../outside/_index.yaml' });

    assert.equal(resolved, null);
  });
});

describe('RagAdapter query over a generated index', function () {
  function writeGeneratedRag(ragRoot) {
    const domainDir = path.join(ragRoot, 'shell');
    fs.mkdirSync(domainDir, { recursive: true });
    const rootYaml = [
      'rag_meta:',
      '  rag_version: 1.0.0',
      '  level: 0',
      "  generated_at: '2026-12-12T00:00:00.000Z'",
      "  last_verified: '2026-12-12T00:00:00.000Z'",
      '  project_name: adapter-test',
      'domains:',
      '  - name: shell',
      '    path: shell',
      '    index: shell/_index.yaml',
      '    source_path: src/shell',
      '    summary: Window manager and dock of the desktop shell',
      "    last_verified: '2026-12-12T00:00:00.000Z'",
      ''
    ].join('\n');
    const domainYaml = [
      'rag_meta:',
      '  rag_version: 1.0.0',
      '  level: 2',
      '  parent: ../_index.yaml',
      "  last_verified: '2026-12-12T00:00:00.000Z'",
      'domain: shell',
      'source_path: src/shell',
      'summary: Window manager and dock of the desktop shell',
      'children:',
      '  - name: dock.js',
      '    location: src/shell/dock.js',
      '    lines:',
      '      start: 1',
      '      end: 40',
      '    importance: high',
      '    summary: Dock autohide timer and pinned application launcher',
      "    last_verified: '2026-12-12T00:00:00.000Z'",
      ''
    ].join('\n');
    fs.writeFileSync(path.join(ragRoot, '_index.yaml'), rootYaml, 'utf8');
    fs.writeFileSync(path.join(domainDir, '_index.yaml'), domainYaml, 'utf8');
  }

  it('should return the indexed file as a finding for a matching question', async function () {
    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rag-generated-'));
    const ragRoot = path.join(workDir, 'rag');
    const settingsPath = path.join(workDir, 'settings.json');
    writeGeneratedRag(ragRoot);
    const settings = {
      mais_rag: {
        registrations: [
          { name: 'adapter-test', path: ragRoot, index: path.join(ragRoot, '_index.yaml'), active: true }
        ]
      }
    };
    fs.writeFileSync(settingsPath, JSON.stringify(settings), 'utf8');

    let result;
    try {
      const adapter = new RagAdapter({ settingsPath: settingsPath });
      result = await adapter.query('dock autohide');
    } finally {
      fs.rmSync(workDir, { recursive: true, force: true });
    }

    assert.equal(result.status, 'OK');
    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].file, 'src/shell/dock.js');
    assert.deepEqual(result.findings[0].lines, { start: 1, end: 40 });
    assert.equal(result.findings[0].domain, 'shell');
  });
});
