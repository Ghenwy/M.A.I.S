import { z } from 'zod';

export const shellExecSchema = z.object({
  cmd: z.string()
    .min(1, 'cmd is required')
    .max(32, 'cmd too long')
    .regex(/^[a-zA-Z0-9_-]+$/, 'cmd must contain only alphanumeric, underscore, or hyphen'),
  args: z.string().max(32768, 'args too long').optional(),
  cwd: z.string().max(4096, 'cwd too long').optional(),
  // Optional: MaiStack session ID passed by ClaudeCLIAdapter for concurrency limiting.
  sessionId: z.string().max(128).optional(),
});
