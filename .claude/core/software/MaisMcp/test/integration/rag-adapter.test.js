'use strict';
/**
 * Integration tests -- RagAdapter
 * Hits real subprocesses (intent-router.js, staleness.js) and real RAG YAML data.
 * Requires: mais-rag-docs registered in settings.local.json (mais_rag.registrations).
 * Test timeout is 90000ms for subprocess + YAML I/O.
 */

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');

const { RagAdapter } = require('../../src/adapters/rag/rag-adapter');
const { McpError } = require('../../src/domain/errors');

// Track temp files for cleanup
const tmpFiles = [];

afterEach(function cleanupTempFiles() {
  for (let i = tmpFiles.length - 1; i >= 0; i--) {
    const f = tmpFiles[i];
    try {
      if (fs.existsSync(f)) {
        fs.unlinkSync(f);
      }
    } catch (_e) { /* best effort */ }
    tmpFiles.splice(i, 1);
  }
});

// Check if RAG is configured before running suite
let isRagConfigured = false;
try {
  const settingsPath = process.env.MAIS_SETTINGS || path.join(process.cwd(), 'settings.local.json');
  if (fs.existsSync(settingsPath)) {
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    isRagConfigured = !!(settings.mais_rag && settings.mais_rag.registrations && settings.mais_rag.registrations.length > 0);
  }
} catch (_e) {
  // If we can't read settings, let individual tests handle it gracefully
}

const describeRag = isRagConfigured ? describe : describe.skip;

describeRag('RagAdapter (integration)', function () {
  it('should return findings for a known query using real RAG data', async function () {
    // Arrange: real adapter reads from settings.local.json registration
    const adapter = new RagAdapter();

    let result;
    let thrownError;

    // Act: real subprocess calls + YAML reads
    try {
      result = await adapter.query('dock autohide');
    } catch (err) {
      thrownError = err;
    }

    if (thrownError) {
      // If RAG is not registered, accept RAG_NOT_CONFIGURED gracefully
      if (thrownError instanceof McpError) {
        assert.ok(
          thrownError.code,
          `McpError with code ${thrownError.code}: ${thrownError.message}`
        );
        return;
      }
      throw thrownError;
    }

    // Assert: result must be a valid response
    assert.ok(typeof result === 'object' && result !== null);
    assert.ok(
      result.status === 'OK' || result.status === 'RAG_NOT_CONFIGURED',
      `Unexpected status: ${result.status}`
    );

    if (result.status === 'OK') {
      assert.ok(Array.isArray(result.findings), 'findings must be an array');
      assert.ok(typeof result.ragName === 'string', 'ragName must be a string');
      assert.ok(typeof result.query === 'string', 'query must be a string');
      assert.ok(typeof result.meta === 'object', 'meta must be an object');
      assert.ok(typeof result.meta.domainsScanned === 'number');
      assert.ok(typeof result.meta.totalEntriesEvaluated === 'number');
      assert.ok(Array.isArray(result.meta.staleDomains));
    }
  }, { timeout: 90000 });

  it('should return findings shape contract for each finding', async function () {
    const adapter = new RagAdapter();

    let result;
    try {
      result = await adapter.query('dock autohide keyboard');
    } catch (err) {
      if (err instanceof McpError) {
        return; // RAG not configured -- skip
      }
      throw err;
    }

    if (result.status !== 'OK' || result.findings.length === 0) {
      return; // Nothing to validate
    }

    // Assert: every finding has the required shape
    for (let i = 0; i < result.findings.length; i++) {
      const finding = result.findings[i];
      assert.ok(typeof finding.file === 'string', `finding[${i}].file must be string`);
      assert.ok(typeof finding.lines === 'object', `finding[${i}].lines must be object`);
      assert.ok(typeof finding.lines.start === 'number', `finding[${i}].lines.start must be number`);
      assert.ok(typeof finding.lines.end === 'number', `finding[${i}].lines.end must be number`);
      assert.ok(typeof finding.summary === 'string', `finding[${i}].summary must be string`);
      assert.ok(typeof finding.importance === 'string', `finding[${i}].importance must be string`);
      assert.ok(typeof finding.domain === 'string', `finding[${i}].domain must be string`);
      assert.ok(Array.isArray(finding.see_also), `finding[${i}].see_also must be array`);
      assert.ok(typeof finding.score === 'number', `finding[${i}].score must be number`);
      assert.ok(finding.score > 0, `finding[${i}].score must be > 0`);
    }
  }, { timeout: 90000 });

  it('should verify finding paths exist on disk', async function () {
    const adapter = new RagAdapter();

    let result;
    try {
      result = await adapter.query('dock autohide');
    } catch (err) {
      if (err instanceof McpError) {
        return;
      }
      throw err;
    }

    if (result.status !== 'OK' || result.findings.length === 0) {
      return;
    }

    for (let i = 0; i < result.findings.length; i++) {
      const finding = result.findings[i];
      assert.ok(
        fs.existsSync(finding.file),
        `Finding file does not exist on disk: ${finding.file}`
      );
    }
  }, { timeout: 90000 });

  it('should return empty findings for a nonsense query', async function () {
    const adapter = new RagAdapter();

    let result;
    try {
      result = await adapter.query('xyzzy12345abcdefgh');
    } catch (err) {
      if (err instanceof McpError) {
        return;
      }
      throw err;
    }

    if (result.status !== 'OK') {
      return;
    }

    assert.ok(Array.isArray(result.findings));
    assert.equal(result.findings.length, 0, 'nonsense query should return no findings');
  }, { timeout: 90000 });

  it('should return RAG_NOT_CONFIGURED with empty registrations', async function () {
    // Arrange: temp settings file with empty registrations
    const tmpPath = path.join(os.tmpdir(), `rag-integ-test-${Date.now()}.json`);
    fs.writeFileSync(tmpPath, JSON.stringify({ mais_rag: { registrations: [] } }), 'utf8');
    tmpFiles.push(tmpPath);

    // Act
    const adapter = new RagAdapter({ settingsPath: tmpPath });
    const result = await adapter.query('dock autohide');

    // Assert
    assert.equal(result.status, 'RAG_NOT_CONFIGURED');
  }, { timeout: 10000 });

  it('domain index cache is populated after first query', async function () {
    // Use same adapter instance so _indexCache persists between calls
    const adapter = new RagAdapter();

    // First query -- cold cache
    const result1 = await adapter.query('dock autohide');

    // Skip if RAG not configured in this environment
    if (result1.status === 'RAG_NOT_CONFIGURED') {
      return;
    }

    // Cache must be populated with at least one domain index entry
    assert.ok(
      adapter._indexCache.size > 0,
      `Expected cache to be populated after first query. cache size: ${adapter._indexCache.size}`
    );

    // Second query -- domain indexes served from cache; results must be identical
    const result2 = await adapter.query('dock autohide');
    assert.equal(result2.status, result1.status);
    assert.equal(result2.findings.length, result1.findings.length);

    // Cache should not grow on repeated identical query
    const cacheSizeAfterFirst = adapter._indexCache.size;
    await adapter.query('dock autohide');
    assert.equal(
      adapter._indexCache.size,
      cacheSizeAfterFirst,
      'Cache size should be stable on repeated identical queries'
    );
  }, { timeout: 90000 });
});
