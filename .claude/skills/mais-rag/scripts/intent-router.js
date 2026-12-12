import { z } from 'zod';

const STOPWORDS = new Set(['the', 'a', 'an', 'in', 'on', 'at', 'for', 'of', 'to']);

const InputSchema = z.object({
  query: z.string().min(1),
  indexData: z.object({
    domains: z.array(z.object({
      name: z.string(),
      summary: z.string().optional(),
      last_verified: z.string().optional(),
    })).optional(),
  }),
});

/**
 * Prepares context data for agent use. Zero routing decisions.
 * @param {object} input - { query, indexData }
 * @returns {Promise<{ domainSummaries, keyAreas, queryTerms }>}
 */
export async function routeIntent(input) {
  const parsed = InputSchema.parse(input);
  const domains = parsed.indexData.domains ?? [];

  const domainSummaries = domains.map(d => ({
    domain: d.name,
    summary: d.summary ?? '',
    last_verified: d.last_verified ?? '',
  }));

  const queryTerms = parsed.query
    .split(/\s+/)
    .map(t => t.toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter(t => t.length > 0 && !STOPWORDS.has(t));

  const keyAreas = domains
    .filter(d => queryTerms.some(term => d.name.toLowerCase().includes(term)))
    .map(d => d.name);

  return { domainSummaries, keyAreas, queryTerms };
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const query = process.argv[2];
  const indexDataRaw = process.argv[3];
  let indexData;
  try {
    indexData = JSON.parse(indexDataRaw ?? '{}');
  } catch {
    console.error(JSON.stringify({ error: 'indexData must be valid JSON', code: 'ROUTER_ERR_001' }));
    process.exit(1);
  }
  routeIntent({ query, indexData })
    .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
    .catch(err => {
      console.error(JSON.stringify({ error: err.message, code: err.code ?? 'UNKNOWN' }));
      process.exit(1);
    });
}
