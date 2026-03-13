import { z } from 'zod';

export const writeSchema = z.object({
  path: z.string().min(1, 'path is required').max(4096, 'path too long'),
  content: z.string().max(1048576, 'content too large (max 1MB)').optional(),
});

export const mkdirSchema = z.object({
  path: z.string().min(1, 'path is required').max(4096, 'path too long'),
});

export const deleteSchema = z.object({
  path: z.string().min(1, 'path is required').max(4096, 'path too long'),
});

export const appendSchema = z.object({
  path: z.string().min(1, 'path is required').max(4096, 'path too long'),
  content: z.string().max(1048576, 'content too large (max 1MB)').optional(),
});
