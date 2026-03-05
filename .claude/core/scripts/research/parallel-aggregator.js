#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Parallel Research Aggregator v1.0
 * Aggregates and analyzes multi-source research results
 *
 * Usage:
 *   node parallel-aggregator.js --aggregate --input "./results/*.json"
 *   node parallel-aggregator.js --contradictions --input "./findings.json"
 *   node parallel-aggregator.js --gaps --type "technology" --current 5
 *   node parallel-aggregator.js --progress --current 5 --type "feature"
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

// Minimum sample sizes from agent spec
const MINIMUM_SAMPLES = {
  'feature': { minimum: 5, high: 10 },
  'best-practices': { minimum: 5, high: 10 },
  'technology': { minimum: 7, high: 15 },
  'pattern': { minimum: 10, high: 25 }
};

// Source tier scoring
const TIER_SCORES = {
  1: 1.0,  // Authoritative
  2: 0.8,  // Verified
  3: 0.6,  // Community
  4: 0.4   // Unverified
};

/**
 * @owner mais_tech_one
 * Aggregate multiple research result files
 */
function aggregateResults(inputPath) {
  const results = {
    sources: [],
    findings: [],
    totalSources: 0,
    byTier: { 1: 0, 2: 0, 3: 0, 4: 0 },
    aggregatedAt: new Date().toISOString()
  };

  try {
    const files = fs.existsSync(inputPath) ?
      fs.readdirSync(inputPath).filter(f => f.endsWith('.json')) :
      [];

    for (const file of files) {
      const data = readJson(path.join(inputPath, file));
      if (data.sources) {
        results.sources.push(...data.sources);
        results.totalSources += data.sources.length;

        // Count by tier
        data.sources.forEach(s => {
          const tier = s.tier || 4;
          results.byTier[tier] = (results.byTier[tier] || 0) + 1;
        });
      }
      if (data.findings) {
        results.findings.push(...data.findings);
      }
    }

    console.log(JSON.stringify(results, null, 2));
  } catch (e) {
    console.error(JSON.stringify({ error: e.message }, null, 2));
    process.exit(1);
  }
}

/**
 * @owner mais_tech_one
 * Find contradictions within a single topic group
 */
function findTopicContradictions(topic, items) {
  const results = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      if (!a.claim || !b.claim || !areOpposite(a.claim, b.claim)) continue;

      const resolution = resolveByTier(a, b);
      results.push({
        topic,
        finding1: { claim: a.claim, source: a.source, tier: a.tier },
        finding2: { claim: b.claim, source: b.source, tier: b.tier },
        resolution: resolution.winner,
        rationale: resolution.rationale
      });
    }
  }
  return results;
}

/**
 * @owner mais_tech_one
 * Detect contradictions in findings
 */
function detectContradictions(findingsPath) {
  let findings;
  try {
    findings = readJson(findingsPath);
  } catch (e) {
    console.error(JSON.stringify({ error: e.message }, null, 2));
    process.exit(1);
  }

  // Group findings by topic
  const byTopic = {};
  findings.forEach(f => {
    const topic = f.topic || 'general';
    if (!byTopic[topic]) byTopic[topic] = [];
    byTopic[topic].push(f);
  });

  const contradictions = [];
  for (const [topic, items] of Object.entries(byTopic)) {
    if (items.length < 2) continue;
    contradictions.push(...findTopicContradictions(topic, items));
  }

  console.log(JSON.stringify({ contradictions, count: contradictions.length }, null, 2));
}

/**
 * @owner mais_tech_one
 * Check if two claims are opposing (simplified heuristic)
 */
function areOpposite(claim1, claim2) {
  const opposites = [
    ['recommend', 'avoid'],
    ['best', 'worst'],
    ['should', 'should not'],
    ['yes', 'no'],
    ['true', 'false'],
    ['increase', 'decrease'],
    ['faster', 'slower'],
    ['better', 'worse']
  ];

  const c1 = claim1.toLowerCase();
  const c2 = claim2.toLowerCase();

  return opposites.some(([a, b]) =>
    (c1.includes(a) && c2.includes(b)) ||
    (c1.includes(b) && c2.includes(a))
  );
}

/**
 * @owner mais_tech_one
 * Resolve contradiction by source tier and recency
 */
function resolveByTier(a, b) {
  const tierA = a.tier || 4;
  const tierB = b.tier || 4;

  // Prefer lower tier (higher authority)
  if (TIER_SCORES[tierA] > TIER_SCORES[tierB]) {
    return { winner: 'finding1', rationale: `Source tier ${tierA} > ${tierB}` };
  }
  if (TIER_SCORES[tierB] > TIER_SCORES[tierA]) {
    return { winner: 'finding2', rationale: `Source tier ${tierB} > ${tierA}` };
  }

  // Same tier - check recency
  const dateA = a.date ? new Date(a.date) : new Date(0);
  const dateB = b.date ? new Date(b.date) : new Date(0);

  if (dateA > dateB) {
    return { winner: 'finding1', rationale: `More recent: ${a.date} > ${b.date}` };
  }
  if (dateB > dateA) {
    return { winner: 'finding2', rationale: `More recent: ${b.date} > ${a.date}` };
  }

  return { winner: 'unresolved', rationale: 'Equal tier and recency - requires human judgment' };
}

/**
 * @owner mais_tech_one
 * Predict research gaps based on current coverage
 */
function predictGaps(researchType, currentCount) {
  const typeKey = researchType.toLowerCase().includes('technology') ? 'technology' :
                  researchType.toLowerCase().includes('feature') ? 'feature' :
                  researchType.toLowerCase().includes('pattern') ? 'pattern' : 'best-practices';

  const thresholds = MINIMUM_SAMPLES[typeKey] || MINIMUM_SAMPLES['best-practices'];
  const gap = thresholds.minimum - currentCount;
  const highGap = thresholds.high - currentCount;

  const result = {
    type: typeKey,
    current: currentCount,
    minimumRequired: thresholds.minimum,
    highConfidenceTarget: thresholds.high,
    gapToMinimum: Math.max(0, gap),
    gapToHighConfidence: Math.max(0, highGap),
    status: currentCount >= thresholds.high ? 'HIGH_CONFIDENCE' :
            currentCount >= thresholds.minimum ? 'MINIMUM_MET' : 'INSUFFICIENT',
    suggestions: []
  };

  // Generate suggestions based on what's missing
  if (result.gapToMinimum > 0) {
    result.suggestions.push(`Need ${result.gapToMinimum} more sources to meet minimum`);
    result.suggestions.push('Consider: official documentation, vendor blogs, conference talks');
  }
  if (result.gapToHighConfidence > 0 && result.gapToMinimum === 0) {
    result.suggestions.push(`Add ${result.gapToHighConfidence} more sources for high confidence`);
    result.suggestions.push('Consider: academic papers, RFCs, community discussions');
  }

  console.log(JSON.stringify(result, null, 2));
}

/**
 * @owner mais_tech_one
 * Generate progress indicator
 */
function showProgress(current, researchType) {
  const typeKey = researchType.toLowerCase().includes('technology') ? 'technology' :
                  researchType.toLowerCase().includes('feature') ? 'feature' :
                  researchType.toLowerCase().includes('pattern') ? 'pattern' : 'best-practices';

  const thresholds = MINIMUM_SAMPLES[typeKey] || MINIMUM_SAMPLES['best-practices'];

  const progress = {
    indicator: `[${current}/${thresholds.minimum} sources]`,
    percentage: Math.round((current / thresholds.minimum) * 100),
    toHighConfidence: `[${current}/${thresholds.high} for high confidence]`,
    status: current >= thresholds.high ? 'HIGH_CONFIDENCE' :
            current >= thresholds.minimum ? 'MINIMUM_MET' : 'GATHERING'
  };

  console.log(JSON.stringify(progress, null, 2));
}

// CLI
const cliArgs = process.argv.slice(2);

if (cliArgs.length === 0 || cliArgs.includes('--help')) {
  console.log(`
MAIS+ Parallel Research Aggregator

Usage:
  --aggregate --input "./path/"       Aggregate multiple result files
  --contradictions --input file.json  Detect contradictions in findings
  --gaps --type "type" --current N    Predict research gaps
  --progress --current N --type "t"   Show progress indicator

Research Types: feature, best-practices, technology, pattern
`);
  process.exit(0);
}

if (cliArgs.includes('--aggregate')) {
  const idx = cliArgs.indexOf('--input');
  const inputPath = idx !== -1 ? cliArgs[idx + 1] : './results/';
  aggregateResults(inputPath);
} else if (cliArgs.includes('--contradictions')) {
  const idx = cliArgs.indexOf('--input');
  if (idx === -1) {
    console.error('Error: --input required for --contradictions');
    process.exit(1);
  }
  detectContradictions(cliArgs[idx + 1]);
} else if (cliArgs.includes('--gaps')) {
  const typeIdx = cliArgs.indexOf('--type');
  const currIdx = cliArgs.indexOf('--current');
  const type = typeIdx !== -1 ? cliArgs[typeIdx + 1] : 'feature';
  const current = currIdx !== -1 ? parseInt(cliArgs[currIdx + 1]) : 0;
  predictGaps(type, current);
} else if (cliArgs.includes('--progress')) {
  const typeIdx = cliArgs.indexOf('--type');
  const currIdx = cliArgs.indexOf('--current');
  const type = typeIdx !== -1 ? cliArgs[typeIdx + 1] : 'feature';
  const current = currIdx !== -1 ? parseInt(cliArgs[currIdx + 1]) : 0;
  showProgress(current, type);
}
