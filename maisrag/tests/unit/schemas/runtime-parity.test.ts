import { describe, it, expect } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { Level0Schema, Level1Schema, Level2Schema, Level3Schema } from '../../../src/domain/schemas/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RUNTIME_SCHEMAS_PATH = resolve(__dirname, '../../../../.claude/skills/mais-rag/scripts/schemas.js');

const TYPED_SCHEMAS = [Level0Schema, Level1Schema, Level2Schema, Level3Schema];

describe('runtime schemas used by the skill scripts', () => {
  for (const level of [0, 1, 2, 3]) {
    it(`should describe level ${level} exactly like the typed schema`, async () => {
      const runtimeModule = await import(RUNTIME_SCHEMAS_PATH);
      const runtimeSchema = runtimeModule.SCHEMA_BY_LEVEL[level];
      const runtimeShape = z.toJSONSchema(runtimeSchema);
      const typedShape = z.toJSONSchema(TYPED_SCHEMAS[level]);
      expect(runtimeShape).toEqual(typedShape);
    });
  }
});
