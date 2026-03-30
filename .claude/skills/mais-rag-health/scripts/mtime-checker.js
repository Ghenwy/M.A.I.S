import { z } from 'zod';
import fs from 'fs';

const InputSchema = z.object({
  filePath: z.string().min(1),
  lastVerified: z.string().min(1),
});

/**
 * Checks if a file has been modified since lastVerified.
 * @param {object} input - { filePath, lastVerified }
 * @returns {Promise<{ changed: boolean, fileMtime: string, lastVerified: string, deltaHours: number }>}
 */
export async function checkMtime(input) {
  const parsed = InputSchema.parse(input);

  let stat;
  try {
    stat = await fs.promises.stat(parsed.filePath);
  } catch (err) {
    const wrapped = new Error(`File not found: ${parsed.filePath}`);
    wrapped.code = 'MTIME_FILE_NOT_FOUND';
    throw wrapped;
  }

  const fileMtimeMs = stat.mtimeMs;
  const lastVerifiedMs = new Date(parsed.lastVerified).getTime();
  const deltaMs = fileMtimeMs - lastVerifiedMs;
  const deltaHours = deltaMs / 3_600_000;
  const changed = fileMtimeMs > lastVerifiedMs;
  const fileMtime = new Date(fileMtimeMs).toISOString();

  return {
    changed,
    fileMtime,
    lastVerified: parsed.lastVerified,
    deltaHours,
  };
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const filePath = process.argv[2];
  const lastVerified = process.argv[3];
  checkMtime({ filePath, lastVerified })
    .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
    .catch(err => {
      console.error(JSON.stringify({ error: err.message, code: err.code ?? 'UNKNOWN' }));
      process.exit(1);
    });
}
