'use strict';
/**
 * MaisMcp - RagAdapter
 * Fast YAML traversal for mais_rag_query. Resolves RAG registry from settings,
 * reads hierarchical YAML indexes, scores domains+entries against query terms,
 * and returns top-N findings with exact file paths and line ranges.
 *
 * Architecture: summary lookup with 0 agents. When findings.length === 0 the caller
 * falls back to /mais-rag use (reads the domain indexes by hand).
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
  'mais-rag',
  'scripts',
  'intent-router.js'
);

const STALENESS_SCRIPT = path.join(
  FRAMEWORK_ROOT,
  '.claude',
  'skills',
  'mais-rag',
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
 * Count how many query terms appear in a text (case-insensitive).
 *
 * @param {string} text
 * @param {string[]} queryTerms
 * @returns {number}
 */
function countTermHits(text, queryTerms) {
  const textLower = (text || '').toLowerCase();
  let hits = 0;
  for (let i = 0; i < queryTerms.length; i++) {
    if (textLower.includes(queryTerms[i])) {
      hits += 1;
    }
  }
  return hits;
}

/**
 * Pick the section of an entry that matches most query terms in its name or summary.
 *
 * @param {Array<object>|undefined} sections - L2 child sections ({ name, lines, summary })
 * @param {string[]} queryTerms
 * @returns {{ section: object, hits: number }|null} Best section, or null when none matches
 */
function findBestSection(sections, queryTerms) {
  if (!Array.isArray(sections)) {
    return null;
  }
  let best = null;
  for (const section of sections) {
    const sectionText = (section.name || '') + ' ' + (section.summary || '');
    const hits = countTermHits(sectionText, queryTerms);
    if (hits > 0 && (!best || hits > best.hits)) {
      best = { section, hits };
    }
  }
  return best;
}

/**
 * Score and rank entries within a domain index against query terms.
 * +1 per queryTerm in entry.summary (case-insensitive).
 * +1 per queryTerm in path basename (case-insensitive).
 * +1 per queryTerm in the best matching section (name or summary); that section's
 * lines become the finding's lines.
 * Returns entries with score > 0, enriched with domain name and importance weight.
 *
 * @param {Array<object>} entries - L2 _index.yaml entries array
 * @param {string[]} queryTerms - Cleaned terms from intent-router
 * @param {string} domainName - Domain identifier to attach to each entry
 * @returns {Array<object>} Scored entries (original entry objects enriched)
 */
function scoreEntries(entries, queryTerms, domainName) {
  const scored = entries.map(function scoreEntry(entry) {
    const basename = path.basename(entry.path || '');
    const summaryHits = countTermHits(entry.summary, queryTerms);
    const basenameHits = countTermHits(basename, queryTerms);
    const bestSection = findBestSection(entry.sections, queryTerms);
    const sectionHits = bestSection ? bestSection.hits : 0;
    const score = summaryHits + basenameHits + sectionHits;
    const importanceWeight = IMPORTANCE_WEIGHT[entry.importance] || 0;

    return Object.assign({}, entry, {
      _domain: domainName,
      _score: score,
      _importanceWeight: importanceWeight,
      _section: bestSection ? bestSection.section : null
    });
  });

  return scored.filter(function hasScore(e) {
    return e._score > 0;
  });
}

/**
 * Map a scored internal entry to the public finding shape.
 * When a section matched, `lines` are the section's and `section` names it.
 *
 * @param {object} entry - Scored entry with _domain, _score, _section
 * @returns {{ file, lines, summary, importance, domain, see_also, score, section? }}
 */
function mapFinding(entry) {
  const section = entry._section || null;
  const sectionLines = section && section.lines ? section.lines : null;
  const finding = {
    file: entry.path || '',
    lines: sectionLines || entry.lines || { start: 1, end: 1 },
    summary: entry.summary || '',
    importance: entry.importance || 'low',
    domain: entry._domain || '',
    see_also: entry.see_also || [],
    score: entry._score || 0
  };
  if (section) {
    finding.section = section.name || '';
  }
  return finding;
}

/**
 * Resolve a registry or index path. Relative paths are relative to the project root,
 * so a registration written from the project root works whatever the server's cwd is.
 *
 * @param {string} targetPath
 * @returns {string} Absolute path
 */
function resolveFromRoot(targetPath) {
  if (path.isAbsolute(targetPath)) {
    return targetPath;
  }
  return path.join(FRAMEWORK_ROOT, targetPath);
}

/**
 * Resolve the index file of a domain inside the RAG root.
 * The index is normally relative to the RAG root (`<domain>/_index.yaml`); indexes written by
 * the maisrag generation service carry the full path instead. Both are accepted, and a path
 * that falls outside the RAG root is rejected (traversal guard).
 *
 * @param {string} ragRoot - Absolute RAG root
 * @param {object} domain - Domain reference from the root index
 * @returns {string|null} Absolute path inside ragRoot, or null
 */
function resolveDomainIndexPath(ragRoot, domain) {
  const declared = domain.index || path.join(domain.path || '', '_index.yaml');
  const relativeToRag = path.resolve(ragRoot, declared);
  const relativeToRoot = resolveFromRoot(declared);
  const candidates = [relativeToRag, relativeToRoot];
  const insideRag = candidates.filter(function isInside(candidate) {
    return candidate.startsWith(ragRoot + path.sep);
  });
  const existing = insideRag.find(function exists(candidate) {
    return fs.existsSync(candidate);
  });
  return existing || insideRag[0] || null;
}

/**
 * Read the file entries of a domain index as scoring entries.
 * The index schema (level 2) stores them in `children`, each with `location`;
 * `entries` with `path` is the shape older hand-written indexes used.
 *
 * @param {object|null} domainIndex - Parsed domain _index.yaml
 * @returns {Array<object>|null} Entries with a `path` field, or null when there are none
 */
function readDomainEntries(domainIndex) {
  if (!domainIndex) {
    return null;
  }
  if (Array.isArray(domainIndex.children)) {
    return domainIndex.children.map(function toEntry(child) {
      const filePath = child.location || child.path || '';
      return Object.assign({}, child, { path: filePath });
    });
  }
  if (Array.isArray(domainIndex.entries)) {
    return domainIndex.entries;
  }
  return null;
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

    const ragRootNormalized = path.resolve(ragPath);
    for (let i = 0; i < scoredDomains.length; i++) {
      const domain = scoredDomains[i];
      const resolvedPath = resolveDomainIndexPath(ragRootNormalized, domain);
      if (!resolvedPath) {
        continue;
      }

      let domainIndex = this._getCachedIndex(resolvedPath);
      if (!domainIndex) {
        domainIndex = yamlLoader.loadYaml(resolvedPath);
        if (domainIndex) {
          this._setCachedIndex(resolvedPath, domainIndex);
        }
      }

      const domainEntries = readDomainEntries(domainIndex);
      if (!domainEntries) {
        continue;
      }

      totalEntriesEvaluated += domainEntries.length;
      const scored = scoreEntries(domainEntries, queryTerms, domain.name);
      allScoredEntries = allScoredEntries.concat(scored);
    }

    return { allScoredEntries: allScoredEntries, totalEntriesEvaluated: totalEntriesEvaluated };
  }

  /**
   * Query RAG via fast YAML traversal. Zero agents, zero grep/glob.
   * Returns findings: [] when no terms match -- caller falls back to /mais-rag use.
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
    const rootIndexPath = resolveFromRoot(targetRag.index);
    const ragRootPath = resolveFromRoot(targetRag.path);
    const rootIndex = yamlLoader.loadYaml(rootIndexPath);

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
      ragRootPath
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
  readDomainEntries,
  resolveDomainIndexPath,
  MAX_DOMAINS,
  MAX_FINDINGS,
  CACHE_MAX_SIZE,
  CACHE_TTL_MS
};
