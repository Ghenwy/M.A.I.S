#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Learning PRD Engine
 * Integrates with Memory system to learn from past PRD specs
 *
 * Usage:
 *   node learning-prd-engine.js --query --stack "react,nodejs" --scope "MVP"
 *   node learning-prd-engine.js --record --spec "./path/to/spec.json"
 *   node learning-prd-engine.js --stats
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

// Paths
const FRAMEWORK_MEMORY_PATH = path.join(__dirname, '../../../Memory/frameworkMemory.json');
const SPECS_DIR = path.join(__dirname, '../../../Framework/commands/mais_prd_gen/');
const CURATED_TEMPLATES_DIR = path.join(__dirname, '../templates/schemas/specs/curated_templates/');

/**
 * @owner mais_tech_one
 * Load framework memory
 */
function loadMemory() {
  try {
    return readJson(FRAMEWORK_MEMORY_PATH, { Knowledge: [] });
  } catch (e) {
    return { Knowledge: [] };
  }
}

/**
 * @owner mais_tech_one
 * Save framework memory
 */
function saveMemory(memory) {
  fs.writeFileSync(FRAMEWORK_MEMORY_PATH, JSON.stringify(memory, null, 2));
}

/**
 * @owner mais_tech_one
 * Load all existing specs
 */
function loadExistingSpecs() {
  const specs = [];
  try {
    const files = fs.readdirSync(SPECS_DIR);
    for (const file of files) {
      if (file.endsWith('.json') && file !== '.last_id') {
        const specPath = path.join(SPECS_DIR, file);
        const data = readJson(specPath);
        specs.push({
          file,
          id: data.metadata?.project_id || file,
          stack: data.metadata?.stack || [],
          scope: data.metadata?.scope || 'unknown',
          features: extractFeatures(data),
          patterns: extractPatterns(data),
          risks: data.risks || [],
          createdAt: data.metadata?.generated || null
        });
      }
    }
  } catch (e) {
    console.error('Error loading specs:', e.message);
  }
  return specs;
}

/**
 * @owner mais_tech_one
 * Extract features from spec for comparison
 */
function extractFeatures(spec) {
  const features = [];
  if (spec.useCases?.CORE) {
    features.push(...spec.useCases.CORE.map(uc => uc.name));
  }
  if (spec.useCases?.NICE) {
    features.push(...spec.useCases.NICE.map(uc => uc.name));
  }
  if (spec.objective?.in_scope) {
    features.push(...spec.objective.in_scope);
  }
  return features;
}

/**
 * @owner mais_tech_one
 * Extract architecture patterns from spec
 */
function extractPatterns(spec) {
  const patterns = [];
  if (spec.architecture?.pattern) {
    patterns.push(`frontend:${spec.architecture.pattern.frontend}`);
    patterns.push(`backend:${spec.architecture.pattern.backend}`);
    patterns.push(`state:${spec.architecture.pattern.state}`);
  }
  if (spec.architecture?.modules) {
    patterns.push(...spec.architecture.modules.map(m => `module:${m.name}`));
  }
  return patterns;
}

/**
 * @owner mais_tech_one
 * Calculate similarity between two specs
 */
function calculateSimilarity(spec1, query) {
  let score = 0;

  // Stack similarity (40% weight)
  const stackOverlap = query.stack.filter(s => spec1.stack.includes(s)).length;
  const stackScore = query.stack.length > 0 ? stackOverlap / query.stack.length : 0;
  score += stackScore * 0.4;

  // Scope match (20% weight)
  if (spec1.scope === query.scope) {
    score += 0.2;
  }

  // Feature overlap (40% weight)
  const queryFeatures = query.features || [];
  const featureOverlap = queryFeatures.filter(f =>
    spec1.features.some(sf => sf.toLowerCase().includes(f.toLowerCase()))
  ).length;
  const featureScore = queryFeatures.length > 0 ? featureOverlap / queryFeatures.length : 0;
  score += featureScore * 0.4;

  return score;
}

/**
 * @owner mais_tech_one
 * Query for similar projects and learned insights
 */
function queryInsights(query) {
  const memory = loadMemory();
  const specs = loadExistingSpecs();

  const results = {
    similarProjects: [],
    provenPatterns: [],
    commonRisks: [],
    recommendations: [],
    templates: [],
    confidence: 0
  };

  // Find similar projects
  const scoredSpecs = specs.map(spec => ({
    spec,
    similarity: calculateSimilarity(spec, query)
  })).filter(s => s.similarity > 0.3)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);

  results.similarProjects = scoredSpecs.map(s => ({
    id: s.spec.id,
    similarity: s.similarity.toFixed(2),
    stack: s.spec.stack,
    scope: s.spec.scope
  }));

  // Extract proven patterns from similar projects
  const allPatterns = scoredSpecs.flatMap(s => s.spec.patterns);
  const patternCounts = {};
  allPatterns.forEach(p => {
    patternCounts[p] = (patternCounts[p] || 0) + 1;
  });
  results.provenPatterns = Object.entries(patternCounts)
    .filter(([_, count]) => count >= 2)
    .map(([pattern, count]) => ({ pattern, occurrences: count }));

  // Extract common risks
  const allRisks = scoredSpecs.flatMap(s => s.spec.risks);
  results.commonRisks = allRisks.slice(0, 5).map(r => ({
    description: r.description,
    impact: r.impact,
    mitigation: r.mitigation
  }));

  // Query framework memory for relevant knowledge
  const relevantKnowledge = memory.Knowledge?.filter(k => {
    const details = k.details?.toLowerCase() || '';
    const trigger = k.trigger?.toLowerCase() || '';
    return query.stack.some(s =>
      details.includes(s.toLowerCase()) ||
      trigger.includes(s.toLowerCase())
    );
  }) || [];

  results.recommendations = relevantKnowledge.slice(0, 5).map(k => ({
    id: k.ID,
    details: k.details,
    decision_rule: k.decision_rule
  }));

  // Calculate overall confidence
  if (scoredSpecs.length > 0) {
    results.confidence = Math.min(0.95, scoredSpecs[0].similarity + (scoredSpecs.length * 0.05));
  }

  return results;
}

/**
 * @owner mais_tech_one
 * Record a new spec to memory
 */
function recordSpec(specPath) {
  const memory = loadMemory();

  try {
    const specData = readJson(specPath);
    const projectId = specData.metadata?.project_id || 'unknown';

    // Extract knowledge from spec
    const knowledge = {
      ID: `PRD-${projectId}-${Date.now()}`,
      details: `${specData.objective?.what || 'Unknown project'} - Stack: ${specData.metadata?.stack?.join(', ')}`,
      trigger: `PRD generation with stack ${specData.metadata?.stack?.join(', ')}`,
      decision_rule: `Use ${specData.architecture?.pattern?.frontend || 'standard'} frontend with ${specData.architecture?.pattern?.backend || 'standard'} backend`,
      evidence: specPath,
      confidence: specData.metadata?.confidence_score || 0.85,
      source: 'mais_prd_gen',
      created: new Date().toISOString()
    };

    // Add to memory
    if (!memory.Knowledge) {
      memory.Knowledge = [];
    }
    memory.Knowledge.push(knowledge);

    // Keep memory size manageable (max 500 entries)
    if (memory.Knowledge.length > 500) {
      memory.Knowledge = memory.Knowledge.slice(-500);
    }

    saveMemory(memory);
    console.log(JSON.stringify({ success: true, recorded: knowledge.ID }, null, 2));

  } catch (e) {
    console.error(JSON.stringify({ success: false, error: e.message }, null, 2));
    process.exit(1);
  }
}

/**
 * @owner mais_tech_one
 * Get statistics about learned data
 */
function getStats() {
  const memory = loadMemory();
  const specs = loadExistingSpecs();

  const stats = {
    totalSpecs: specs.length,
    memoryEntries: memory.Knowledge?.length || 0,
    stacksUsed: {},
    scopesUsed: {},
    commonPatterns: [],
    recentSpecs: []
  };

  // Count stacks
  specs.forEach(spec => {
    spec.stack.forEach(s => {
      stats.stacksUsed[s] = (stats.stacksUsed[s] || 0) + 1;
    });
    stats.scopesUsed[spec.scope] = (stats.scopesUsed[spec.scope] || 0) + 1;
  });

  // Recent specs
  stats.recentSpecs = specs
    .filter(s => s.createdAt)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)
    .map(s => ({ id: s.id, stack: s.stack, scope: s.scope }));

  return stats;
}

/**
 * @owner mais_tech_one
 * Main CLI handler
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help')) {
    console.log(`
MAIS+ Learning PRD Engine

Usage:
  node learning-prd-engine.js --query --stack "react,nodejs" --scope "MVP" [--features "auth,dashboard"]
  node learning-prd-engine.js --record --spec "./path/to/spec.json"
  node learning-prd-engine.js --stats

Options:
  --query    Query for insights based on stack/scope/features
  --record   Record a new spec to memory
  --stats    Show learning statistics
  --stack    Comma-separated list of technologies
  --scope    Project scope (PoC|MVP|MVP+|produccion|enterprise)
  --features Comma-separated list of features
  --spec     Path to spec JSON file
`);
    process.exit(0);
  }

  if (args.includes('--stats')) {
    const stats = getStats();
    console.log(JSON.stringify(stats, null, 2));
    return;
  }

  if (args.includes('--record')) {
    const specIndex = args.indexOf('--spec');
    if (specIndex === -1 || !args[specIndex + 1]) {
      console.error('Error: --spec path required for --record');
      process.exit(1);
    }
    recordSpec(args[specIndex + 1]);
    return;
  }

  if (args.includes('--query')) {
    const stackIndex = args.indexOf('--stack');
    const scopeIndex = args.indexOf('--scope');
    const featuresIndex = args.indexOf('--features');

    const query = {
      stack: stackIndex !== -1 && args[stackIndex + 1]
        ? args[stackIndex + 1].split(',').map(s => s.trim())
        : [],
      scope: scopeIndex !== -1 && args[scopeIndex + 1]
        ? args[scopeIndex + 1].trim()
        : 'MVP',
      features: featuresIndex !== -1 && args[featuresIndex + 1]
        ? args[featuresIndex + 1].split(',').map(s => s.trim())
        : []
    };

    const insights = queryInsights(query);
    console.log(JSON.stringify(insights, null, 2));
    return;
  }

  console.error('Unknown command. Use --help for usage.');
  process.exit(1);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error('[ERROR]', error.message);
    process.exit(1);
  }
}
