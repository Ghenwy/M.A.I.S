'use strict';
/**
 * Tier Detection Tests -- MAIS+ Framework v10.3.2
 * Tests: detectTier(), PHASE3_WEIGHTS, TIER_ACTIVE_DIMENSIONS
 * CP1 checkpoint suite.
 */

const path = require('path');
const lib = require('../../scripts/hardening/agent-eval-lib');

const { detectTier, PHASE3_WEIGHTS, TIER_ACTIVE_DIMENSIONS, ALL_PHASE3_DIMENSIONS } = lib;

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log('[PASS] ' + label);
    passed++;
  } else {
    console.error('[FAIL] ' + label);
    failed++;
  }
}

// --- detectTier() ---

// Challenger
assert(detectTier('mais_cto') === 'challenger', 'mais_cto -> challenger');

// Masters: mais_tech_excell special case (no _master in name)
assert(detectTier('mais_tech_excell') === 'master', 'mais_tech_excell -> master (special case)');

// Masters: _master suffix
assert(detectTier('mais_back_master') === 'master', 'mais_back_master -> master');
assert(detectTier('mais_front_master') === 'master', 'mais_front_master -> master');
assert(detectTier('mais_qa_master') === 'master', 'mais_qa_master -> master');
assert(detectTier('mais_security_master') === 'master', 'mais_security_master -> master');
assert(detectTier('mais_styles_master') === 'master', 'mais_styles_master -> master');
assert(detectTier('mais_ops_docs_master') === 'master', 'mais_ops_docs_master -> master');
assert(detectTier('mais_tech_excell') === 'master', 'mais_tech_excell -> master (re-verify)');

// Emeralds: _worker_ pattern
assert(detectTier('mais_back_worker_one') === 'emerald', 'mais_back_worker_one -> emerald');
assert(detectTier('mais_back_worker_two') === 'emerald', 'mais_back_worker_two -> emerald');
assert(detectTier('mais_back_worker_three') === 'emerald', 'mais_back_worker_three -> emerald');
assert(detectTier('mais_front_worker_one') === 'emerald', 'mais_front_worker_one -> emerald');
assert(detectTier('mais_front_worker_two') === 'emerald', 'mais_front_worker_two -> emerald');
assert(detectTier('mais_front_worker_three') === 'emerald', 'mais_front_worker_three -> emerald');
assert(detectTier('mais_qa_worker_one') === 'emerald', 'mais_qa_worker_one -> emerald');
assert(detectTier('mais_qa_worker_two') === 'emerald', 'mais_qa_worker_two -> emerald');
assert(detectTier('mais_qa_worker_three') === 'emerald', 'mais_qa_worker_three -> emerald');
assert(detectTier('mais_sec_worker_one') === 'emerald', 'mais_sec_worker_one -> emerald');
assert(detectTier('mais_sec_worker_two') === 'emerald', 'mais_sec_worker_two -> emerald');
assert(detectTier('mais_styles_worker_one') === 'emerald', 'mais_styles_worker_one -> emerald');
assert(detectTier('mais_tech_worker_one') === 'emerald', 'mais_tech_worker_one -> emerald');
assert(detectTier('mais_ops_docs_worker_one') === 'emerald', 'mais_ops_docs_worker_one -> emerald');

// Diamonds: _one / _two suffix
assert(detectTier('mais_back_one') === 'diamond', 'mais_back_one -> diamond');
assert(detectTier('mais_back_two') === 'diamond', 'mais_back_two -> diamond');
assert(detectTier('mais_front_one') === 'diamond', 'mais_front_one -> diamond');
assert(detectTier('mais_front_two') === 'diamond', 'mais_front_two -> diamond');
assert(detectTier('mais_qa_one') === 'diamond', 'mais_qa_one -> diamond');
assert(detectTier('mais_qa_two') === 'diamond', 'mais_qa_two -> diamond');
assert(detectTier('mais_sec_one') === 'diamond', 'mais_sec_one -> diamond');
assert(detectTier('mais_sec_two') === 'diamond', 'mais_sec_two -> diamond');
assert(detectTier('mais_styles_one') === 'diamond', 'mais_styles_one -> diamond');
assert(detectTier('mais_tech_one') === 'diamond', 'mais_tech_one -> diamond');

// Diamonds: special cases
assert(detectTier('mais_researcher') === 'diamond', 'mais_researcher -> diamond (special case)');

// Fallback: null/undefined/empty -> emerald
assert(detectTier(null) === 'emerald', 'null -> emerald (fallback)');
assert(detectTier(undefined) === 'emerald', 'undefined -> emerald (fallback)');
assert(detectTier('') === 'emerald', 'empty string -> emerald (fallback)');
assert(detectTier('unknown_agent') === 'emerald', 'unknown_agent -> emerald (fallback)');
assert(detectTier(123) === 'emerald', 'number 123 -> emerald (fallback, non-string)');

// --- PHASE3_WEIGHTS sum = 1.0 per tier ---

function sumWeights(tier) {
  return Object.values(PHASE3_WEIGHTS[tier]).reduce((a, b) => a + b, 0);
}

assert(Math.abs(sumWeights('emerald') - 1.0) < 0.001, 'PHASE3_WEIGHTS emerald sums to 1.0');
assert(Math.abs(sumWeights('diamond') - 1.0) < 0.001, 'PHASE3_WEIGHTS diamond sums to 1.0');
assert(Math.abs(sumWeights('master') - 1.0) < 0.001, 'PHASE3_WEIGHTS master sums to 1.0');
assert(Math.abs(sumWeights('challenger') - 1.0) < 0.001, 'PHASE3_WEIGHTS challenger sums to 1.0');

// --- TIER_ACTIVE_DIMENSIONS are subsets of ALL_PHASE3_DIMENSIONS ---

const allDimsSet = new Set(ALL_PHASE3_DIMENSIONS);
for (const tier of ['emerald', 'diamond', 'master', 'challenger']) {
  const activeDims = TIER_ACTIVE_DIMENSIONS[tier];
  const valid = activeDims.every(d => allDimsSet.has(d));
  assert(valid, `TIER_ACTIVE_DIMENSIONS[${tier}] all dims valid`);
}

// Emerald has TX, not DQ/RA/CO
assert(TIER_ACTIVE_DIMENSIONS.emerald.includes('TX'), 'emerald includes TX');
assert(!TIER_ACTIVE_DIMENSIONS.emerald.includes('DQ'), 'emerald excludes DQ');
assert(!TIER_ACTIVE_DIMENSIONS.emerald.includes('RA'), 'emerald excludes RA');
assert(!TIER_ACTIVE_DIMENSIONS.emerald.includes('CO'), 'emerald excludes CO');

// Diamond has no TX, no DQ/RA/CO
assert(!TIER_ACTIVE_DIMENSIONS.diamond.includes('TX'), 'diamond excludes TX');
assert(!TIER_ACTIVE_DIMENSIONS.diamond.includes('DQ'), 'diamond excludes DQ');

// Master has DQ+RA, no TX/CO
assert(TIER_ACTIVE_DIMENSIONS.master.includes('DQ'), 'master includes DQ');
assert(TIER_ACTIVE_DIMENSIONS.master.includes('RA'), 'master includes RA');
assert(!TIER_ACTIVE_DIMENSIONS.master.includes('TX'), 'master excludes TX');
assert(!TIER_ACTIVE_DIMENSIONS.master.includes('CO'), 'master excludes CO');

// Challenger has DQ+RA+CO, no TX
assert(TIER_ACTIVE_DIMENSIONS.challenger.includes('DQ'), 'challenger includes DQ');
assert(TIER_ACTIVE_DIMENSIONS.challenger.includes('RA'), 'challenger includes RA');
assert(TIER_ACTIVE_DIMENSIONS.challenger.includes('CO'), 'challenger includes CO');
assert(!TIER_ACTIVE_DIMENSIONS.challenger.includes('TX'), 'challenger excludes TX');

// PHASE3_WEIGHTS non-zero for active dims, zero for inactive
for (const tier of ['emerald', 'diamond', 'master', 'challenger']) {
  const active = TIER_ACTIVE_DIMENSIONS[tier];
  const inactive = ALL_PHASE3_DIMENSIONS.filter(d => !active.includes(d));
  for (const d of active) {
    assert(PHASE3_WEIGHTS[tier][d] > 0, `PHASE3_WEIGHTS[${tier}][${d}] > 0`);
  }
  for (const d of inactive) {
    assert(PHASE3_WEIGHTS[tier][d] === 0, `PHASE3_WEIGHTS[${tier}][${d}] === 0 (inactive)`);
  }
}

// --- Summary ---
console.log('');
console.log(`Tests: ${passed + failed} | Passed: ${passed} | Failed: ${failed}`);
if (failed > 0) process.exit(1);
