#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * fix-a11y.js -- F2: MAIS+ Asset Accessibility + Dimension Remediation
 * MR3+Gem4: Add WCAG a11y to all SVGs, remove hardcoded dimensions from logos/graficos
 */

'use strict';

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const ASSETS = path.join(PROJECT_ROOT, '.claude/core/assetsGraficos/imagenes');

// A11y metadata lookup: file basename -> { title, desc }
const LOGOS_A11Y = {
  'logo-framework-dark-blend.svg': { title: 'MAIS+ Framework Logo Blend',  desc: 'Logo MAIS+ Framework con modo blend' },
  'logo-framework-dark.svg':       { title: 'MAIS+ Framework Logo Dark',   desc: 'Logo MAIS+ Framework variante oscura' },
  'logo-framework.svg':            { title: 'MAIS+ Framework Logo',        desc: 'Logo del framework MAIS+' },
  'logo-network-dark.svg':         { title: 'MAIS+ Network Logo Dark',     desc: 'Logo MAIS+ Network variante oscura' },
  'logo-network.svg':              { title: 'MAIS+ Network Logo',          desc: 'Logo MAIS+ Network' },
  'logo-text-only.svg':            { title: 'MAIS+ Text Logo',             desc: 'Logotipo textual MAIS+ sin isotipo' },
  'maisplus_framework_dark.svg':   { title: 'MAIS+ Framework Dark',        desc: 'Logo MAIS+ Framework fondo oscuro' },
  'maisplus_framework_light.svg':  { title: 'MAIS+ Framework Light',       desc: 'Logo MAIS+ Framework fondo claro' },
  'maisplus_network_dark.svg':     { title: 'MAIS+ Network Dark',          desc: 'Logo MAIS+ Network fondo oscuro' },
  'maisplus_network_light.svg':    { title: 'MAIS+ Network Light',         desc: 'Logo MAIS+ Network fondo claro' },
};

const GRAFICOS_A11Y = {
  'badge-round.svg':          { title: 'MAIS+ Badge',              desc: 'Badge circular con isotipo MAIS+' },
  'banner-horizontal.svg':    { title: 'MAIS+ Banner',             desc: 'Banner horizontal con isotipo y texto MAIS+ Framework' },
  'favicon.svg':              { title: 'MAIS+ Favicon',            desc: 'Favicon del framework MAIS+ con isotipo de 7 celdas' },
  'icon-square.svg':          { title: 'MAIS+ Icon Square',        desc: 'Icono cuadrado con isotipo MAIS+' },
  'isotipo-dark.svg':         { title: 'MAIS+ Isotipo Dark',       desc: 'Simbolo isotipo MAIS+ variante oscura' },
  'isotipo-minimal.svg':      { title: 'MAIS+ Isotipo Minimal',    desc: 'Simbolo isotipo MAIS+ variante minimal' },
  'isotipo.svg':              { title: 'MAIS+ Isotipo',            desc: 'Simbolo isotipo de 7 celdas del framework MAIS+' },
  'loader-animated.svg':      { title: 'MAIS+ Loader',             desc: 'Animacion de carga con el isotipo de 7 celdas' },
  'mais_framework_variant.svg': { title: 'MAIS+ Framework Variant', desc: 'Variante del logo MAIS+ Framework' },
  'mais_icon_core.svg':       { title: 'MAIS+ Icon Core',          desc: 'Icono core del sistema MAIS+' },
  'mais_logo_horizontal_dark.svg': { title: 'MAIS+ Logo Horizontal Dark', desc: 'Logo horizontal MAIS+ en modo oscuro' },
  'monogram-black.svg':       { title: 'MAIS+ Monogram Black',     desc: 'Monograma MAIS+ en negro' },
  'monogram-white.svg':       { title: 'MAIS+ Monogram White',     desc: 'Monograma MAIS+ en blanco' },
  'social-media-square.svg':  { title: 'MAIS+ Social Media',       desc: 'Imagen cuadrada MAIS+ para redes sociales' },
};

// Extract icon name from filename for desc generation
function iconNameFromFile(filename) {
  return path.basename(filename, '.svg').replace(/-/g, ' ');
}

// STEP 1: Add role/title/desc to logos and graficos
function addA11yToLogosGraficos(dir, lookup, label) {
  if (!fs.existsSync(dir)) { console.log(`[SKIP] ${label}: dir not found`); return; }
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
  let updated = 0;

  for (const file of files) {
    const meta = lookup[file];
    if (!meta) {
      console.log(`  [WARN] No a11y metadata for: ${file}`);
      continue;
    }
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    const original = content;

    // 1a. Ensure role="img" aria-labelledby="title desc" on <svg> element
    if (!content.includes('role="img"')) {
      content = content.replace(/(<svg\b)/, '$1 role="img" aria-labelledby="title desc"');
    } else if (!content.includes('aria-labelledby')) {
      content = content.replace(/role="img"/, 'role="img" aria-labelledby="title desc"');
    }

    // 1b. Ensure <title id="title"> exists (insert after <svg...> opening)
    if (!content.includes('<title')) {
      const titleBlock = `\n<title id="title">${meta.title}</title>\n<desc id="desc">${meta.desc}</desc>`;
      content = content.replace(/(<svg\b[^>]*>)/, `$1${titleBlock}`);
    } else {
      // Title exists: ensure it has id="title"
      content = content.replace(/<title(?!\s+id=)>/, '<title id="title">');
      content = content.replace(/<title\s+id="[^"]*">([^<]*)<\/title>/, `<title id="title">${meta.title}</title>`);
      // Add desc if missing
      if (!content.includes('<desc')) {
        content = content.replace(
          /(<title[^>]*>[^<]*<\/title>)/,
          `$1\n<desc id="desc">${meta.desc}</desc>`
        );
      } else {
        // Update desc id if missing
        content = content.replace(/<desc(?!\s+id=)>/, '<desc id="desc">');
      }
    }

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      updated++;
      console.log(`  -> a11y added: ${file}`);
    }
  }
  console.log(`[OK]   ${label}: ${updated}/${files.length} files updated`);
}

// STEP 2: Add <desc> to icons (mono + color)
function addDescToIcons(dir, label) {
  if (!fs.existsSync(dir)) { console.log(`[SKIP] ${label}: dir not found`); return; }
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
  let updated = 0;

  for (const file of files) {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    const original = content;

    // Ensure <title> has id="title"
    content = content.replace(/<title(?!\s+id=)>/, '<title id="title">');

    // Add <desc id="desc"> after <title> if missing
    if (!content.includes('<desc')) {
      const iconName = iconNameFromFile(file);
      const descText = `Icono ${iconName} del sistema MAIS+ con marca isotipo`;
      content = content.replace(
        /(<title[^>]*>[^<]*<\/title>)/,
        `$1\n<desc id="desc">${descText}</desc>`
      );
    } else {
      // Ensure existing desc has id
      content = content.replace(/<desc(?!\s+id=)>/, '<desc id="desc">');
    }

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      updated++;
    }
  }
  console.log(`[OK]   ${label}: ${updated}/${files.length} icons got <desc>`);
}

// STEP 3: Add prefers-reduced-motion to loader-animated.svg
function fixLoaderAnimation() {
  const filePath = path.join(ASSETS, 'svg/graficos/loader-animated.svg');
  if (!fs.existsSync(filePath)) { console.log('[SKIP] loader-animated.svg not found'); return; }

  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('prefers-reduced-motion')) {
    console.log('[SKIP] loader: prefers-reduced-motion already present');
    return;
  }

  // Add before </style>
  const reducedMotionCSS = `    @media (prefers-reduced-motion: reduce) {
      .cube1,.cube2,.cube3,.cube4,.cube5,.cube6,.cube7 { animation: none; opacity: 1; }
    }`;

  content = content.replace('</style>', `${reducedMotionCSS}\n  </style>`);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('[OK]   loader-animated.svg: prefers-reduced-motion added');
}

// STEP 4: Remove hardcoded width/height from logos and graficos (keep viewBox)
function removeHardcodedDimensions(dir, label) {
  if (!fs.existsSync(dir)) { console.log(`[SKIP] ${label}: dir not found`); return; }
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
  let updated = 0;

  for (const file of files) {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    const original = content;

    // Remove width="..." and height="..." from the root <svg> element only
    // Match the opening <svg> tag and remove width/height within it
    content = content.replace(
      /(<svg\b[^>]*?) width="[^"]*"([^>]*>)/,
      '$1$2'
    );
    content = content.replace(
      /(<svg\b[^>]*?) height="[^"]*"([^>]*>)/,
      '$1$2'
    );

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      updated++;
      console.log(`  -> dimensions removed: ${file}`);
    }
  }
  console.log(`[OK]   ${label}: ${updated}/${files.length} files updated`);
}

// VERIFICATION
function verify() {
  console.log('\n--- Verification ---');

  // Check role="img" coverage in logos and graficos
  const logosDir = path.join(ASSETS, 'logos');
  const graficosDir = path.join(ASSETS, 'svg/graficos');
  let missingRole = 0;
  let missingDesc = 0;
  let hardcodedDims = 0;

  for (const dir of [logosDir, graficosDir]) {
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.svg'))) {
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      if (!content.includes('role="img"')) { missingRole++; console.log(`  FAIL role: ${file}`); }
      if (!content.includes('<desc'))      { missingDesc++;  console.log(`  FAIL desc: ${file}`); }
      if (/ width="\d/.test(content))      { hardcodedDims++; console.log(`  FAIL dims: ${file}`); }
    }
  }

  // Check icons have <desc>
  let iconsMissingDesc = 0;
  for (const iconDir of ['svg/iconos/mono', 'svg/iconos/color']) {
    const dir = path.join(ASSETS, iconDir);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.svg'))) {
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      if (!content.includes('<desc')) { iconsMissingDesc++; console.log(`  FAIL icon desc: ${file}`); }
    }
  }

  // Check loader
  const loaderPath = path.join(ASSETS, 'svg/graficos/loader-animated.svg');
  const loaderOk = fs.existsSync(loaderPath) && fs.readFileSync(loaderPath, 'utf8').includes('prefers-reduced-motion');

  console.log(`\nrole="img" missing: ${missingRole} (expected: 0)`);
  console.log(`<desc> missing logos/graficos: ${missingDesc} (expected: 0)`);
  console.log(`hardcoded dimensions: ${hardcodedDims} (expected: 0)`);
  console.log(`icons missing <desc>: ${iconsMissingDesc} (expected: 0)`);
  console.log(`loader prefers-reduced-motion: ${loaderOk ? 'PASS' : 'FAIL'}`);

  const allPass = missingRole === 0 && missingDesc === 0 && hardcodedDims === 0 && iconsMissingDesc === 0 && loaderOk;
  console.log(allPass ? '\n[PASS] All F2 checks passed' : '\n[FAIL] Some checks failed -- review above');
}

// MAIN
function main() {
  console.log('=== F2: MAIS+ A11y + Dimension Remediation (MR3+Gem4) ===\n');

  console.log('[STEP 1] Adding a11y to logos...');
  addA11yToLogosGraficos(path.join(ASSETS, 'logos'), LOGOS_A11Y, 'Logos');

  console.log('\n[STEP 1b] Adding a11y to graficos...');
  addA11yToLogosGraficos(path.join(ASSETS, 'svg/graficos'), GRAFICOS_A11Y, 'Graficos');

  console.log('\n[STEP 2a] Adding <desc> to mono icons...');
  addDescToIcons(path.join(ASSETS, 'svg/iconos/mono'), 'Mono icons');

  console.log('\n[STEP 2b] Adding <desc> to color icons...');
  addDescToIcons(path.join(ASSETS, 'svg/iconos/color'), 'Color icons');

  console.log('\n[STEP 3] Loader animation fix...');
  fixLoaderAnimation();

  console.log('\n[STEP 4a] Removing hardcoded dimensions from logos...');
  removeHardcodedDimensions(path.join(ASSETS, 'logos'), 'Logos');

  console.log('\n[STEP 4b] Removing hardcoded dimensions from graficos...');
  removeHardcodedDimensions(path.join(ASSETS, 'svg/graficos'), 'Graficos');

  verify();

  console.log('\n=== F2 Complete ===');
}

main();
