import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import * as yaml from 'js-yaml';

const LevelSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

const ReadInputSchema = z.object({
  filePath: z.string().min(1),
  level: LevelSchema,
});

const WriteInputSchema = z.object({
  filePath: z.string().min(1),
  data: z.record(z.unknown()),
  level: LevelSchema,
});

async function getSchema(level) {
  const schemasPath = new URL('../../../../maisrag/src/domain/schemas/index.js', import.meta.url).pathname;
  const schemas = await import(schemasPath);
  const schemaMap = {
    0: schemas.Level0Schema,
    1: schemas.Level1Schema,
    2: schemas.Level2Schema,
    3: schemas.Level3Schema,
  };
  return schemaMap[level];
}

/**
 * Reads a YAML file and validates it against the level schema.
 * @param {string} filePath
 * @param {0|1|2|3} level
 * @returns {Promise<{ success: true, data: object }>}
 */
export async function readYaml(filePath, level) {
  const parsed = ReadInputSchema.parse({ filePath, level });
  let raw;
  try {
    raw = await fs.promises.readFile(parsed.filePath, 'utf8');
  } catch (err) {
    const wrapped = new Error(`Failed to read YAML: ${err.message}`);
    wrapped.code = 'YAML_IO_ERR_001';
    throw wrapped;
  }

  let doc;
  try {
    doc = yaml.load(raw);
  } catch (err) {
    const wrapped = new Error(`Failed to parse YAML: ${err.message}`);
    wrapped.code = 'YAML_IO_ERR_001';
    throw wrapped;
  }

  const schema = await getSchema(parsed.level);
  let validated;
  try {
    validated = schema.parse(doc);
  } catch (err) {
    const wrapped = new Error(`Schema validation failed for level ${level}: ${err.message}`);
    wrapped.code = 'YAML_IO_ERR_001';
    throw wrapped;
  }

  return { success: true, data: validated };
}

/**
 * Writes an object to a YAML file atomically (write .tmp then rename).
 * @param {string} filePath
 * @param {object} data
 * @param {0|1|2|3} level
 * @returns {Promise<{ success: true, data: object }>}
 */
export async function writeYaml(filePath, data, level) {
  const parsed = WriteInputSchema.parse({ filePath, data, level });
  const schema = await getSchema(parsed.level);

  let validated;
  try {
    validated = schema.parse(parsed.data);
  } catch (err) {
    const wrapped = new Error(`Schema validation failed before write: ${err.message}`);
    wrapped.code = 'YAML_IO_ERR_001';
    throw wrapped;
  }

  const yamlContent = yaml.dump(validated, { lineWidth: 120 });
  const tmpPath = parsed.filePath + '.tmp';

  try {
    const dir = path.dirname(parsed.filePath);
    await fs.promises.mkdir(dir, { recursive: true });
    await fs.promises.writeFile(tmpPath, yamlContent, 'utf8');
    await fs.promises.rename(tmpPath, parsed.filePath);
  } catch (err) {
    try { await fs.promises.unlink(tmpPath); } catch { /* ignore cleanup error */ }
    const wrapped = new Error(`Failed to write YAML: ${err.message}`);
    wrapped.code = 'YAML_IO_ERR_001';
    throw wrapped;
  }

  return { success: true, data: validated };
}

export default { readYaml, writeYaml };

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const op = process.argv[2];
  const filePath = process.argv[3];
  const level = parseInt(process.argv[4] ?? '0', 10);
  if (op === 'read') {
    readYaml(filePath, level)
      .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
      .catch(err => {
        console.error(JSON.stringify({ error: err.message, code: err.code ?? 'UNKNOWN' }));
        process.exit(1);
      });
  } else {
    console.error(JSON.stringify({ error: 'CLI write not supported; use module API', code: 'YAML_IO_ERR_001' }));
    process.exit(1);
  }
}
