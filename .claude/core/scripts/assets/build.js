#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * build.js -- F6 (GC3): MAIS+ Asset Optimization Pipeline
 * Phases: SCAN -> VALIDATE -> OPTIMIZE (SVGO) -> RASTER (sharp) -> SYNC -> MANIFEST -> REPORT
 *
 * Usage: node .claude/core/scripts/assets/build.js [--skip-raster] [--skip-optimize]
 */

'use strict';

const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');

// Resolve deps from .claude/core/node_modules
const CORE_MODULES = path.resolve(__dirname, '../../node_modules');
let optimize, sharp;
try {
  const { optimize: svgoOptimize } = require(path.join(CORE_MODULES, 'svgo'));
  optimize = svgoOptimize;
} catch (e) { console.warn('[WARN] svgo not available -- optimize phase skipped'); }
try {
  sharp = require(path.join(CORE_MODULES, 'sharp'));
} catch (e) { console.warn('[WARN] sharp not available -- raster phase skipped'); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const ASSETS_ROOT  = path.join(PROJECT_ROOT, '.claude/core/assetsGraficos');
const IMAGES_DIR   = path.join(ASSETS_ROOT, 'imagenes');
const CONFIG_PATH  = path.join(__dirname, 'build-config.json');
const TOKENS_PATH  = path.join(PROJECT_ROOT, '.claude/core/brandBook/tokens.json');
const REPORTS_DIR  = path.join(PROJECT_ROOT, '.claude/Framework/reports/assets/latest');
const DIST_DIR     = path.join(PROJECT_ROOT, '.claude/core/assetsGraficos/dist');

const ARGS = new Set(process.argv.slice(2));
const SKIP_RASTER   = ARGS.has('--skip-raster');
const SKIP_OPTIMIZE = ARGS.has('--skip-optimize');

// SVGO config for MAIS+ SVGs
const SVGO_CONFIG = {
  multipass: true,
  plugins: [
    'removeDoctype',
    'removeXMLProcInst',
    'removeComments',
    'removeMetadata',
    'removeEditorsNSData',
    'cleanupAttrs',
    'mergeStyles',
    'inlineStyles',
    'minifyStyles',
    { name: 'cleanupNumericValues', params: { floatPrecision: 2 } },
    'convertColors',
    'removeUnusedNS',
    'convertShapeToPath',
    'convertEllipseToCircle',
    { name: 'convertPathData', params: { floatPrecision: 2 } },
    'mergePaths',
    'removeHiddenElems',
    'removeEmptyAttrs',
    'removeEmptyContainers',
    'removeUnknownsAndDefaults',
    // Preserve a11y attributes
    { name: 'removeAttrs', params: { attrs: [] } },
  ],
};

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function scanSVGs(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...scanSVGs(full));
    else if (entry.name.endsWith('.svg')) results.push(full);
  }
  return results;
}

function loadApprovedPalette() {
  try {
    const tokens = JSON.parse(fs.readFileSync(TOKENS_PATH, 'utf8'));
    return (tokens.assets || {})['approved-palette'] || [];
  } catch { return []; }
}

function validateColors(content, approvedPalette, filePath) {
  const violations = [];
  const hexMatches = content.match(/#[0-9A-Fa-f]{6}\b/g) || [];
  for (const hex of [...new Set(hexMatches)]) {
    const upper = hex.toUpperCase();
    if (!approvedPalette.includes(upper) &&
        !approvedPalette.map(c => c.toUpperCase()).includes(upper)) {
      // Marketing palette values are allowed (mkt domain)
      violations.push({ file: path.relative(PROJECT_ROOT, filePath), hex: upper });
    }
  }
  return violations;
}

async function rasterize(svgPath, destDir, sizes, formats) {
  if (!sharp) return [];
  const name = path.basename(svgPath, '.svg');
  const results = [];
  const svgBuffer = fs.readFileSync(svgPath);

  for (const size of sizes) {
    for (const fmt of formats) {
      const destFile = path.join(destDir, `${name}-${size}.${fmt}`);
      try {
        const img = sharp(svgBuffer, { density: 300 }).resize(size, size, { fit: 'contain' });
        if (fmt === 'png') await img.png({ compressionLevel: 9 }).toFile(destFile);
        else if (fmt === 'webp') await img.webp({ quality: 90 }).toFile(destFile);
        results.push({ file: path.relative(PROJECT_ROOT, destFile), size, format: fmt });
      } catch (err) {
        console.warn(`  [WARN] raster failed: ${name}-${size}.${fmt} -- ${err.message}`);
      }
    }
  }
  return results;
}

async function main() {
  const startTime = Date.now();


  // Load config
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  const approvedPalette = loadApprovedPalette();


  // PHASE 1: SCAN

  const allSVGs = scanSVGs(IMAGES_DIR);


  // PHASE 2: VALIDATE

  const colorViolations = [];
  if (approvedPalette.length > 0) {
    for (const svgPath of allSVGs) {
      const content = fs.readFileSync(svgPath, 'utf8');
      // Skip sprite (uses vars) and color icons (dual-domain)
      if (svgPath.includes('sprites') || svgPath.includes('iconos/color')) continue;
      const v = validateColors(content, approvedPalette, svgPath);
      colorViolations.push(...v);
    }
  }
  if (colorViolations.length > 0) {


  } else {

  }

  // PHASE 3: OPTIMIZE (SVGO)

  const optimizeResults = [];
  if (!SKIP_OPTIMIZE && optimize) {
    const optimizeDir = path.join(DIST_DIR, 'optimized');
    fs.mkdirSync(optimizeDir, { recursive: true });

    for (const svgPath of allSVGs) {
      const content  = fs.readFileSync(svgPath, 'utf8');
      const relPath  = path.relative(IMAGES_DIR, svgPath);
      const outPath  = path.join(optimizeDir, relPath);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      try {
        const result = optimize(content, { ...SVGO_CONFIG, path: svgPath });
        const origSize = Buffer.byteLength(content, 'utf8');
        const optSize  = Buffer.byteLength(result.data, 'utf8');
        const savings  = Math.round((1 - optSize / origSize) * 100);
        fs.writeFileSync(outPath, result.data, 'utf8');
        optimizeResults.push({ file: relPath, origSize, optSize, savings });
      } catch (err) {
        console.warn(`  [WARN] SVGO failed: ${relPath} -- ${err.message}`);
        fs.copyFileSync(svgPath, outPath);
      }
    }
    const totalSavings = optimizeResults.reduce((s, r) => s + (r.origSize - r.optSize), 0);

  } else {

  }

  // PHASE 4: RASTER (sharp)

  const rasterResults = [];
  if (!SKIP_RASTER && sharp) {
    const rasterDir = path.join(DIST_DIR, 'raster');
    fs.mkdirSync(rasterDir, { recursive: true });
    for (const relTarget of config.rasterTargets) {
      const srcPath = path.join(IMAGES_DIR, relTarget);
      if (!fs.existsSync(srcPath)) {
        console.warn(`  [SKIP] Not found: ${relTarget}`);
        continue;
      }

      const results = await rasterize(srcPath, rasterDir, config.rasterSizes, config.rasterFormats);
      rasterResults.push(...results);
    }

  } else {

  }

  // PHASE 5: SYNC

  let synced = 0;
  for (const { source, dest } of config.syncTargets) {
    const srcPath  = path.join(ASSETS_ROOT, source);
    const destPath = path.join(PROJECT_ROOT, dest);

    const srcH = sha256(srcPath);
    const dstH = fs.existsSync(destPath) ? sha256(destPath) : null;
    if (srcH !== dstH) {
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.copyFileSync(srcPath, destPath);

      synced++;
    } else {

    }
  }

  // PHASE 6: MANIFEST

  const manifest = { generated: new Date().toISOString(), totalFiles: allSVGs.length, files: [] };
  for (const svgPath of allSVGs) {
    manifest.files.push({
      path: path.relative(PROJECT_ROOT, svgPath),
      sha256: sha256(svgPath).slice(0, 16),
      size: fs.statSync(svgPath).size,
    });
  }
  const manifestPath = path.join(DIST_DIR, 'asset-manifest.json');
  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');


  // PHASE 7: REPORT

  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const report = {
    timestamp: new Date().toISOString(),
    duration: `${((Date.now() - startTime) / 1000).toFixed(2)}s`,
    totalFiles: allSVGs.length,
    colorViolations: colorViolations.length,
    optimized: optimizeResults.length,
    rasterFiles: rasterResults.length,
    wallpapersSynced: synced,
    errors: colorViolations.length > 0 ? colorViolations.slice(0, 20) : [],
    status: colorViolations.length === 0 ? 'PASS' : 'WARN',
  };
  const reportPath = path.join(REPORTS_DIR, 'asset-build-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');


}

main().catch(err => {
  console.error('[FAIL]', err);
  process.exit(1);
});
