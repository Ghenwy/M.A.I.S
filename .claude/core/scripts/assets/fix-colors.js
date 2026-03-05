#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * fix-colors.js -- F1: MAIS+ Asset Color Unification
 * Gem7+MR1: Unify 3 non-canonical palettes -> canonical product_ui tokens
 * Remediates font violations (RUNNABILITY_GAP: text-to-path requires manual Inkscape)
 */

'use strict';

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const ASSETS = path.join(PROJECT_ROOT, '.claude/core/assetsGraficos/imagenes');

const CANONICAL_ROOT = `<style>
:root {
  --mais-black:      #000000;
  --mais-white:      #FFFFFF;
  --mais-blue:       #1E90FF;
  --mais-green:      #32CD32;
  --mais-greenLight: #7FFF00;
  --mais-grey:       #ADB5BD;
}
</style>`;

// 9-rule color substitution map (case-insensitive)
const COLOR_SUBS = [
  ['#0E76BC', '#1E90FF'],
  ['#0078C0', '#1E90FF'],
  ['#00558C', '#1E90FF'],
  ['#6DBE45', '#32CD32'],
  ['#48B048', '#32CD32'],
  ['#28B446', '#32CD32'],
  ['#A8D88A', '#7FFF00'],
  ['#90D060', '#7FFF00'],
  ['#82D732', '#7FFF00'],
  ['#BFC3C7', '#ADB5BD'],
];

function applyColorSubs(content) {
  let result = content;
  for (const [wrong, correct] of COLOR_SUBS) {
    result = result.replace(new RegExp(wrong, 'gi'), correct);
  }
  return result;
}

function writeIfChanged(filePath, newContent, original, label) {
  if (newContent !== original) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    return true;
  }
  return false;
}

// STEP 1: Add :root block to sprite
function fixSprite() {
  const filePath = path.join(ASSETS, 'svg/sprites/maisplus-icons.sprite.svg');
  if (!fs.existsSync(filePath)) { console.log('[SKIP] Sprite not found'); return; }
  const content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('--mais-blue')) {
    console.log('[SKIP] Sprite: :root already present');
    return;
  }
  // Insert after <svg...> opening tag
  const newContent = content.replace(/(<svg[^>]*>)/, `$1\n${CANONICAL_ROOT}`);
  fs.writeFileSync(filePath, newContent, 'utf8');
  console.log('[OK]   Sprite: :root block inserted');
}

// STEP 2: Replace wrong :root block in 20 color icons
function fixColorIcons() {
  const dir = path.join(ASSETS, 'svg/iconos/color');
  if (!fs.existsSync(dir)) { console.log('[SKIP] Color icons dir not found'); return; }
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
  let fixed = 0;
  for (const file of files) {
    const filePath = path.join(dir, file);
    const original = fs.readFileSync(filePath, 'utf8');
    // Replace <style>:root{...}</style> with canonical block
    const newContent = original.replace(
      /<style>\s*:root\s*\{[\s\S]*?\}\s*<\/style>/,
      CANONICAL_ROOT
    );
    if (writeIfChanged(filePath, newContent, original)) fixed++;
  }
  console.log(`[OK]   Color icons: ${fixed}/${files.length} :root blocks replaced`);
}

// STEP 3: Apply hex substitutions to graficos and logos
function fixHexInDir(dir, label) {
  if (!fs.existsSync(dir)) { console.log(`[SKIP] ${label}: dir not found`); return; }
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
  let changed = 0;
  for (const file of files) {
    const filePath = path.join(dir, file);
    const original = fs.readFileSync(filePath, 'utf8');
    const newContent = applyColorSubs(original);
    if (writeIfChanged(filePath, newContent, original)) {
      changed++;
      console.log(`  -> fixed: ${file}`);
    }
  }
  console.log(`[OK]   ${label}: ${changed}/${files.length} files updated`);
}

// STEP 4: Fix OFF cells (FFFFFF -> E8E8E8) for isotipo-pattern SVGs
function fixOffCells() {
  // Pure isotipo files: no background rect, all #FFFFFF are OFF cells
  const pureIsotipoFiles = [
    'svg/graficos/isotipo.svg',
    'svg/graficos/isotipo-dark.svg',
    'svg/graficos/isotipo-minimal.svg',
  ];
  let pureFixed = 0;
  for (const rel of pureIsotipoFiles) {
    const filePath = path.join(ASSETS, rel);
    if (!fs.existsSync(filePath)) continue;
    const original = fs.readFileSync(filePath, 'utf8');
    const newContent = original.replace(/fill="#FFFFFF"/g, 'fill="#E8E8E8"');
    if (writeIfChanged(filePath, newContent, original)) {
      pureFixed++;
      console.log(`  -> isotipo OFF cells: ${path.basename(filePath)}`);
    }
  }

  // Files with background: only fix <rect> elements that also have a stroke attribute
  // Pattern catches: fill="#FFFFFF" on elements with stroke (OFF cells, not background)
  const dirsWithBg = [
    path.join(ASSETS, 'svg/graficos'),
    path.join(ASSETS, 'logos'),
  ];
  let strokeFixed = 0;
  for (const dir of dirsWithBg) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
    for (const file of files) {
      const filePath = path.join(dir, file);
      const original = fs.readFileSync(filePath, 'utf8');
      // Match rect elements with BOTH fill="#FFFFFF" AND stroke attribute
      // Replace fill="#FFFFFF" -> fill="#E8E8E8" ONLY within such elements
      let newContent = original;
      // Pattern: fill="#FFFFFF" appearing before stroke= in a <rect>
      newContent = newContent.replace(
        /(<rect\b[^>]*?)fill="#FFFFFF"([^>]*?stroke\s*=)/g,
        '$1fill="#E8E8E8"$2'
      );
      // Pattern: stroke= appearing before fill="#FFFFFF" in a <rect>
      newContent = newContent.replace(
        /(<rect\b[^>]*?stroke\s*=[^>]*?)fill="#FFFFFF"/g,
        '$1fill="#E8E8E8"'
      );
      if (newContent !== original) {
        fs.writeFileSync(filePath, newContent, 'utf8');
        strokeFixed++;
        console.log(`  -> stroke OFF cells: ${file}`);
      }
    }
  }
  console.log(`[OK]   OFF cells: ${pureFixed} isotipo + ${strokeFixed} stroke-based files fixed`);
}

// STEP 5: Font violation remediation (MR1)
// Strategy: replace prohibited font-family with MAIS+ canonical fonts + add FONT-TODO comment
// RUNNABILITY_GAP: text-to-path conversion requires Inkscape or rendering engine
function fixFontViolations() {
  const fontFiles = [
    { path: 'logos/logo-framework.svg',        from: 'Arial, sans-serif',   to: "'Clash Display', 'Satoshi', sans-serif" },
    { path: 'logos/logo-framework-dark.svg',   from: 'Arial, sans-serif',   to: "'Clash Display', 'Satoshi', sans-serif" },
    { path: 'svg/graficos/banner-horizontal.svg', from: 'Arial, sans-serif', to: "'Clash Display', 'Satoshi', sans-serif" },
    { path: 'logos/logo-text-only.svg',        from: 'Arial, sans-serif',   to: "'Clash Display', 'Satoshi', sans-serif" },
    {
      path: 'logos/maisplus_framework_light.svg',
      from: 'Inter, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif',
      to: "'Clash Display', 'Satoshi', sans-serif"
    },
    {
      path: 'logos/maisplus_framework_dark.svg',
      from: 'Inter, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif',
      to: "'Clash Display', 'Satoshi', sans-serif"
    },
  ];

  let fixed = 0;
  const runnabilityGaps = [];

  for (const { path: rel, from, to } of fontFiles) {
    const filePath = path.join(ASSETS, rel);
    if (!fs.existsSync(filePath)) {
      console.log(`  [SKIP] ${rel}: not found`);
      continue;
    }
    const original = fs.readFileSync(filePath, 'utf8');
    if (!original.includes(from)) {
      // Try case-insensitive partial match for Inter files
      if (!original.includes('font-family')) {
        console.log(`  [SKIP] ${rel}: no font-family found`);
        continue;
      }
    }
    // Replace font-family value
    let newContent = original.replace(
      new RegExp(`font-family="[^"]*${from.split(',')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^"]*"`, 'gi'),
      `font-family="${to}" <!-- FONT-TODO: convert text to <path> for full brand compliance -->`
    );
    // Fallback: replace any remaining font-family with prohibited fonts
    newContent = newContent.replace(
      /font-family="[^"]*(?:Arial|Inter|Roboto|Helvetica|system-ui)[^"]*"/gi,
      `font-family="${to}" <!-- FONT-TODO: convert text to path -->`
    );

    if (newContent !== original) {
      fs.writeFileSync(filePath, newContent, 'utf8');
      fixed++;
      runnabilityGaps.push(rel);
      console.log(`  -> font fixed: ${path.basename(rel)}`);
    }
  }

  console.log(`[OK]   Fonts: ${fixed} files updated`);
  if (runnabilityGaps.length > 0) {
    console.log('  RUNNABILITY_GAP: Text-to-path conversion required for:');
    for (const f of runnabilityGaps) console.log(`    - ${f}`);
    console.log('  Convert manually with Inkscape: Text > Convert to Path');
  }
}

// VERIFICATION
function verify() {
  console.log('\n--- Verification ---');
  const wrongColors = COLOR_SUBS.map(([w]) => w);
  let violations = 0;

  const dirsToScan = [
    path.join(ASSETS, 'svg/sprites'),
    path.join(ASSETS, 'svg/graficos'),
    path.join(ASSETS, 'svg/iconos/color'),
    path.join(ASSETS, 'logos'),
  ];

  for (const dir of dirsToScan) {
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.svg'))) {
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      for (const wrong of wrongColors) {
        if (content.toLowerCase().includes(wrong.toLowerCase())) {
          console.log(`  FAIL: ${file} still contains ${wrong}`);
          violations++;
        }
      }
    }
  }

  if (violations === 0) {
    console.log('[PASS] Zero wrong colors remaining');
  } else {
    console.log(`[FAIL] ${violations} color violations remain`);
  }

  // Check font violations
  let fontViolations = 0;
  for (const dir of dirsToScan) {
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.svg'))) {
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      if (/font-family="[^"]*(?:Arial|Inter\b|Roboto|Helvetica)[^"]*"/i.test(content)) {
        console.log(`  FAIL: ${file} still has prohibited font-family`);
        fontViolations++;
      }
    }
  }
  if (fontViolations === 0) {
    console.log('[PASS] Zero prohibited font-family values');
  } else {
    console.log(`[FAIL] ${fontViolations} font violations remain`);
    console.log('  Note: MAIS+ canonical fonts require font files to be available at render time');
  }
}

// MAIN
function main() {
  console.log('=== F1: MAIS+ Color Unification (Gem7+MR1) ===\n');

  fixSprite();
  fixColorIcons();

  console.log('\n[STEP 3] Hex substitutions in graficos...');
  fixHexInDir(path.join(ASSETS, 'svg/graficos'), 'Graficos');

  console.log('\n[STEP 3b] Hex substitutions in logos...');
  fixHexInDir(path.join(ASSETS, 'logos'), 'Logos');

  console.log('\n[STEP 4] OFF cell fixes (FFFFFF -> E8E8E8)...');
  fixOffCells();

  console.log('\n[STEP 5] Font violation remediation...');
  fixFontViolations();

  verify();

  console.log('\n=== F1 Complete ===');
}

main();
