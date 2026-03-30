import { z } from 'zod';

export const BreadcrumbNodeSchema = z.object({
  level: z.number().int().min(0).max(3),
  domain: z.string(),
  path: z.string(),
  summary: z.string().min(1),
});

export const FindingSchema = z.object({
  breadcrumb_chain: z.array(BreadcrumbNodeSchema).min(1),
  file: z.string(),
  lines: z.object({ start: z.number().int().min(1), end: z.number().int().min(1) }),
  importance: z.enum(['critical', 'high', 'medium', 'low']),
  extract: z.string().min(1),
  validated: z.boolean(),
  yaml_origin: z.string(),
  see_also_followed: z.array(z.string()).optional(),
});

export type Finding = z.infer<typeof FindingSchema>;
export type BreadcrumbNode = z.infer<typeof BreadcrumbNodeSchema>;
