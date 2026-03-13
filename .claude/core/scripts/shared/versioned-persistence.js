'use strict';

const {
  VERSION,
  SCHEMAS_DIR,
  REGISTRY_PATH,
  SCHEMA_BY_FILE,
  ISSUE_89_TARGETS
} = require('./versioned-persistence-config');
const {
  stableStringify,
  buildChecksum,
  getRegistry,
  getSchemaConfig,
  inferSchemaFromPath,
  isVersionedDocument,
  unwrapVersionedDocument,
  createVersionedDocument,
  createVersionedJsonlLine
} = require('./versioned-persistence-core');
const {
  validatePayloadForSchema,
  validateVersionedDocument
} = require('./versioned-persistence-validators');
const { migrateLegacyPayload } = require('./versioned-persistence-migrations');
const {
  readVersionedJsonFile,
  writeVersionedJsonFile,
  parseVersionedJsonlLine,
  appendVersionedJsonl,
  readVersionedJsonlFile,
  migrateVersionedJsonFileInPlace,
  migrateVersionedJsonlFileInPlace,
  auditIssue89Scope,
  migrateIssue89Scope,
  scanForDirectIssue89Writes,
  getIssue89Targets
} = require('./versioned-persistence-io');

module.exports = {
  VERSION,
  SCHEMAS_DIR,
  REGISTRY_PATH,
  SCHEMA_BY_FILE,
  ISSUE_89_TARGETS,
  stableStringify,
  buildChecksum,
  getRegistry,
  getSchemaConfig,
  inferSchemaFromPath,
  isVersionedDocument,
  unwrapVersionedDocument,
  validatePayloadForSchema,
  validateVersionedDocument,
  createVersionedDocument,
  readVersionedJsonFile,
  writeVersionedJsonFile,
  createVersionedJsonlLine,
  appendVersionedJsonl,
  parseVersionedJsonlLine,
  readVersionedJsonlFile,
  migrateLegacyPayload,
  migrateVersionedJsonFileInPlace,
  migrateVersionedJsonlFileInPlace,
  auditIssue89Scope,
  migrateIssue89Scope,
  scanForDirectIssue89Writes,
  getIssue89Targets
};
