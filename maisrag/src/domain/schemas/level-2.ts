import { z } from 'zod';

export const RagMetaL2Schema = z.object({
  rag_version: z.string(),
  level: z.literal(2),
  parent: z.string(),
  last_verified: z.string(),
  staleness_hours: z.number().int().positive().optional(),
});

export const SectionRefSchema = z.object({
  name: z.string(),
  lines: z.object({ start: z.number().int().min(1), end: z.number().int().min(1) }),
  summary: z.string().min(1),
});

export const ChildRefL2Schema = z.object({
  name: z.string(),
  location: z.string(),
  lines: z.object({ start: z.number().int().min(1), end: z.number().int().min(1) }),
  importance: z.enum(['critical', 'high', 'medium', 'low']),
  summary: z.string().min(1),
  last_verified: z.string().optional(),
  sections: z.array(SectionRefSchema).optional(),
  see_also: z.array(z.string()).optional(),
});

export const Level2Schema = z.object({
  rag_meta: RagMetaL2Schema,
  domain: z.string(),
  source_path: z.string(),
  summary: z.string().min(1),
  children: z.array(ChildRefL2Schema).optional(),
  passive_dirs: z.array(z.string()).optional(),
});

export type Level2 = z.infer<typeof Level2Schema>;
export type ChildRefL2 = z.infer<typeof ChildRefL2Schema>;
export type SectionRef = z.infer<typeof SectionRefSchema>;
export type RagMetaL2 = z.infer<typeof RagMetaL2Schema>;
