'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const {
  VERSION,
  DEFAULT_PRODUCER,
  REGISTRY_PATH,
  SCHEMA_BY_FILE
} = require('./versioned-persistence-config');

let registryCache = null;

function stableSortValue(value) {
  if (Array.isArray(value)) {
    return value.map(stableSortValue);
  }
  if (value && typeof value === 'object') {
    const output = {};
    for (const key of Object.keys(value).sort()) {
      const current = value[key];
      if (typeof current !== 'undefined') {
        output[key] = stableSortValue(current);
      }
    }
    return output;
  }
  return value;
}

function stableStringify(value) {
  return JSON.stringify(stableSortValue(value));
}

function buildChecksum(data) {
  return crypto.createHash('sha256').update(stableStringify(data), 'utf8').digest('hex');
}

function getRegistry() {
  if (registryCache) {
    return registryCache;
  }

  const parsed = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  const schemas = Array.isArray(parsed.schemas) ? parsed.schemas : [];
  const byId = new Map();

  for (const schema of schemas) {
    if (schema && typeof schema.id === 'string') {
      byId.set(schema.id, schema);
    }
  }

  registryCache = {
    version: parsed.version || '1.0.0',
    generated_at: parsed.generated_at || null,
    schemas,
    byId
  };
  return registryCache;
}

function getSchemaConfig(schemaId) {
  return getRegistry().byId.get(schemaId) || null;
}

function inferSchemaFromPath(filePath) {
  const base = path.basename(filePath);
  if (SCHEMA_BY_FILE[base]) {
    return SCHEMA_BY_FILE[base];
  }
  if (filePath.includes(`${path.sep}snapshots${path.sep}`) && base.endsWith('.json')) {
    return 'executor-snapshot.v1';
  }
  return 'generic-document.v1';
}

function isVersionedDocument(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    typeof value.schema === 'string' &&
    typeof value.version === 'string' &&
    Object.prototype.hasOwnProperty.call(value, 'data')
  );
}

function unwrapVersionedDocument(value) {
  return isVersionedDocument(value) ? value.data : value;
}

function hasOwn(value, key) {
  return Boolean(value && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, key));
}

function createVersionedDocument(data, options = {}) {
  const schema = options.schema || 'generic-document.v1';
  return {
    schema,
    version: options.version || VERSION,
    producer: options.producer || DEFAULT_PRODUCER,
    generated_at: options.generated_at || new Date().toISOString(),
    checksum: options.checksum || buildChecksum(data),
    data
  };
}

function createVersionedJsonlLine(data, options = {}) {
  return createVersionedDocument(data, {
    schema: options.schema || 'generic-line.v1',
    version: options.version || VERSION,
    producer: options.producer || DEFAULT_PRODUCER
  });
}

module.exports = {
  stableSortValue,
  stableStringify,
  buildChecksum,
  getRegistry,
  getSchemaConfig,
  inferSchemaFromPath,
  isVersionedDocument,
  unwrapVersionedDocument,
  hasOwn,
  createVersionedDocument,
  createVersionedJsonlLine
};
