import { z } from 'zod';

const DEFAULT_STALENESS_HOURS = 72;

const InputSchema = z.object({
  indexData: z.object({
    domains: z.array(z.object({
      name: z.string(),
      last_verified: z.string().optional(),
      staleness_hours: z.number().int().positive().optional(),
    })).optional(),
  }),
  now: z.string().optional(),
});

/**
 * Checks each domain entry for staleness relative to now.
 * @param {object} input - { indexData, now? }
 * @returns {Promise<{ domains: Array<{domain, stale, hoursSinceVerified, stalenessHoursThreshold}> }>}
 */
export async function checkStaleness(input) {
  const parsed = InputSchema.parse(input);
  const nowMs = parsed.now ? new Date(parsed.now).getTime() : Date.now();
  const domains = parsed.indexData.domains ?? [];

  const result = domains.map(domain => {
    const stalenessHoursThreshold = domain.staleness_hours ?? DEFAULT_STALENESS_HOURS;
    const lastVerifiedMs = domain.last_verified ? new Date(domain.last_verified).getTime() : 0;
    const deltaMs = nowMs - lastVerifiedMs;
    const hoursSinceVerified = deltaMs / 3_600_000;
    const stale = hoursSinceVerified > stalenessHoursThreshold;

    return {
      domain: domain.name,
      stale,
      hoursSinceVerified,
      stalenessHoursThreshold,
    };
  });

  return { domains: result };
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const indexDataRaw = process.argv[2];
  const now = process.argv[3];
  let indexData;
  try {
    indexData = JSON.parse(indexDataRaw ?? '{}');
  } catch {
    console.error(JSON.stringify({ error: 'indexData must be valid JSON', code: 'STALENESS_ERR_001' }));
    process.exit(1);
  }
  checkStaleness({ indexData, now })
    .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
    .catch(err => {
      console.error(JSON.stringify({ error: err.message, code: err.code ?? 'UNKNOWN' }));
      process.exit(1);
    });
}
