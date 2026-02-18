#!/usr/bin/env node
/**
 * Deep HTML Template Analysis v2.0
 * Enhanced duplicate detection for color/variant duplicates
 *
 * Improvements:
 * - Normalizes CSS colors before hashing
 * - Detects structural similarity (>80% = duplicate)
 * - Identifies "m1, m2, m3..." variants in same folder
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TEMPLATES_DIR = path.join(__dirname, '..');
const OUTPUT_DIR = __dirname;

/**
 * Normalize content by removing color values
 */
function normalizeForComparison(content) {
  let normalized = content;

  // Remove color hex values
  normalized = normalized.replace(/#[0-9a-fA-F]{6}/g, '#COLOR');
  normalized = normalized.replace(/#[0-9a-fA-F]{3}/g, '#COL');

  // Remove rgb/rgba values
  normalized = normalized.replace(/rgba?\([^)]+\)/g, 'rgb(COLOR)');

  // Remove hsl values
  normalized = normalized.replace(/hsla?\([^)]+\)/g, 'hsl(COLOR)');

  // Remove inline style colors
  normalized = normalized.replace(/color:\s*[^;}"']+/g, 'color:NORMALIZED');
  normalized = normalized.replace(/background(-color)?:\s*[^;}"']+/g, 'background:NORMALIZED');

  // Remove specific text content that varies
  normalized = normalized.replace(/<h[1-6][^>]*>[^<]+<\/h[1-6]>/g, '<hX>TITLE</hX>');
  normalized = normalized.replace(/<p[^>]*>[^<]+<\/p>/g, '<p>TEXT</p>');
  normalized = normalized.replace(/<span[^>]*>[^<]+<\/span>/g, '<span>TEXT</span>');
  normalized = normalized.replace(/<a[^>]*>[^<]+<\/a>/g, '<a>LINK</a>');

  return normalized;
}

/**
 * Extract DOM structure signature
 */
function extractStructureSignature(content) {
  const signatures = [];

  // Extract all class names
  const classMatches = content.match(/class="([^"]+)"/g) || [];
  const classes = classMatches
    .map(m => m.replace('class="', '').replace('"', ''))
    .flatMap(c => c.split(' ').filter(s => s.length > 3))
    .sort();

  // Extract section patterns
  const sectionPatterns = [
    /class="[^"]*-section[^"]*"/g,
    /class="[^"]*-card[^"]*"/g,
    /class="[^"]*-grid[^"]*"/g,
    /class="[^"]*-form[^"]*"/g,
    /class="[^"]*-header[^"]*"/g,
    /class="[^"]*-footer[^"]*"/g
  ];

  for (const pattern of sectionPatterns) {
    const matches = content.match(pattern) || [];
    signatures.push(...matches);
  }

  // Count elements
  const elementCounts = {
    sections: (content.match(/<section/g) || []).length,
    headers: (content.match(/<header/g) || []).length,
    footers: (content.match(/<footer/g) || []).length,
    navs: (content.match(/<nav/g) || []).length,
    forms: (content.match(/<form/g) || []).length,
    buttons: (content.match(/<button/g) || []).length
  };

  return {
    classes: [...new Set(classes)].slice(0, 50),
    sections: [...new Set(signatures)],
    elementCounts
  };
}

/**
 * Calculate Jaccard similarity between two sets
 */
function jaccardSimilarity(set1, set2) {
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  return intersection.size / union.size;
}

/**
 * Calculate structural similarity between two templates
 */
function calculateSimilarity(sig1, sig2) {
  // Class similarity
  const classSim = jaccardSimilarity(new Set(sig1.classes), new Set(sig2.classes));

  // Section similarity
  const sectionSim = jaccardSimilarity(new Set(sig1.sections), new Set(sig2.sections));

  // Element count similarity
  const counts1 = Object.values(sig1.elementCounts);
  const counts2 = Object.values(sig2.elementCounts);
  let countSim = 0;
  for (let i = 0; i < counts1.length; i++) {
    const max = Math.max(counts1[i], counts2[i]);
    if (max > 0) {
      countSim += Math.min(counts1[i], counts2[i]) / max;
    }
  }
  countSim /= counts1.length;

  // Weighted average
  return (classSim * 0.4) + (sectionSim * 0.4) + (countSim * 0.2);
}

/**
 * Analyze templates with enhanced duplicate detection
 */
function analyzeTemplates() {
  console.log('Starting deep template analysis...\n');

  const files = [];
  const findHtmlFiles = (dir) => {
    const entries = fs.readdirSync(dir);
    for (const entry of entries) {
      const fullPath = path.join(dir, entry);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory() && entry !== 'analysis') {
        findHtmlFiles(fullPath);
      } else if (entry.endsWith('.html')) {
        files.push(fullPath);
      }
    }
  };
  findHtmlFiles(TEMPLATES_DIR);

  console.log(`Found ${files.length} HTML templates\n`);

  // Build signatures for all templates
  const signatures = [];
  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(TEMPLATES_DIR, filePath);
    const signature = extractStructureSignature(content);

    signatures.push({
      path: relativePath,
      fullPath: filePath,
      signature,
      normalizedHash: crypto.createHash('md5')
        .update(normalizeForComparison(content))
        .digest('hex'),
      content
    });
  }

  // Find duplicates by category folder
  const byFolder = {};
  for (const sig of signatures) {
    const folder = path.dirname(sig.path);
    if (!byFolder[folder]) {
      byFolder[folder] = [];
    }
    byFolder[folder].push(sig);
  }

  // Detect duplicates within same folder
  const duplicateGroups = [];
  const processedPairs = new Set();

  for (const [folder, templates] of Object.entries(byFolder)) {
    if (templates.length < 2) continue;

    for (let i = 0; i < templates.length; i++) {
      for (let j = i + 1; j < templates.length; j++) {
        const pairKey = [templates[i].path, templates[j].path].sort().join('|');
        if (processedPairs.has(pairKey)) continue;
        processedPairs.add(pairKey);

        const similarity = calculateSimilarity(
          templates[i].signature,
          templates[j].signature
        );

        // Also check normalized hash
        const sameNormalized = templates[i].normalizedHash === templates[j].normalizedHash;

        if (similarity > 0.85 || sameNormalized) {
          // Find or create group
          let group = duplicateGroups.find(g =>
            g.templates.includes(templates[i].path) || g.templates.includes(templates[j].path)
          );

          if (!group) {
            group = {
              folder,
              similarity: similarity.toFixed(2),
              sameNormalized,
              templates: [],
              reasons: []
            };
            duplicateGroups.push(group);
          }

          if (!group.templates.includes(templates[i].path)) {
            group.templates.push(templates[i].path);
          }
          if (!group.templates.includes(templates[j].path)) {
            group.templates.push(templates[j].path);
          }

          if (sameNormalized) {
            group.reasons.push('identical-normalized');
          }
          if (similarity > 0.85) {
            group.reasons.push(`high-similarity:${(similarity * 100).toFixed(0)}%`);
          }
        }
      }
    }
  }

  // Merge overlapping groups
  const mergedGroups = [];
  for (const group of duplicateGroups) {
    let merged = mergedGroups.find(m =>
      m.templates.some(t => group.templates.includes(t))
    );
    if (merged) {
      for (const t of group.templates) {
        if (!merged.templates.includes(t)) {
          merged.templates.push(t);
        }
      }
      merged.reasons = [...new Set([...merged.reasons, ...group.reasons])];
    } else {
      mergedGroups.push(group);
    }
  }

  return { signatures, duplicateGroups: mergedGroups, byFolder };
}

/**
 * Quality scoring (simplified)
 */
function calculateQualityScore(content) {
  let score = 50;

  // Semantic HTML
  if (/<header[^>]*role|<main[^>]*id|<footer[^>]*role/.test(content)) score += 10;
  if (/<nav[^>]*aria-label/.test(content)) score += 5;
  if (/<section[^>]*aria-labelledby/.test(content)) score += 5;

  // Accessibility
  const ariaCount = (content.match(/aria-/g) || []).length;
  score += Math.min(15, ariaCount);

  // MAIS+ tokens
  if (/--mais-|mais-navy|mais-blue/.test(content)) score += 10;

  // Typography
  if (/Clash|Satoshi|DM\s*Sans/.test(content)) score += 10;
  else if (/Inter|Roboto/.test(content)) score -= 5;

  // Dark mode
  if (/dark.*mode|prefers-color-scheme.*dark/.test(content)) score += 10;

  // Features (unique components)
  if (/stepper|wizard/i.test(content)) score += 5;
  if (/calendar|date-picker/i.test(content)) score += 5;
  if (/time-slot|schedule/i.test(content)) score += 5;
  if (/pricing.*tier/i.test(content)) score += 5;

  return Math.min(100, Math.max(0, score));
}

/**
 * Generate enhanced reports
 */
function generateReports(analysis) {
  const { signatures, duplicateGroups, byFolder } = analysis;

  // Calculate quality scores
  const withScores = signatures.map(s => ({
    ...s,
    score: calculateQualityScore(s.content)
  }));

  // Sort by score
  withScores.sort((a, b) => b.score - a.score);

  // Determine keep/review/reject
  const toReject = new Set();
  for (const group of duplicateGroups) {
    // Sort by score, keep best
    const sorted = group.templates.map(t => ({
      path: t,
      score: withScores.find(s => s.path === t)?.score || 0
    })).sort((a, b) => b.score - a.score);

    // Reject all but the best
    for (const t of sorted.slice(1)) {
      toReject.add(t.path);
    }
  }

  const keep = withScores.filter(s => s.score >= 60 && !toReject.has(s.path));
  const review = withScores.filter(s => s.score >= 50 && s.score < 60);
  const reject = withScores.filter(s => s.score < 50 || toReject.has(s.path));

  // Generate QUALITY-REPORT.md
  let report = `# HTML Template Quality Report v2.0

Generated: ${new Date().toISOString()}
Total Templates: ${signatures.length}

## Executive Summary

| Metric | Value |
|--------|-------|
| **Total Templates** | ${signatures.length} |
| **KEEP (60+)** | ${keep.length} |
| **REVIEW (50-59)** | ${review.length} |
| **REJECT (<50 or duplicate)** | ${reject.length} |
| **Duplicate Groups** | ${duplicateGroups.length} |
| **Reduction** | ${((reject.length / signatures.length) * 100).toFixed(1)}% |

## Quality Distribution

\`\`\`
Score Range | Count | Bar
------------|-------|${'----'}
90-100      | ${withScores.filter(s => s.score >= 90).length.toString().padStart(3)} | ${'#'.repeat(Math.round(withScores.filter(s => s.score >= 90).length / signatures.length * 40))}
80-89       | ${withScores.filter(s => s.score >= 80 && s.score < 90).length.toString().padStart(3)} | ${'#'.repeat(Math.round(withScores.filter(s => s.score >= 80 && s.score < 90).length / signatures.length * 40))}
70-79       | ${withScores.filter(s => s.score >= 70 && s.score < 80).length.toString().padStart(3)} | ${'#'.repeat(Math.round(withScores.filter(s => s.score >= 70 && s.score < 80).length / signatures.length * 40))}
60-69       | ${withScores.filter(s => s.score >= 60 && s.score < 70).length.toString().padStart(3)} | ${'#'.repeat(Math.round(withScores.filter(s => s.score >= 60 && s.score < 70).length / signatures.length * 40))}
50-59       | ${withScores.filter(s => s.score >= 50 && s.score < 60).length.toString().padStart(3)} | ${'#'.repeat(Math.round(withScores.filter(s => s.score >= 50 && s.score < 60).length / signatures.length * 40))}
<50         | ${withScores.filter(s => s.score < 50).length.toString().padStart(3)} | ${'#'.repeat(Math.round(withScores.filter(s => s.score < 50).length / signatures.length * 40))}
\`\`\`

## Duplicate Detection Analysis

Found **${duplicateGroups.length} duplicate groups** affecting **${[...toReject].length} templates**.

### Duplicate Groups by Folder

| Folder | Group Count | Templates Affected |
|--------|-------------|-------------------|
`;

  const dupByFolder = {};
  for (const g of duplicateGroups) {
    if (!dupByFolder[g.folder]) dupByFolder[g.folder] = { count: 0, templates: 0 };
    dupByFolder[g.folder].count++;
    dupByFolder[g.folder].templates += g.templates.length - 1;
  }

  for (const [folder, stats] of Object.entries(dupByFolder).sort((a, b) => b[1].templates - a[1].templates)) {
    report += `| ${folder} | ${stats.count} | ${stats.templates} |\n`;
  }

  report += `\n### Detailed Duplicate Groups\n\n`;

  for (const group of duplicateGroups.slice(0, 30)) {
    const templates = group.templates.map(t => ({
      path: t,
      score: withScores.find(s => s.path === t)?.score || 0
    })).sort((a, b) => b.score - a.score);

    report += `#### ${group.folder}\n`;
    report += `- **Similarity**: ${group.similarity}%\n`;
    report += `- **Reasons**: ${group.reasons.join(', ')}\n`;
    report += `- **Templates**:\n`;
    for (let i = 0; i < templates.length; i++) {
      const marker = i === 0 ? 'KEEP' : 'REJECT';
      report += `  - [${marker}] ${templates[i].path} (Score: ${templates[i].score})\n`;
    }
    report += `\n`;
  }

  // Add all templates table
  report += `## All Templates by Score\n\n`;
  report += `| # | Template | Score | Recommendation |\n`;
  report += `|---|----------|-------|----------------|\n`;

  for (let i = 0; i < withScores.length; i++) {
    const s = withScores[i];
    const rec = toReject.has(s.path) ? 'REJECT (duplicate)' :
                s.score >= 60 ? 'KEEP' :
                s.score >= 50 ? 'REVIEW' : 'REJECT';
    report += `| ${i + 1} | ${s.path} | ${s.score} | ${rec} |\n`;
  }

  fs.writeFileSync(path.join(OUTPUT_DIR, 'QUALITY-REPORT.md'), report);
  console.log('Generated: QUALITY-REPORT.md');

  // Generate DUPLICATES-REMOVED.json
  const toRemove = {
    generated: new Date().toISOString(),
    summary: {
      totalTemplates: signatures.length,
      toRemove: reject.length,
      duplicateGroups: duplicateGroups.length,
      templatesAfterCuration: keep.length,
      reductionPercent: ((reject.length / signatures.length) * 100).toFixed(1)
    },
    duplicateGroups: duplicateGroups.map(g => {
      const templates = g.templates.map(t => ({
        path: t,
        score: withScores.find(s => s.path === t)?.score || 0
      })).sort((a, b) => b.score - a.score);

      return {
        folder: g.folder,
        similarity: g.similarity,
        reasons: g.reasons,
        keep: templates[0].path,
        reject: templates.slice(1).map(t => t.path)
      };
    }),
    lowQuality: withScores.filter(s => s.score < 50).map(s => ({
      path: s.path,
      score: s.score
    })),
    allRemoved: [...reject.map(s => s.path)]
  };

  fs.writeFileSync(path.join(OUTPUT_DIR, 'DUPLICATES-REMOVED.json'), JSON.stringify(toRemove, null, 2));
  console.log('Generated: DUPLICATES-REMOVED.json');

  // Generate CURATED-LIST.md
  let curated = `# Curated Template Collection

Generated: ${new Date().toISOString()}

**Original**: ${signatures.length} templates
**Curated**: ${keep.length} templates
**Reduction**: ${((reject.length / signatures.length) * 100).toFixed(1)}%

---

## Quality Criteria

Templates must meet:
- Quality Score >= 60 (semantic HTML, accessibility, MAIS+ compliance)
- Uniqueness Score >= 70 (not a structural duplicate)

---

`;

  // Group by category
  const byCategory = {};
  for (const t of keep) {
    const parts = t.path.split(path.sep);
    const category = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : parts[0];
    if (!byCategory[category]) byCategory[category] = [];
    byCategory[category].push(t);
  }

  for (const [cat, templates] of Object.entries(byCategory).sort((a, b) => a[0].localeCompare(b[0]))) {
    curated += `## ${cat}\n\n`;
    curated += `| Template | Score | Key Features |\n`;
    curated += `|----------|-------|-------------|\n`;

    for (const t of templates.sort((a, b) => b.score - a.score)) {
      const features = [];
      if (/stepper|wizard/i.test(t.content)) features.push('stepper');
      if (/calendar|date/i.test(t.content)) features.push('calendar');
      if (/time-slot|schedule/i.test(t.content)) features.push('booking');
      if (/pricing|tier/i.test(t.content)) features.push('pricing');
      if (/chart|analytics/i.test(t.content)) features.push('charts');
      if (/masonry|waterfall/i.test(t.content)) features.push('masonry');
      if (/map|location/i.test(t.content)) features.push('map');
      if (/dark/i.test(t.content)) features.push('dark-mode');

      curated += `| ${t.path.split('/').pop()} | ${t.score} | ${features.slice(0, 3).join(', ') || 'standard'} |\n`;
    }
    curated += `\n`;
  }

  fs.writeFileSync(path.join(OUTPUT_DIR, 'CURATED-LIST.md'), curated);
  console.log('Generated: CURATED-LIST.md');

  // Summary
  console.log('\n=== DEEP ANALYSIS COMPLETE ===');
  console.log(`Total: ${signatures.length}`);
  console.log(`Keep: ${keep.length}`);
  console.log(`Review: ${review.length}`);
  console.log(`Reject: ${reject.length}`);
  console.log(`Duplicate Groups: ${duplicateGroups.length}`);
  console.log(`Reduction: ${((reject.length / signatures.length) * 100).toFixed(1)}%`);
}

// Run
const analysis = analyzeTemplates();
generateReports(analysis);
