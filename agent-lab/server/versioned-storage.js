import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const shared = require('../../.claude/core/scripts/shared/versioned-persistence.js');

export const VERSION = shared.VERSION;
export const SCHEMA_BY_FILE = shared.SCHEMA_BY_FILE;

export function inferSchemaFromPath(filePath) {
  return shared.inferSchemaFromPath(filePath);
}

export function isVersionedDocument(value) {
  return shared.isVersionedDocument(value);
}

export function unwrapVersionedDocument(value) {
  return shared.unwrapVersionedDocument(value);
}

export function createVersionedDocument(data, options = {}) {
  return shared.createVersionedDocument(data, {
    producer: options.producer ?? 'mais-agent-lab',
    ...options,
  });
}

export function readVersionedJsonFile(filePath, fallback = null, options = {}) {
  return shared.readVersionedJsonFile(filePath, fallback, options);
}

export function writeVersionedJsonFile(filePath, value, options = {}) {
  return shared.writeVersionedJsonFile(filePath, value, {
    producer: options.producer ?? 'mais-agent-lab',
    ...options,
  });
}

export function appendVersionedJsonl(filePath, value, options = {}) {
  return shared.appendVersionedJsonl(filePath, value, {
    producer: options.producer ?? 'mais-agent-lab',
    ...options,
  });
}

export function readVersionedJsonl(filePath, options = {}) {
  return shared.readVersionedJsonlFile(filePath, options);
}

export function readVersionedJsonlFile(filePath, options = {}) {
  return shared.readVersionedJsonlFile(filePath, options);
}

export function migrateVersionedJsonFileInPlace(filePath, options = {}) {
  return shared.migrateVersionedJsonFileInPlace(filePath, options);
}

export function migrateVersionedJsonlFileInPlace(filePath, options = {}) {
  return shared.migrateVersionedJsonlFileInPlace(filePath, options);
}
