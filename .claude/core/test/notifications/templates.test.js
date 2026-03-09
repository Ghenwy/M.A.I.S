'use strict';
/**
 * templates.test.js
 * Unit tests for MAIS+ notification templates.js
 * Coverage: escapeHtml, esc, line, joinParts, renderTemplate, 21 TEMPLATES (security focus)
 *
 * @version 1.0.0
 */

const assert = require('assert');
const { TEMPLATES, renderTemplate, escapeHtml } = require('../../scripts/notifications/templates');

let passed = 0;
let failed = 0;
const tests = [];

function test(name, fn) { tests.push({ name, fn }); }

// ---------------------------------------------------------------------------
// escapeHtml
// ---------------------------------------------------------------------------

test('escapeHtml: escapes &', () => {
  assert.strictEqual(escapeHtml('a & b'), 'a &amp; b');
});

test('escapeHtml: escapes <', () => {
  assert.strictEqual(escapeHtml('<script>'), '&lt;script&gt;');
});

test('escapeHtml: escapes > ', () => {
  assert.strictEqual(escapeHtml('1 > 0'), '1 &gt; 0');
});

test('escapeHtml: escapes combined XSS payload', () => {
  const payload = '<img src=x onerror="alert(1)">';
  const result = escapeHtml(payload);
  assert.ok(!result.includes('<img'), 'should not contain raw <img');
  assert.ok(!result.includes('>'), 'should not contain raw >');
  assert.ok(result.includes('&lt;img'), 'should have escaped tag');
});

test('escapeHtml: coerces number to string', () => {
  assert.strictEqual(escapeHtml(42), '42');
});

test('escapeHtml: coerces null to string', () => {
  assert.strictEqual(escapeHtml(null), 'null');
});

test('escapeHtml: plain string unchanged', () => {
  assert.strictEqual(escapeHtml('hello world'), 'hello world');
});

// ---------------------------------------------------------------------------
// renderTemplate: known event types
// ---------------------------------------------------------------------------

test('renderTemplate: task.completed contains agent name', () => {
  const result = renderTemplate('task.completed', { agent: 'mais_back_one', duration: '2m' });
  assert.ok(result.includes('mais_back_one'), 'should include agent name');
  assert.ok(result.includes('[OK]'), 'should have [OK] prefix');
});

test('renderTemplate: task.completed escapes XSS in agent field', () => {
  const result = renderTemplate('task.completed', { agent: '<script>alert(1)</script>' });
  assert.ok(!result.includes('<script>'), 'script tag must be escaped');
  assert.ok(result.includes('&lt;script&gt;'), 'should have escaped form');
});

test('renderTemplate: task.failed escapes XSS in error field', () => {
  const result = renderTemplate('task.failed', { agent: 'test', error: '<b>injection</b>' });
  assert.ok(!result.includes('<b>injection</b>'), 'raw injection must not appear');
  assert.ok(result.includes('[FAIL]'), 'should have [FAIL] prefix');
});

test('renderTemplate: agent.dispatched truncates task at 320 chars', () => {
  const longTask = 'x'.repeat(500);
  const result = renderTemplate('agent.dispatched', { agent: 'mais_front_one', task: longTask });
  assert.ok(result.includes('x'.repeat(320)), 'should include first 320 chars');
  assert.ok(!result.includes('x'.repeat(321)), 'should not include char 321+');
});

test('renderTemplate: agent.completed truncates task at 2000 chars', () => {
  const longTask = 'a'.repeat(2500);
  const result = renderTemplate('agent.completed', { agent: 'test', status: 'OK', task: longTask });
  assert.ok(result.includes('a'.repeat(2000)), 'should include first 2000 chars');
  assert.ok(!result.includes('a'.repeat(2001)), 'should not include char 2001+');
});

test('renderTemplate: error.critical escapes code and message', () => {
  const result = renderTemplate('error.critical', {
    code: '<XSSCODE>',
    message: '<xss>crash</xss>',
    module: 'core'
  });
  assert.ok(!result.includes('<XSSCODE>'), 'code must be escaped');
  assert.ok(!result.includes('<xss>crash</xss>'), 'raw message injection must not appear');
  assert.ok(result.includes('&lt;xss&gt;'), 'message should appear in escaped form');
  assert.ok(result.includes('[FAIL]'), 'should have [FAIL] prefix');
});

test('renderTemplate: git.commit_complete includes hash and message', () => {
  const result = renderTemplate('git.commit_complete', {
    hash: 'abc1234',
    message: 'feat: add feature',
    branch: 'main'
  });
  assert.ok(result.includes('abc1234'), 'should include hash');
  assert.ok(result.includes('feat: add feature'), 'should include message');
  assert.ok(result.includes('[GIT]'), 'should have [GIT] prefix');
});

test('renderTemplate: test.suite_passed shows counts', () => {
  const result = renderTemplate('test.suite_passed', { suite: 'notifications', passed: 15, failed: 0 });
  assert.ok(result.includes('15'), 'should include passed count');
  assert.ok(result.includes('[OK]'), 'should have [OK] prefix');
});

test('renderTemplate: framework.started escapes version field', () => {
  const result = renderTemplate('framework.started', {
    version: '<evil>10.3.2</evil>',
    env: 'development',
    time: '2026-01-01T00:00:00Z'
  });
  assert.ok(!result.includes('<evil>'), 'version must be escaped');
  assert.ok(result.includes('[SYSTEM]'), 'should have [SYSTEM] prefix');
});

test('renderTemplate: task.waiting_input escapes question field', () => {
  const result = renderTemplate('task.waiting_input', {
    question: '<script>steal()</script>',
    since: '2026-01-01T00:00:00Z'
  });
  assert.ok(!result.includes('<script>'), 'question must be escaped');
  assert.ok(result.includes('[WAIT]'), 'should have [WAIT] prefix');
});

test('renderTemplate: build.failed escapes error field', () => {
  const result = renderTemplate('build.failed', {
    project: 'webos',
    error: '<img src=x onerror=alert(1)>'
  });
  assert.ok(!result.includes('<img'), 'raw img tag must be escaped');
  assert.ok(result.includes('[FAIL]'), 'should have [FAIL] prefix');
});

// ---------------------------------------------------------------------------
// renderTemplate: all 21 event types render without throwing
// ---------------------------------------------------------------------------

const EVENT_TYPES = Object.keys(TEMPLATES);

test('TEMPLATES has 21 event types', () => {
  assert.strictEqual(EVENT_TYPES.length, 21, `expected 21, got ${EVENT_TYPES.length}: ${EVENT_TYPES.join(', ')}`);
});

test('renderTemplate: all 21 templates render with empty payload', () => {
  const errors = [];
  for (const eventType of EVENT_TYPES) {
    try {
      const result = renderTemplate(eventType, {});
      assert.ok(typeof result === 'string' && result.length > 0, `${eventType} returned empty string`);
    } catch (e) {
      errors.push(`${eventType}: ${e.message}`);
    }
  }
  assert.strictEqual(errors.length, 0, `Templates threw errors: ${errors.join('; ')}`);
});

// ---------------------------------------------------------------------------
// renderTemplate: fallback for unknown event type
// ---------------------------------------------------------------------------

test('renderTemplate: unknown event type returns generic fallback', () => {
  const result = renderTemplate('custom.unknown', { foo: 'bar' });
  assert.ok(result.includes('[SYSTEM]'), 'should use [SYSTEM] prefix');
  assert.ok(result.includes('custom.unknown'), 'should include event type');
});

test('renderTemplate: unknown event type escapes eventType XSS', () => {
  const result = renderTemplate('<img src=x>', {});
  assert.ok(!result.includes('<img src=x>'), 'eventType must be escaped in fallback');
});

test('renderTemplate: null payload handled without throw', () => {
  let result;
  assert.doesNotThrow(() => { result = renderTemplate('task.completed', null); });
  assert.ok(typeof result === 'string');
});

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

(async () => {
  for (const t of tests) {
    try {
      t.fn();
      passed++;
      console.log(`[PASS] ${t.name}`);
    } catch (e) {
      failed++;
      console.error(`[FAIL] ${t.name}: ${e.message}`);
    }
  }

  console.log(`\nPassed: ${passed} | Failed: ${failed} | Total: ${passed + failed}`);
  if (failed > 0) process.exit(1);
})();
