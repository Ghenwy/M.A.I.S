// Runtime schemas for the RAG index files, in plain JavaScript so the skill scripts can validate
// without a TypeScript loader. They mirror maisrag/src/domain/schemas/level-{0,1,2,3}.ts;
// maisrag/tests/unit/schemas/runtime-parity.test.ts fails if the two drift apart.
import { z } from 'zod';

const LinesSchema = z.object({
  start: z.number().int().min(1),
  end: z.number().int().min(1),
});

const ImportanceSchema = z.enum(['critical', 'high', 'medium', 'low']);

function metaSchema(level, extra) {
  const base = {
    rag_version: z.string(),
    level: z.literal(level),
    ...extra,
    last_verified: z.string(),
    staleness_hours: z.number().int().positive().optional(),
  };
  return z.object(base);
}

const DomainRefSchema = z.object({
  name: z.string(),
  path: z.string(),
  index: z.string(),
  source_path: z.string(),
  summary: z.string().min(1),
  last_verified: z.string(),
  staleness_hours: z.number().int().positive().optional(),
});

export const Level0Schema = z.object({
  rag_meta: z.object({
    rag_version: z.string(),
    level: z.literal(0),
    generated_at: z.string(),
    last_verified: z.string(),
    project_name: z.string(),
    staleness_hours: z.number().int().positive().optional(),
  }),
  base_paths: z.object({
    aliases: z.record(z.string(), z.string()).optional(),
    absolute_fallback: z.string().optional(),
  }).optional(),
  domains: z.array(DomainRefSchema),
  passive_dirs: z.array(z.string()).optional(),
});

const ChildRefL1Schema = z.object({
  name: z.string(),
  path: z.string(),
  index: z.string(),
  source_path: z.string(),
  summary: z.string().min(1),
  last_verified: z.string(),
});

export const Level1Schema = z.object({
  rag_meta: metaSchema(1, { parent: z.string() }),
  domain: z.string(),
  source_path: z.string(),
  path_alias: z.string().optional(),
  summary: z.string().min(1),
  children: z.array(ChildRefL1Schema).optional(),
  passive_dirs: z.array(z.string()).optional(),
});

const SectionRefSchema = z.object({
  name: z.string(),
  lines: LinesSchema,
  summary: z.string().min(1),
});

const ChildRefL2Schema = z.object({
  name: z.string(),
  location: z.string(),
  lines: LinesSchema,
  importance: ImportanceSchema,
  summary: z.string().min(1),
  last_verified: z.string().optional(),
  sections: z.array(SectionRefSchema).optional(),
  see_also: z.array(z.string()).optional(),
});

export const Level2Schema = z.object({
  rag_meta: metaSchema(2, { parent: z.string() }),
  domain: z.string(),
  source_path: z.string(),
  summary: z.string().min(1),
  children: z.array(ChildRefL2Schema).optional(),
  passive_dirs: z.array(z.string()).optional(),
});

const SectionL3Schema = z.object({
  name: z.string(),
  lines: LinesSchema,
  summary: z.string().min(1),
  exports: z.array(z.string()).optional(),
});

const FileEntryL3Schema = z.object({
  name: z.string(),
  location: z.string(),
  lines: LinesSchema,
  importance: ImportanceSchema,
  summary: z.string().min(1),
  sections: z.array(SectionL3Schema).optional(),
  see_also: z.array(z.string()).optional(),
  exports: z.array(z.string()).optional(),
});

export const Level3Schema = z.object({
  rag_meta: metaSchema(3, { parent: z.string() }),
  domain: z.string(),
  source_path: z.string(),
  summary: z.string().min(1),
  files: z.array(FileEntryL3Schema),
  passive_dirs: z.array(z.string()).optional(),
});

export const SCHEMA_BY_LEVEL = {
  0: Level0Schema,
  1: Level1Schema,
  2: Level2Schema,
  3: Level3Schema,
};
