import * as os from 'node:os';
import type { RequestContext } from '../_shared/context.ts';
import { capabilityError, type CapabilityError } from '../_shared/errors.ts';
import { parseBody } from '../_shared/http.ts';
import { ensurePathAllowed } from '../filesystem-read/policy.ts';
import { shellExecSchema } from './schema.ts';

export const ALLOWED_SHELL_COMMANDS = [
  'ls', 'cat', 'grep', 'find', 'git', 'node', 'npm', 'npx', 'pwd', 'echo', 'head', 'tail', 'wc', 'claude',
];

export function normalizeShellArgs(args?: string | string[]): string[] {
  if (!args) {
    return [];
  }

  if (Array.isArray(args)) {
    return args.filter(Boolean);
  }

  return args.split('\x00').filter(Boolean);
}

export interface ValidShellRequest {
  cmd: string;
  args: string[];
  cwd: string;
  sessionId?: string;
}

export type ShellValidationResult =
  | { data: ValidShellRequest }
  | { error: CapabilityError };

export async function validateShellRequest(ctx: RequestContext): Promise<ShellValidationResult> {
  const body = await parseBody(ctx.req);
  const parsed = shellExecSchema.safeParse(body);
  if (!parsed.success) {
    return {
      error: capabilityError(
        'SHELL_INVALID_INPUT',
        400,
        parsed.error.issues[0]?.message || 'Invalid input'
      ),
    };
  }

  if (!ALLOWED_SHELL_COMMANDS.includes(parsed.data.cmd)) {
    return {
      error: capabilityError(
        'SHELL_COMMAND_NOT_ALLOWED',
        403,
        `Command '${parsed.data.cmd}' is not in allowlist`,
        { allowed: ALLOWED_SHELL_COMMANDS }
      ),
    };
  }

  const cwd = parsed.data.cwd || os.homedir();
  const denied = ensurePathAllowed(cwd);
  if (denied) {
    return { error: capabilityError('SHELL_CWD_FORBIDDEN', 403, 'Working directory not allowed') };
  }

  return {
    data: {
      cmd: parsed.data.cmd,
      args: normalizeShellArgs(parsed.data.args),
      cwd,
      sessionId: parsed.data.sessionId,
    },
  };
}
