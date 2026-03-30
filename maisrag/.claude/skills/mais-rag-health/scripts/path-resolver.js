import { z } from 'zod';
import path from 'path';

const InputSchema = z.object({
  domainName: z.string().min(1),
  basePaths: z.object({
    aliases: z.record(z.string()).optional(),
    absolute_fallback: z.string().optional(),
  }),
});

/**
 * Resolves a domain path using aliases or fallback strategy.
 * @param {object} input - { domainName, basePaths }
 * @returns {Promise<{ resolved: string, method: 'alias'|'fallback' }>}
 */
export async function resolveDomainPath(input) {
  const parsed = InputSchema.parse(input);
  const { domainName, basePaths } = parsed;

  const aliasValue = basePaths.aliases?.[domainName];
  if (aliasValue !== undefined) {
    return { resolved: aliasValue, method: 'alias' };
  }

  if (basePaths.absolute_fallback !== undefined) {
    const resolved = basePaths.absolute_fallback + '/' + domainName;
    return { resolved, method: 'fallback' };
  }

  const err = new Error(`Cannot resolve domain path for: ${domainName}`);
  err.code = 'RAG_PATH_ERR_001';
  throw err;
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const domainName = process.argv[2];
  const basePathsRaw = process.argv[3];
  let basePaths;
  try {
    basePaths = JSON.parse(basePathsRaw ?? '{}');
  } catch {
    console.error(JSON.stringify({ error: 'basePaths must be valid JSON', code: 'RAG_PATH_ERR_001' }));
    process.exit(1);
  }
  resolveDomainPath({ domainName, basePaths })
    .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
    .catch(err => {
      console.error(JSON.stringify({ error: err.message, code: err.code ?? 'UNKNOWN' }));
      process.exit(1);
    });
}
