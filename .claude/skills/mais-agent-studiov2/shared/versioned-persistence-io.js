'use strict';

const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');

const {
  DEFAULT_PRODUCER,
  VERSION,
  ISSUE_89_TARGETS
} = require('./versioned-persistence-config');
const {
  inferSchemaFromPath,
  isVersionedDocument,
  createVersionedDocument,
  createVersionedJsonlLine
} = require('./versioned-persistence-core');
const {
  validatePayloadForSchema,
  validateVersionedDocument
} = require('./versioned-persistence-validators');
const { migrateLegacyPayload } = require('./versioned-persistence-migrations');

function hasFallbackArg(argsLength) {
  return argsLength >= 2;
}

function prepareDocumentForRead(filePath, value, options = {}) {
  const schema = options.schema || inferSchemaFromPath(filePath);

  if (isVersionedDocument(value)) {
    const validation = validateVersionedDocument(value, { filePath, schema });
    if (!validation.valid && !options.skipValidation) {
      throw new Error(`Invalid versioned document for ${filePath}: ${validation.issues.join('; ')}`);
    }
    return options.unwrap === false ? value : value.data;
  }

  const migrated = migrateLegacyPayload(schema, value);
  const payloadValidation = validatePayloadForSchema(schema, migrated);
  if (!payloadValidation.valid && !options.skipValidation) {
    throw new Error(`Invalid legacy payload for ${filePath}: ${payloadValidation.issues.join('; ')}`);
  }

  if (options.unwrap === false) {
    return createVersionedDocument(migrated, {
      schema,
      producer: options.producer || 'legacy-migrator'
    });
  }
  return migrated;
}

function readVersionedJsonFile(filePath, fallback = null, options = {}) {
  const hasFallback = hasFallbackArg(arguments.length);
  try {
    if (!fs.existsSync(filePath)) {
      return fallback;
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return prepareDocumentForRead(filePath, parsed, options);
  } catch (error) {
    if (hasFallback) {
      return fallback;
    }
    throw new Error(`Failed to read ${filePath}: ${error.message}`);
  }
}

function validateBeforeWrite(filePath, schema, data) {
  const payloadValidation = validatePayloadForSchema(schema, data);
  if (!payloadValidation.valid) {
    throw new Error(`Invalid payload for ${filePath}: ${payloadValidation.issues.join('; ')}`);
  }
}

function ensureDirExists(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function writeVersionedJsonFile(filePath, data, options = {}) {
  const schema = options.schema || inferSchemaFromPath(filePath);
  validateBeforeWrite(filePath, schema, data);

  const envelope = createVersionedDocument(data, {
    schema,
    version: options.version || VERSION,
    producer: options.producer || DEFAULT_PRODUCER,
    generated_at: options.generated_at
  });

  ensureDirExists(filePath);
  const content = JSON.stringify(envelope, null, options.pretty === false ? 0 : 2);
  if (options.atomic === false) {
    fs.writeFileSync(filePath, content, 'utf8');
    return envelope;
  }

  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, content, 'utf8');
  fs.renameSync(tempPath, filePath);
  return envelope;
}

function parseVersionedJsonlLine(line, options = {}) {
  const parsed = JSON.parse(line);
  return prepareDocumentForRead(options.filePath || '', parsed, {
    ...options,
    schema: options.schema || 'generic-line.v1'
  });
}

function appendVersionedJsonl(filePath, data, options = {}) {
  const schema = options.schema || inferSchemaFromPath(filePath);
  validateBeforeWrite(filePath, schema, data);
  ensureDirExists(filePath);
  const line = JSON.stringify(createVersionedJsonlLine(data, {
    schema,
    version: options.version || VERSION,
    producer: options.producer || DEFAULT_PRODUCER
  }));
  fs.appendFileSync(filePath, `${line}\n`, 'utf8');
}

function readVersionedJsonlFile(filePath, options = {}) {
  if (!fs.existsSync(filePath)) {
    return [];
  }

  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    return [];
  }

  const schema = options.schema || inferSchemaFromPath(filePath);
  const items = [];
  for (const line of raw.split('\n')) {
    if (!line.trim()) {
      continue;
    }
    try {
      items.push(parseVersionedJsonlLine(line, {
        ...options,
        schema,
        filePath
      }));
    } catch (error) {
      if (!options.skipInvalid) {
        throw new Error(`Failed to parse ${filePath}: ${error.message}`);
      }
    }
  }
  return items;
}

function migrateVersionedJsonFileInPlace(filePath, options = {}) {
  if (!fs.existsSync(filePath)) {
    return { status: 'missing', path: filePath };
  }

  const schema = options.schema || inferSchemaFromPath(filePath);
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (isVersionedDocument(raw)) {
    const validation = validateVersionedDocument(raw, { filePath, schema });
    return validation.valid
      ? { status: 'compatible', path: filePath, schema }
      : { status: 'invalid', path: filePath, issues: validation.issues };
  }

  const migrated = migrateLegacyPayload(schema, raw);
  writeVersionedJsonFile(filePath, migrated, {
    schema,
    producer: options.producer || 'issue-89-migrator'
  });
  return { status: 'migrated', path: filePath, schema };
}

function migrateVersionedJsonlFileInPlace(filePath, options = {}) {
  if (!fs.existsSync(filePath)) {
    return { status: 'missing', path: filePath };
  }

  const schema = options.schema || inferSchemaFromPath(filePath);
  const rawContent = fs.readFileSync(filePath, 'utf8');
  if (!rawContent.trim()) {
    return { status: 'compatible', path: filePath, schema, lines: 0 };
  }

  const lines = rawContent.split('\n').filter((line) => line.trim().length > 0);
  let hasLegacy = false;
  const output = [];

  for (let index = 0; index < lines.length; index += 1) {
    let parsed;
    try {
      parsed = JSON.parse(lines[index]);
    } catch (error) {
      return { status: 'invalid', path: filePath, issues: [`line ${index + 1}: ${error.message}`] };
    }

    if (isVersionedDocument(parsed)) {
      const validation = validateVersionedDocument(parsed, { filePath, schema });
      if (!validation.valid) {
        return {
          status: 'invalid',
          path: filePath,
          issues: validation.issues.map((issue) => `line ${index + 1}: ${issue}`)
        };
      }
      output.push(JSON.stringify(parsed));
      continue;
    }

    hasLegacy = true;
    const migrated = migrateLegacyPayload(schema, parsed);
    const payloadValidation = validatePayloadForSchema(schema, migrated);
    if (!payloadValidation.valid) {
      return {
        status: 'invalid',
        path: filePath,
        issues: payloadValidation.issues.map((issue) => `line ${index + 1}: ${issue}`)
      };
    }
    output.push(JSON.stringify(createVersionedJsonlLine(migrated, {
      schema,
      producer: options.producer || 'issue-89-migrator'
    })));
  }

  if (!hasLegacy) {
    return { status: 'compatible', path: filePath, schema, lines: lines.length };
  }

  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, `${output.join('\n')}\n`, 'utf8');
  fs.renameSync(tempPath, filePath);
  return { status: 'migrated', path: filePath, schema, lines: lines.length };
}

function auditJsonFile(filePath, schema) {
  if (!fs.existsSync(filePath)) {
    return { status: 'missing', path: filePath, schema };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (isVersionedDocument(raw)) {
      const validation = validateVersionedDocument(raw, { filePath, schema });
      return validation.valid
        ? { status: 'compatible', path: filePath, schema }
        : { status: 'invalid', path: filePath, schema, issues: validation.issues };
    }

    const migrated = migrateLegacyPayload(schema, raw);
    const validation = validatePayloadForSchema(schema, migrated);
    return validation.valid
      ? { status: 'legacy', path: filePath, schema }
      : { status: 'invalid', path: filePath, schema, issues: validation.issues };
  } catch (error) {
    return { status: 'invalid', path: filePath, schema, issues: [error.message] };
  }
}

function auditJsonlFile(filePath, schema) {
  if (!fs.existsSync(filePath)) {
    return { status: 'missing', path: filePath, schema };
  }
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    return { status: 'compatible', path: filePath, schema, lines: 0 };
  }

  let hasLegacy = false;
  const issues = [];
  const lines = raw.split('\n').filter(Boolean);
  for (let index = 0; index < lines.length; index += 1) {
    try {
      const parsed = JSON.parse(lines[index]);
      if (isVersionedDocument(parsed)) {
        const validation = validateVersionedDocument(parsed, { filePath, schema });
        if (!validation.valid) {
          issues.push(...validation.issues.map((issue) => `line ${index + 1}: ${issue}`));
        }
        continue;
      }

      hasLegacy = true;
      const payloadValidation = validatePayloadForSchema(schema, migrateLegacyPayload(schema, parsed));
      if (!payloadValidation.valid) {
        issues.push(...payloadValidation.issues.map((issue) => `line ${index + 1}: ${issue}`));
      }
    } catch (error) {
      issues.push(`line ${index + 1}: ${error.message}`);
    }
  }

  if (issues.length > 0) {
    return { status: 'invalid', path: filePath, schema, lines: lines.length, issues };
  }
  return { status: hasLegacy ? 'legacy' : 'compatible', path: filePath, schema, lines: lines.length };
}

function listFilesRecursive(rootDir) {
  const files = [];
  const stack = [rootDir];

  while (stack.length > 0) {
    const currentDir = stack.pop();
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else {
        files.push(fullPath);
      }
    }
  }

  return files;
}

function auditIssue89Scope(projectRoot, options = {}) {
  const results = [];

  for (const target of ISSUE_89_TARGETS) {
    const fullPath = path.join(projectRoot, target.relativePath);
    const result = target.kind === 'jsonl'
      ? auditJsonlFile(fullPath, target.schema)
      : auditJsonFile(fullPath, target.schema);
    if (result.status === 'missing' && target.optional && !options.includeMissingOptional) {
      continue;
    }
    result.relativePath = target.relativePath;
    results.push(result);
  }

  const snapshotsRoot = path.join(projectRoot, '.claude/Framework/commands/mais_executor/snapshots');
  if (fs.existsSync(snapshotsRoot)) {
    const snapshotFiles = listFilesRecursive(snapshotsRoot).filter((filePath) => filePath.endsWith('.json'));
    for (const snapshotFile of snapshotFiles) {
      const result = auditJsonFile(snapshotFile, 'executor-snapshot.v1');
      result.relativePath = path.relative(projectRoot, snapshotFile).replace(/\\/g, '/');
      results.push(result);
    }
  }

  return results;
}

function migrateIssue89Scope(projectRoot, options = {}) {
  const results = [];

  for (const target of ISSUE_89_TARGETS) {
    const fullPath = path.join(projectRoot, target.relativePath);
    const result = target.kind === 'jsonl'
      ? migrateVersionedJsonlFileInPlace(fullPath, {
        schema: target.schema,
        producer: options.producer || 'issue-89-migrator'
      })
      : migrateVersionedJsonFileInPlace(fullPath, {
        schema: target.schema,
        producer: options.producer || 'issue-89-migrator'
      });
    if (result.status === 'missing' && target.optional && !options.includeMissingOptional) {
      continue;
    }
    result.relativePath = target.relativePath;
    results.push(result);
  }

  const snapshotsRoot = path.join(projectRoot, '.claude/Framework/commands/mais_executor/snapshots');
  if (fs.existsSync(snapshotsRoot)) {
    const snapshotFiles = listFilesRecursive(snapshotsRoot).filter((filePath) => filePath.endsWith('.json'));
    for (const snapshotFile of snapshotFiles) {
      const result = migrateVersionedJsonFileInPlace(snapshotFile, {
        schema: 'executor-snapshot.v1',
        producer: options.producer || 'issue-89-migrator'
      });
      result.relativePath = path.relative(projectRoot, snapshotFile).replace(/\\/g, '/');
      results.push(result);
    }
  }

  return results;
}

function scanForDirectIssue89Writes(projectRoot) {
  const targetLiterals = [
    'agentMemory\\.json',
    'frameworkMemory\\.json',
    'maisMemory\\.json',
    'executor_memory\\.json',
    'history\\.jsonl',
    'rsi-history\\.json',
    'eval-[a-z-]+\\.json',
    'rsi-diagnosis(?:-ai)?\\.json',
    'progress_executor\\.json'
  ].join('|');
  const targetVariables = '[A-Z0-9_]*(?:AGENT_MEMORY|FRAMEWORK_MEMORY|MAIS_MEMORY|EXECUTOR_MEMORY|HISTORY|RSI_HISTORY|EVAL|DIAGNOSIS|PROGRESS_EXECUTOR)[A-Z0-9_]*';
  const allowedFiles = new Set();

  try {
    const command = [
      'rg',
      '--glob', '!**/node_modules/**',
      '--glob', '!**/.git/**',
      '--glob', '!**/test/**',
      '--glob', '!**/__tests__/**',
      '--glob', '!**/*.test.js',
      '--glob', '!**/*.test.ts',
      '-n',
      `(writeFileSync|appendFileSync)\\([^\\n]*(?:${targetLiterals}|${targetVariables})`,
      '.claude',
      'agent-lab',
      'webos'
    ];
    const output = childProcess.execFileSync(command[0], command.slice(1), {
      cwd: projectRoot,
      encoding: 'utf8'
    });

    return output
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const match = line.match(/^([^:]+):(\d+):(.*)$/);
        if (!match) {
          return null;
        }
        const relativePath = match[1].replace(/\\/g, '/');
        return {
          relativePath,
          line: Number(match[2]),
          source: match[3].trim(),
          allowed: allowedFiles.has(relativePath)
        };
      })
      .filter(Boolean);
  } catch (error) {
    if (error.status === 1) {
      return [];
    }
    throw error;
  }
}

function getIssue89Targets() {
  return ISSUE_89_TARGETS.map((target) => ({ ...target }));
}

module.exports = {
  prepareDocumentForRead,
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
  getIssue89Targets,
  listFilesRecursive
};
