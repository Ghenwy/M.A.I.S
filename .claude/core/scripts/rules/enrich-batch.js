#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * ENRICH-02-06: Batch Profile Enrichment (Fixed v2.0)
 * Adds missing metadata fields to all CleanCode profiles.
 *
 * @version 2.0.0
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const PROJECT_ROOT = process.cwd();
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');

const ENRICHMENTS = {
  general: { confidence_score: 0.95, related_rules: ["rules.md#develop_basics"], false_positive_guidance: "Complex algorithms may need higher CCN", security_critical_rules: ["GEN-CONFIG-001"], quick_check: ["GEN-COMPLEXITY-001"] },
  typescript: { confidence_score: 0.90, related_rules: ["rules.md#typescript"], false_positive_guidance: "Generics may trigger any rules", security_critical_rules: ["TS-ANY-001"], quick_check: ["TS-ANY-001"] },
  javascript: { confidence_score: 0.92, related_rules: ["rules.md#frontend"], false_positive_guidance: "Legacy code exceptions", security_critical_rules: ["JS-VAR-001"], quick_check: ["JS-VAR-001"] },
  python: { confidence_score: 0.92, related_rules: ["rules.md#backend"], false_positive_guidance: "Metaclasses exception", security_critical_rules: ["PY-INJECT-001"], quick_check: ["PY-TYPE-001"] },
  react: { confidence_score: 0.88, related_rules: ["rules.md#frontend"], false_positive_guidance: "HOCs may trigger size rules", security_critical_rules: ["RCT-XSS-001"], quick_check: ["RCT-HOOK-001"] },
  nodejs: { confidence_score: 0.90, related_rules: ["rules.md#backend"], false_positive_guidance: "Event emitters exception", security_critical_rules: ["NODE-ASYNC-001"], quick_check: ["NODE-ASYNC-001"] },
  svelte: { confidence_score: 0.85, related_rules: ["rules.md#frontend"], false_positive_guidance: "Svelte 4 vs 5 differences", security_critical_rules: ["SVT-SSR-001"], quick_check: ["SVT-RUNES-001"] },
  nextjs: { confidence_score: 0.87, related_rules: ["rules.md#frontend"], false_positive_guidance: "Server/Client boundaries", security_critical_rules: ["RSC-001"], quick_check: ["RSC-001"] }
};

const FALLBACK = { confidence_score: 0.80, related_rules: ["rules.md#develop_basics"], false_positive_guidance: "Not yet defined", security_critical_rules: [], quick_check: [] };

function parseArgs(argv) {
  const args = { dryRun: false, apply: false, verbose: false };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--dry-run') args.dryRun = true;
    if (argv[i] === '--apply') args.apply = true;
    if (argv[i] === '-v' || argv[i] === '--verbose') args.verbose = true;
  }
  return args;
}

function enrichProfile(profileName, profileData, enrichment) {
  const updated = JSON.parse(JSON.stringify(profileData));
  const fieldsAdded = [];

  if (!updated.metadata) updated.metadata = {};

  if (updated.metadata.confidence_score === undefined) {
    updated.metadata.confidence_score = enrichment.confidence_score;
    fieldsAdded.push('confidence_score');
  }
  if (!updated.metadata.related_rules) {
    updated.metadata.related_rules = enrichment.related_rules;
    fieldsAdded.push('related_rules');
  }
  if (!updated.metadata.false_positive_guidance) {
    updated.metadata.false_positive_guidance = enrichment.false_positive_guidance;
    fieldsAdded.push('false_positive_guidance');
  }
  if (!updated.metadata.last_verified) {
    updated.metadata.last_verified = new Date().toISOString().split('T')[0];
    fieldsAdded.push('last_verified');
  }

  if (!updated.policy) updated.policy = {};
  if (!updated.policy.security_critical_rules && enrichment.security_critical_rules.length > 0) {
    updated.policy.security_critical_rules = enrichment.security_critical_rules;
    fieldsAdded.push('security_critical_rules');
  }
  if (!updated.policy.quick_check && enrichment.quick_check.length > 0) {
    updated.policy.quick_check = enrichment.quick_check;
    fieldsAdded.push('quick_check');
  }

  return { data: updated, fieldsAdded };
}

function main() {
  const args = parseArgs(process.argv);

  if (!args.dryRun && !args.apply) {
    console.log('Usage: node enrich-batch.js --dry-run | --apply');
    process.exit(1);
  }

  console.log(`=== ENRICH-02-06: Batch Enrichment v2.0 ===`);
  console.log(`Mode: ${args.dryRun ? 'DRY RUN' : 'APPLY'}\n`);

  const files = fs.readdirSync(CLEANCODE_DIR).filter(f => f.endsWith('.yaml') && f !== 'index.yaml');
  const results = { total: files.length, enriched: 0, skipped: 0, errors: 0 };

  for (const file of files) {
    const profileName = file.replace('.yaml', '');
    const filePath = path.join(CLEANCODE_DIR, file);

    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const profileData = yaml.load(content);
      if (!profileData) throw new Error('Empty profile');

      const enrichment = ENRICHMENTS[profileName] || FALLBACK;
      const result = enrichProfile(profileName, profileData, enrichment);

      if (result.fieldsAdded.length > 0) {
        results.enriched++;
        if (args.verbose || args.dryRun) {
          console.log(`[${profileName}] +${result.fieldsAdded.length}: ${result.fieldsAdded.join(', ')}`);
        }
        if (args.apply) {
          fs.writeFileSync(filePath, yaml.dump(result.data, { lineWidth: -1 }), 'utf8');
        }
      } else {
        results.skipped++;
      }
    } catch (err) {
      results.errors++;
      console.error(`[${profileName}] ERROR: ${err.message}`);
    }
  }

  console.log(`\n=== Summary ===`);
  console.log(`Total: ${results.total}, Enriched: ${results.enriched}, Skipped: ${results.skipped}, Errors: ${results.errors}`);

  if (args.dryRun && results.enriched > 0) console.log(`\n[DRY RUN] Run with --apply.`);
  process.exit(results.errors > 0 ? 1 : 0);
}

main();
