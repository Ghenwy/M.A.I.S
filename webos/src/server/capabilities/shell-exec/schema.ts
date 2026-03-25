import { z } from 'zod';

const shellArgsSchema = z.union([
  z.string().max(32768, 'args too long'),
  z.array(z.string().max(4096, 'arg too long')).max(256, 'too many args'),
]);

export const shellExecSchema = z.object({
  cmd: z.string()
    .min(1, 'cmd is required')
    .max(32, 'cmd too long')
    .regex(/^[a-zA-Z0-9_-]+$/, 'cmd must contain only alphanumeric, underscore, or hyphen'),
  args: shellArgsSchema.optional(),
  cwd: z.string().max(4096, 'cwd too long').optional(),
  // Optional: MaiStack session ID passed by ClaudeCLIAdapter for concurrency limiting.
  sessionId: z.string().max(128).optional(),
});
