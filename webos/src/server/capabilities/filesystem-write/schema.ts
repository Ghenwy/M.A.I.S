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

export const renameSchema = z.object({
  oldPath: z.string().min(1, 'oldPath is required').max(4096, 'path too long'),
  newPath: z.string().min(1, 'newPath is required').max(4096, 'path too long'),
});

export const copySchema = z.object({
  srcPath: z.string().min(1, 'srcPath is required').max(4096, 'path too long'),
  destPath: z.string().min(1, 'destPath is required').max(4096, 'path too long'),
});
