import { z } from 'zod';

export const RagMetaL1Schema = z.object({
  rag_version: z.string(),
  level: z.literal(1),
  parent: z.string(),
  last_verified: z.string(),
  staleness_hours: z.number().int().positive().optional(),
});

export const ChildRefL1Schema = z.object({
  name: z.string(),
  path: z.string(),
  index: z.string(),
  source_path: z.string(),
  summary: z.string().min(1),
  last_verified: z.string(),
});

export const Level1Schema = z.object({
  rag_meta: RagMetaL1Schema,
  domain: z.string(),
  source_path: z.string(),
  path_alias: z.string().optional(),
  summary: z.string().min(1),
  children: z.array(ChildRefL1Schema).optional(),
  passive_dirs: z.array(z.string()).optional(),
});

export type Level1 = z.infer<typeof Level1Schema>;
export type ChildRefL1 = z.infer<typeof ChildRefL1Schema>;
export type RagMetaL1 = z.infer<typeof RagMetaL1Schema>;
