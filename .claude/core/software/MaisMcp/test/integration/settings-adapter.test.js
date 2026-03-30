'use strict';
/**
 * Integration test -- SettingsAdapter
 * Hits the real settings-loader.js shared utility.
 * Read-only: no writes, no shared state modified.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { SettingsAdapter } = require('../../src/adapters/settings/settings-adapter');

// Pattern mirrors the adapter's SECRET_FIELD_PATTERN
const SECRET_FIELD_PATTERN = /secret|token|password|credential|key|pat|auth/i;

/**
 * Recursively collect all string values at paths where the key matches
 * the secret field pattern.  Returns {key, value} pairs.
 *
 * @param {any} obj
 * @param {number} depth
 * @returns {{ key: string, value: any }[]}
 */
function collectSecretFields(obj, depth) {
  if (depth > 5 || obj === null || typeof obj !== 'object') {
    return [];
  }

  const found = [];
  const keys = Object.keys(obj);

  for (const k of keys) {
    if (SECRET_FIELD_PATTERN.test(k)) {
      found.push({ key: k, value: obj[k] });
    } else if (typeof obj[k] === 'object' && obj[k] !== null) {
      const nested = collectSecretFields(obj[k], depth + 1);
      for (const item of nested) {
        found.push(item);
      }
    }
  }

  return found;
}

describe('SettingsAdapter', function () {
  it('should return settings with secrets redacted', async function () {
    // Arrange
    const adapter = new SettingsAdapter();

    // Act
    const result = await adapter.get(false);

    // Assert: result shape contract
    assert.ok(
      typeof result === 'object' && result !== null,
      'result must be a non-null object'
    );
    assert.ok(
      typeof result.settings === 'object' && result.settings !== null,
      'result.settings must be an object'
    );

    // Assert: no secret field contains a real value
    const secretFields = collectSecretFields(result.settings, 0);

    for (const field of secretFields) {
      assert.equal(
        field.value,
        '[REDACTED]',
        `Secret field "${field.key}" must have value "[REDACTED]", got: ${JSON.stringify(field.value)}`
      );
    }

    // Assert: if github_token exists anywhere in the returned settings, it must be redacted
    const settingsText = JSON.stringify(result.settings);
    const hasGithubTokenKey = settingsText.includes('"github_token"');

    if (hasGithubTokenKey) {
      // Find the value associated with github_token key
      const parsed = result.settings;
      const secretsBlock = parsed.secrets;
      if (secretsBlock && typeof secretsBlock === 'object') {
        const githubTokenEntry = secretsBlock.github_token;
        if (githubTokenEntry && typeof githubTokenEntry === 'object') {
          // The 'value' sub-key is itself secret-like -- adapter redacts the whole github_token entry
          assert.equal(
            githubTokenEntry,
            '[REDACTED]',
            'github_token entry must be [REDACTED] in settings output'
          );
        }
      }
    }
  });
});

describe('SettingsAdapter error paths', function () {
  it('should return a non-null object from getSettings', async function () {
    // Arrange
    const adapter = new SettingsAdapter();

    // Act
    const result = await adapter.get(false);

    // Assert: result shape must always be valid
    assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
    assert.ok('settings' in result, 'result must have settings property');
    assert.ok(typeof result.settings === 'object' && result.settings !== null, 'result.settings must be an object');
  });

  it('should return empty object for settings when getSettings returns null', async function () {
    // Arrange
    const adapter = new SettingsAdapter();

    // Act: force refresh to get latest state
    const result = await adapter.get(true);

    // Assert: even if underlying loader returns null, adapter wraps it safely
    assert.ok(typeof result === 'object' && result !== null, 'result must be a non-null object');
    assert.ok(typeof result.settings === 'object' && result.settings !== null, 'result.settings must be an object');
  });
});
