import { z } from 'zod';

export const RagMetaL3Schema = z.object({
  rag_version: z.string(),
  level: z.literal(3),
  parent: z.string(),
  last_verified: z.string(),
  staleness_hours: z.number().int().positive().optional(),
});

export const SectionL3Schema = z.object({
  name: z.string(),
  lines: z.object({ start: z.number().int().min(1), end: z.number().int().min(1) }),
  summary: z.string().min(1),
  exports: z.array(z.string()).optional(),
});

export const FileEntryL3Schema = z.object({
  name: z.string(),
  location: z.string(),
  lines: z.object({ start: z.number().int().min(1), end: z.number().int().min(1) }),
  importance: z.enum(['critical', 'high', 'medium', 'low']),
  summary: z.string().min(1),
  sections: z.array(SectionL3Schema).optional(),
  see_also: z.array(z.string()).optional(),
  exports: z.array(z.string()).optional(),
});

export const Level3Schema = z.object({
  rag_meta: RagMetaL3Schema,
  domain: z.string(),
  source_path: z.string(),
  summary: z.string().min(1),
  files: z.array(FileEntryL3Schema),
  passive_dirs: z.array(z.string()).optional(),
});

export type Level3 = z.infer<typeof Level3Schema>;
export type FileEntryL3 = z.infer<typeof FileEntryL3Schema>;
export type SectionL3 = z.infer<typeof SectionL3Schema>;
export type RagMetaL3 = z.infer<typeof RagMetaL3Schema>;
