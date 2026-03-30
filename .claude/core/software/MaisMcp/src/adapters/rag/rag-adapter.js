'use strict';
/**
 * MaisMcp - RagAdapter
 * Fast YAML traversal for mais_rag_query. Resolves RAG registry from settings,
 * reads hierarchical YAML indexes, scores domains+entries against query terms,
 * and returns top-N findings with exact file paths and line ranges.
 *
 * Architecture: MCP fast path (0 agents). Full agentic path -> /mais-rag-use skill.
 * Fallback condition: findings.length === 0 -> agent invokes /mais-rag-use.
 * Pattern: health-adapter.js (spawnWithTimeout + lazy loader).
 */

const path = require('path');
const fs = require('fs');
const { spawnWithTimeout } = require('../../shared/subprocess-runner');
const { createAdapterError } = require('../../domain/errors');
const { SUBPROCESS_TIMEOUT_MS } = require('../../shared/constants');
const { makeLazyLoader } = require('../../shared/lazy-loader');
const logger = require('../../shared/logger');

// Resolve project root: 7 levels up from this file
// __dirname = .../MaisMcp/src/adapters/rag/
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');

const SETTINGS_LOADER_PATH = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'scripts',
  'shared',
  'settings-loader'
);

const YAML_LOADER_PATH = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'core',
  'scripts',
  'shared',
  'yaml-loader'
);

const INTENT_ROUTER_SCRIPT = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'skills',
  'mais-rag-use',
  'scripts',
  'intent-router.js'
);

const STALENESS_SCRIPT = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'skills',
  'mais-rag-use',
  'scripts',
  'staleness.js'
);

const MAX_DOMAINS = 3;
const MAX_FINDINGS = 5;
const IMPORTANCE_WEIGHT = { critical: 4, high: 3, medium: 2, low: 1 };
const CACHE_MAX_SIZE = 50;
const CACHE_TTL_MS = 300000; // 5 minutes

// ─── lazy loaders ─────────────────────────────────────────────────────────────

const loadSettingsModule = makeLazyLoader(SETTINGS_LOADER_PATH, 'settings-loader');

const loadYamlModule = makeLazyLoader(YAML_LOADER_PATH, 'yaml-loader');

// ─── settings reader ──────────────────────────────────────────────────────────

/**
 * Read mais_rag.registrations from settings.
 *
 * @param {string|null} overridePath - Optional settings file path (for testing)
 * @returns {Array<{name: string, path: string, index: string, active: boolean}>}
 */
function readRegistrations(overridePath) {
  if (overridePath) {
    let raw;
    try {
      raw = fs.readFileSync(overridePath, 'utf8');
    } catch (_err) {
      return [];
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (_err) {
      return [];
    }

    return (parsed.mais_rag && parsed.mais_rag.registrations) || [];
  }

  const loader = loadSettingsModule();
  const settings = loader.getSettings(false);
  return (settings && settings.mais_rag && settings.mais_rag.registrations) || [];
}

// ─── pure scoring helpers ─────────────────────────────────────────────────────

/**
 * Build indexData shape expected by intent-router.js and staleness.js.
 *
 * @param {object} rootIndex - Parsed L0 _index.yaml
 * @returns {{ domains: Array<{name: string, summary: string, last_verified: string}> }}
 */
function buildIndexData(rootIndex) {
  const domains = (rootIndex.domains || []).map(function mapDomain(d) {
    return {
      name: d.name || '',
      summary: d.summary || '',
      last_verified: d.last_verified || ''
    };
  });
  return { domains: domains };
}

/**
 * Score and rank domains against query terms.
 * +10 if domain.name appears in keyAreas.
 * +1 per queryTerm found (case-insensitive) in domain.name or domain.summary.
 * Returns top MAX_DOMAINS with score > 0, sorted by score DESC.
 *
 * @param {Array<object>} domains - rootIndex.domains array
 * @param {string[]} queryTerms - Cleaned terms from intent-router
 * @param {string[]} keyAreas - Domain names that are primary candidates
 * @returns {Array<object>} Top-scored domain entries (original domain objects + score)
 */
function scoreDomains(domains, queryTerms, keyAreas) {
  const keyAreaSet = new Set((keyAreas || []).map(function lower(k) {
    return k.toLowerCase();
  }));

  const scored = domains.map(function scoreDomain(domain) {
    const nameLower = (domain.name || '').toLowerCase();
    const summaryLower = (domain.summary || '').toLowerCase();

    let score = keyAreaSet.has(nameLower) ? 10 : 0;

    for (let i = 0; i < queryTerms.length; i++) {
      const term = queryTerms[i];
      if (nameLower.includes(term) || summaryLower.includes(term)) {
        score += 1;
      }
    }

    return Object.assign({}, domain, { _score: score });
  });

  const filtered = scored.filter(function hasScore(d) {
    return d._score > 0;
  });

  filtered.sort(function descScore(a, b) {
    return b._score - a._score;
  });

  return filtered.slice(0, MAX_DOMAINS);
}

/**
 * Score and rank entries within a domain index against query terms.
 * +1 per queryTerm in entry.summary (case-insensitive).
 * +1 per queryTerm in path basename (case-insensitive).
 * Returns entries with score > 0, enriched with domain name and importance weight.
 *
 * @param {Array<object>} entries - L2 _index.yaml entries array
 * @param {string[]} queryTerms - Cleaned terms from intent-router
 * @param {string} domainName - Domain identifier to attach to each entry
 * @returns {Array<object>} Scored entries (original entry objects enriched)
 */
function scoreEntries(entries, queryTerms, domainName) {
  const scored = entries.map(function scoreEntry(entry) {
    const summaryLower = (entry.summary || '').toLowerCase();
    const basenameLower = path.basename(entry.path || '').toLowerCase();

    let score = 0;

    for (let i = 0; i < queryTerms.length; i++) {
      const term = queryTerms[i];
      if (summaryLower.includes(term)) {
        score += 1;
      }
      if (basenameLower.includes(term)) {
        score += 1;
      }
    }

    const importanceWeight = IMPORTANCE_WEIGHT[entry.importance] || 0;

    return Object.assign({}, entry, {
      _domain: domainName,
      _score: score,
      _importanceWeight: importanceWeight
    });
  });

  return scored.filter(function hasScore(e) {
    return e._score > 0;
  });
}

/**
 * Map a scored internal entry to the public finding shape.
 *
 * @param {object} entry - Scored entry with _domain, _score
 * @returns {{ file, lines, summary, importance, domain, see_also, score }}
 */
function mapFinding(entry) {
  return {
    file: entry.path || '',
    lines: entry.lines || { start: 1, end: 1 },
    summary: entry.summary || '',
    importance: entry.importance || 'low',
    domain: entry._domain || '',
    see_also: entry.see_also || [],
    score: entry._score || 0
  };
}

// ─── adapter class ────────────────────────────────────────────────────────────

class RagAdapter {
  /**
   * @param {{ settingsPath?: string }} [options]
   *   settingsPath: optional override for testing (bypasses settings-loader).
   */
  constructor(options) {
    this._settingsPath = (options && options.settingsPath) || null;
    this._indexCache = new Map();
  }

  /**
   * Return cached domain index if present and not expired.
   *
   * @param {string} absolutePath
   * @returns {object|null}
   */
  _getCachedIndex(absolutePath) {
    const entry = this._indexCache.get(absolutePath);
    if (!entry) {
      return null;
    }
    const elapsed = Date.now() - entry.timestamp;
    if (elapsed > CACHE_TTL_MS) {
      this._indexCache.delete(absolutePath);
      return null;
    }
    return entry.data;
  }

  /**
   * Store domain index in cache. Evicts oldest entry when at capacity.
   *
   * @param {string} absolutePath
   * @param {object} data
   */
  _setCachedIndex(absolutePath, data) {
    if (this._indexCache.size >= CACHE_MAX_SIZE) {
      const firstKey = this._indexCache.keys().next().value;
      this._indexCache.delete(firstKey);
    }
    this._indexCache.set(absolutePath, { data: data, timestamp: Date.now() });
  }

  /**
   * Select which RAG registration to use based on optional ragName.
   *
   * @param {Array<object>} registrations - Full registrations list
   * @param {string|undefined} ragName - Optional explicit target name
   * @returns {{ targetRag?: object, status?: string, ragName?: string }}
   */
  _resolveTargetRag(registrations, ragName) {
    if (ragName) {
      const found = registrations.find(function matchName(r) {
        return r.name === ragName;
      });
      if (!found) {
        return { status: 'RAG_NOT_FOUND', ragName: ragName };
      }
      return { targetRag: found };
    }

    const activeRag = registrations.find(function matchActive(r) {
      return r.active;
    });
    const targetRag = activeRag || registrations[0];
    return { targetRag: targetRag };
  }

  /**
   * Spawn intent-router.js and staleness.js in PARALLEL using Promise.allSettled.
   * Intent failure is fatal; staleness failure is non-blocking (returns empty domains).
   *
   * @param {object} rootIndex - Parsed L0 _index.yaml
   * @param {string} queryText - User query
   * @returns {Promise<{ intentResult: object|undefined, stalenessResult: object }>}
   */
  async _spawnIntentAndStaleness(rootIndex, queryText) {
    const indexData = buildIndexData(rootIndex);
    const indexDataJson = JSON.stringify(indexData);

    const [intentSettled, stalenessSettled] = await Promise.allSettled([
      spawnWithTimeout(
        'node',
        [INTENT_ROUTER_SCRIPT, queryText, indexDataJson],
        { cwd: FRAMEWORK_ROOT, timeout: SUBPROCESS_TIMEOUT_MS, parseJson: true }
      ),
      spawnWithTimeout(
        'node',
        [STALENESS_SCRIPT, indexDataJson],
        { cwd: FRAMEWORK_ROOT, timeout: SUBPROCESS_TIMEOUT_MS, parseJson: true }
      )
    ]);

    if (intentSettled.status === 'rejected') {
      throw createAdapterError('Intent router subprocess failed: ' + intentSettled.reason.message);
    }

    const intentResult = intentSettled.value && intentSettled.value.parsed;
    let stalenessResult;
    if (stalenessSettled.status === 'fulfilled') {
      stalenessResult = (stalenessSettled.value && stalenessSettled.value.parsed) || { domains: [] };
    } else {
      logger.warn('Staleness check failed (non-blocking)', { error: stalenessSettled.reason.message });
      stalenessResult = { domains: [] };
    }

    return { intentResult: intentResult, stalenessResult: stalenessResult };
  }

  /**
   * Load each domain index and score its entries against query terms.
   * Includes path traversal guard: skips any domain whose resolved index
   * path falls outside ragPath.
   *
   * @param {Array<object>} domains - rootIndex.domains (pre-scored or full list)
   * @param {string[]} queryTerms - Cleaned terms from intent-router
   * @param {string[]} keyAreas - Domain names that are primary candidates
   * @param {string} ragPath - Absolute RAG root path (traversal boundary)
   * @returns {{ allScoredEntries: Array<object>, totalEntriesEvaluated: number }}
   */
  _scoreDomainEntries(domains, queryTerms, keyAreas, ragPath) {
    const yamlLoader = loadYamlModule();
    let allScoredEntries = [];
    let totalEntriesEvaluated = 0;

    let scoredDomains = scoreDomains(domains, queryTerms, keyAreas);
    if (scoredDomains.length === 0) {
      scoredDomains = domains;
    }

    for (let i = 0; i < scoredDomains.length; i++) {
      const domain = scoredDomains[i];
      const domainIndexRelative = domain.index || path.join(domain.path, '_index.yaml');
      const domainIndexPath = path.join(ragPath, domainIndexRelative);

      const ragRootNormalized = path.resolve(ragPath);
      const resolvedPath = path.resolve(domainIndexPath);
      const pathSeparator = path.sep;
      if (!resolvedPath.startsWith(ragRootNormalized + pathSeparator)) {
        continue;
      }

      let domainIndex = this._getCachedIndex(resolvedPath);
      if (!domainIndex) {
        domainIndex = yamlLoader.loadYaml(resolvedPath);
        if (domainIndex) {
          this._setCachedIndex(resolvedPath, domainIndex);
        }
      }

      if (!domainIndex || !Array.isArray(domainIndex.entries)) {
        continue;
      }

      totalEntriesEvaluated += domainIndex.entries.length;
      const scored = scoreEntries(domainIndex.entries, queryTerms, domain.name);
      allScoredEntries = allScoredEntries.concat(scored);
    }

    return { allScoredEntries: allScoredEntries, totalEntriesEvaluated: totalEntriesEvaluated };
  }

  /**
   * Query RAG via fast YAML traversal. Zero agents, zero grep/glob.
   * Returns findings: [] when no terms match -- agent should fallback to /mais-rag-use.
   *
   * @param {string} queryText - User query
   * @param {string|undefined} ragName - Optional RAG name to target
   * @returns {Promise<{status: string, ragName?: string, ragPath?: string, query?: string, findings?: object[], meta?: object}>}
   */
  async query(queryText, ragName) {
    let registrations;
    try {
      registrations = readRegistrations(this._settingsPath);
    } catch (err) {
      throw createAdapterError('Failed to read RAG registrations: ' + err.message);
    }

    if (!registrations || registrations.length === 0) {
      return { status: 'RAG_NOT_CONFIGURED' };
    }

    const ragResolution = this._resolveTargetRag(registrations, ragName);
    if (ragResolution.status) {
      return ragResolution;
    }
    const targetRag = ragResolution.targetRag;

    const yamlLoader = loadYamlModule();
    const rootIndex = yamlLoader.loadYaml(targetRag.index);

    if (!rootIndex || !Array.isArray(rootIndex.domains)) {
      throw createAdapterError('RAG root index unreadable or missing domains: ' + targetRag.index);
    }

    const spawnResults = await this._spawnIntentAndStaleness(rootIndex, queryText);
    const intentResult = spawnResults.intentResult;
    const stalenessResult = spawnResults.stalenessResult;

    const queryTerms = (intentResult && intentResult.queryTerms) || [];
    const keyAreas = (intentResult && intentResult.keyAreas) || [];

    if (queryTerms.length === 0) {
      return {
        status: 'OK',
        ragName: targetRag.name,
        ragPath: targetRag.path,
        query: queryText,
        findings: [],
        meta: { domainsScanned: 0, totalEntriesEvaluated: 0, staleDomains: [] }
      };
    }

    const scoringResults = this._scoreDomainEntries(
      rootIndex.domains,
      queryTerms,
      keyAreas,
      targetRag.path
    );

    const allScoredEntries = scoringResults.allScoredEntries;
    const totalEntriesEvaluated = scoringResults.totalEntriesEvaluated;

    allScoredEntries.sort(function sortFindings(a, b) {
      if (b._score !== a._score) {
        return b._score - a._score;
      }
      return b._importanceWeight - a._importanceWeight;
    });

    const topFindings = allScoredEntries.slice(0, MAX_FINDINGS).map(mapFinding);

    const staleDomains = (stalenessResult.domains || [])
      .filter(function isStale(d) { return d.stale; })
      .map(function domainName(d) { return d.domain; });

    return {
      status: 'OK',
      ragName: targetRag.name,
      ragPath: targetRag.path,
      query: queryText,
      findings: topFindings,
      meta: {
        domainsScanned: allScoredEntries.length > 0 ? rootIndex.domains.length : 0,
        totalEntriesEvaluated: totalEntriesEvaluated,
        staleDomains: staleDomains
      }
    };
  }
}

// Export helpers for unit testing
module.exports = {
  RagAdapter,
  buildIndexData,
  scoreDomains,
  scoreEntries,
  mapFinding,
  MAX_DOMAINS,
  MAX_FINDINGS,
  CACHE_MAX_SIZE,
  CACHE_TTL_MS
};
