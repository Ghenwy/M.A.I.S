#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * style-guide-generator - MAIS+ Framework Design System
 * Generates complete standalone HTML style guide from tokens
 * Pure function: f(tokens, logoDataUri) -> HTML string
 * @usage const { generateStyleGuide } = require('./style-guide-generator');
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { getFrameworkVersion } = require('../../shared/framework-version');

const FRAMEWORK_VERSION = getFrameworkVersion();

/**
 * @owner mais_tech_one
 * Determine if a hex color is light (for text contrast)
 * @param {string} hex
 * @returns {boolean}
 */
function isLightColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 128;
}

/**
 * @owner mais_tech_one
 * Render color swatches section
 * @param {Object} tokens
 * @returns {string} HTML string
 */
function renderColors(tokens) {
  const productColors = Object.entries(tokens.product_ui.colors).map(([name, hex]) => {
    const isLight = isLightColor(hex);
    const textColor = isLight ? '#0B0B45' : '#FFFFFF';
    return `<div style="display:inline-block;margin:8px;vertical-align:top;text-align:center;">
      <div style="width:120px;height:80px;background:${hex};border-radius:8px;border:1px solid rgba(0,0,0,0.1);box-shadow:0 2px 4px rgba(11,11,69,0.10);display:flex;align-items:center;justify-content:center;">
        <span style="font-size:11px;font-family:'DM Sans',sans-serif;color:${textColor};font-weight:600;">${hex}</span>
      </div>
      <div style="margin-top:6px;font-size:12px;font-family:'DM Sans',sans-serif;color:#212121;font-weight:500;">${name}</div>
    </div>`;
  }).join('');

  const mktColors = Object.entries(tokens.marketing.scales.primary).map(([shade, hex]) => {
    const isLight = isLightColor(hex);
    const textColor = isLight ? '#0B0B45' : '#FFFFFF';
    return `<div style="display:inline-block;margin:4px;vertical-align:top;">
      <div style="width:80px;height:50px;background:${hex};border-radius:4px;display:flex;align-items:center;justify-content:center;">
        <span style="font-size:10px;font-family:'DM Sans',sans-serif;color:${textColor};">${shade}</span>
      </div>
    </div>`;
  }).join('');

  return `
    <section id="colors" style="margin-bottom:48px;">
      <h2 style="font-family:'Clash Display',sans-serif;font-size:24px;font-weight:600;color:#0B0B45;margin-bottom:24px;padding-bottom:8px;border-bottom:2px solid #E8E8E8;">
        Color Tokens
      </h2>
      <h3 style="font-family:'Satoshi',sans-serif;font-size:16px;font-weight:600;color:#212121;margin-bottom:16px;">Product UI</h3>
      <div style="margin-bottom:32px;">${productColors}</div>
      <h3 style="font-family:'Satoshi',sans-serif;font-size:16px;font-weight:600;color:#212121;margin-bottom:16px;">Marketing Primary Scale</h3>
      <div>${mktColors}</div>
    </section>`;
}

/**
 * @owner mais_tech_one
 * Render typography specimen section
 * @param {Object} tokens
 * @returns {string} HTML string
 */
function renderTypography(tokens) {
  const { approved, forbidden } = tokens.typography;
  const specimens = Object.entries(approved).map(([role, font]) => {
    return `<div style="margin-bottom:24px;padding:24px;background:#FAFAFA;border-radius:8px;border:1px solid #E8E8E8;">
      <div style="font-size:12px;font-family:'DM Sans',sans-serif;color:#757575;margin-bottom:8px;text-transform:uppercase;letter-spacing:0.05em;">${role}</div>
      <div style="font-family:'${font}',sans-serif;font-size:36px;color:#0B0B45;line-height:1.2;">${font}</div>
      <div style="font-family:'${font}',sans-serif;font-size:16px;color:#424242;margin-top:8px;">
        The quick brown fox jumps over the lazy dog. 0123456789
      </div>
      <div style="margin-top:8px;font-size:11px;font-family:'DM Sans',sans-serif;color:#9E9E9E;">--mais-font-${role}: '${font}'</div>
    </div>`;
  }).join('');

  const forbiddenList = forbidden.map(f =>
    `<span style="display:inline-block;margin:4px;padding:4px 10px;background:#FFF0F0;border:1px solid #FFCCCC;border-radius:4px;font-family:'DM Sans',sans-serif;font-size:12px;color:#CC0000;">${f}</span>`
  ).join('');

  return `
    <section id="typography" style="margin-bottom:48px;">
      <h2 style="font-family:'Clash Display',sans-serif;font-size:24px;font-weight:600;color:#0B0B45;margin-bottom:24px;padding-bottom:8px;border-bottom:2px solid #E8E8E8;">
        Typography
      </h2>
      ${specimens}
      <div style="margin-top:24px;padding:16px;background:#FFF8F8;border:1px solid #FFCCCC;border-radius:8px;">
        <div style="font-size:12px;font-family:'DM Sans',sans-serif;color:#CC0000;font-weight:700;margin-bottom:8px;">FORBIDDEN FONTS -- never use:</div>
        ${forbiddenList}
      </div>
    </section>`;
}

/**
 * @owner mais_tech_one
 * Render shadows section
 * @param {Object} tokens
 * @returns {string} HTML string
 */
function renderShadows(tokens) {
  const { shadows } = tokens.product_ui;
  const cards = Object.entries(shadows).map(([name, value]) => {
    return `<div style="display:inline-block;margin:12px;vertical-align:top;text-align:center;">
      <div style="width:140px;height:100px;background:#FFFFFF;border-radius:8px;box-shadow:${value};display:flex;align-items:center;justify-content:center;">
        <span style="font-size:11px;font-family:'DM Sans',sans-serif;color:#757575;">${name}</span>
      </div>
      <div style="margin-top:8px;font-size:11px;font-family:'DM Sans',sans-serif;color:#424242;">--mais-${name}</div>
    </div>`;
  }).join('');

  return `
    <section id="shadows" style="margin-bottom:48px;">
      <h2 style="font-family:'Clash Display',sans-serif;font-size:24px;font-weight:600;color:#0B0B45;margin-bottom:24px;padding-bottom:8px;border-bottom:2px solid #E8E8E8;">
        Shadow Tokens
      </h2>
      <div style="background:#F5F5F5;padding:24px;border-radius:8px;">${cards}</div>
    </section>`;
}

/**
 * @owner mais_tech_one
 * Render spacing ruler section
 * @param {Object} tokens
 * @returns {string} HTML string
 */
function renderSpacing(tokens) {
  const { spacing } = tokens.product_ui;
  const rows = Object.entries(spacing).map(([name, value]) => {
    const px = Math.round(parseFloat(value) * 16);
    return `<div style="display:flex;align-items:center;margin-bottom:8px;padding:8px 0;border-bottom:1px solid #F5F5F5;">
      <div style="width:120px;font-family:'DM Sans',sans-serif;font-size:13px;color:#424242;font-weight:500;">--mais-${name}</div>
      <div style="width:60px;font-family:'DM Sans',sans-serif;font-size:12px;color:#757575;">${value}</div>
      <div style="width:40px;font-family:'DM Sans',sans-serif;font-size:12px;color:#757575;">${px}px</div>
      <div style="background:#1E90FF;height:8px;border-radius:2px;width:${Math.min(px, 400)}px;"></div>
    </div>`;
  }).join('');

  return `
    <section id="spacing" style="margin-bottom:48px;">
      <h2 style="font-family:'Clash Display',sans-serif;font-size:24px;font-weight:600;color:#0B0B45;margin-bottom:24px;padding-bottom:8px;border-bottom:2px solid #E8E8E8;">
        Spacing Scale (4px grid)
      </h2>
      <div style="background:#FFFFFF;padding:24px;border-radius:8px;border:1px solid #E8E8E8;">${rows}</div>
    </section>`;
}

/**
 * @owner mais_tech_one
 * Render component examples section
 * @param {Object} tokens
 * @returns {string} HTML string
 */
function renderComponents(tokens) {
  const { colors } = tokens.product_ui;
  const { shadows } = tokens.product_ui;

  return `
    <section id="components" style="margin-bottom:48px;">
      <h2 style="font-family:'Clash Display',sans-serif;font-size:24px;font-weight:600;color:#0B0B45;margin-bottom:24px;padding-bottom:8px;border-bottom:2px solid #E8E8E8;">
        Component Examples
      </h2>
      <div style="display:flex;flex-wrap:wrap;gap:16px;margin-bottom:32px;">
        <button style="background:${colors['mais-blue']};color:#FFFFFF;padding:12px 24px;border:none;border-radius:6px;font-family:'Satoshi',sans-serif;font-size:14px;font-weight:600;cursor:pointer;box-shadow:${shadows['shadow-md']};">Primary Action</button>
        <button style="background:${colors['mais-green']};color:#FFFFFF;padding:12px 24px;border:none;border-radius:6px;font-family:'Satoshi',sans-serif;font-size:14px;font-weight:600;cursor:pointer;box-shadow:${shadows['shadow-md']};">Success Action</button>
        <button style="background:transparent;color:${colors['mais-blue']};padding:12px 24px;border:2px solid ${colors['mais-blue']};border-radius:6px;font-family:'Satoshi',sans-serif;font-size:14px;font-weight:600;cursor:pointer;">Ghost Button</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:16px;">
        <div style="background:#FFFFFF;padding:20px;border-radius:8px;box-shadow:${shadows['shadow-md']};min-width:200px;flex:1;">
          <div style="font-family:'Satoshi',sans-serif;font-size:12px;color:#757575;text-transform:uppercase;letter-spacing:0.05em;">Metric</div>
          <div style="font-family:'Clash Display',sans-serif;font-size:28px;font-weight:700;color:${colors['mais-navy']};">94.2%</div>
          <div style="font-size:13px;font-family:'Satoshi',sans-serif;color:${colors['mais-green']};">+2.4% vs last period</div>
        </div>
        <div style="background:${colors['mais-navy']};padding:20px;border-radius:8px;box-shadow:${shadows['shadow-lg']};min-width:200px;flex:1;">
          <div style="font-family:'Satoshi',sans-serif;font-size:12px;color:${colors['mais-sky']};text-transform:uppercase;letter-spacing:0.05em;">Dark Card</div>
          <div style="font-family:'Clash Display',sans-serif;font-size:28px;font-weight:700;color:#FFFFFF;">1,284</div>
          <div style="font-size:13px;font-family:'Satoshi',sans-serif;color:${colors['mais-cyan']};">Active sessions</div>
        </div>
      </div>
    </section>`;
}

/**
 * @owner mais_tech_one
 * Build the complete HTML document
 * @param {string} body - Inner HTML body content
 * @param {string} logoDataUri - Base64 logo data URI
 * @param {Object} tokens - Tokens for metadata
 * @returns {string} Complete HTML document
 */
function buildHtmlDocument(body, logoDataUri, tokens) {
  const logoImg = logoDataUri
    ? `<img src="${logoDataUri}" alt="MAIS+" style="height:32px;filter:brightness(0) invert(1);">`
    : '<span style="font-family:\'Clash Display\',sans-serif;font-size:20px;font-weight:700;color:#FFFFFF;">MAIS+</span>';

  const toggleScript = `
    var isDark = false;
    function toggleTheme() {
      isDark = !isDark;
      document.body.style.background = isDark ? '#0B0B45' : '#F7FBFF';
      document.body.style.color = isDark ? '#FFFFFF' : '#212121';
      document.getElementById('toggle-btn').textContent = isDark ? 'Light Mode' : 'Dark Mode';
    }
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MAIS+ Design System Tokens v${tokens.meta.version}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Satoshi', 'DM Sans', system-ui, sans-serif; background: #F7FBFF; color: #212121; transition: background 0.3s, color 0.3s; }
    @media (max-width: 768px) { .container { padding: 16px !important; } }
    nav { position: sticky; top: 0; background: rgba(247,251,255,0.95); backdrop-filter: blur(8px); border-bottom: 1px solid #E8E8E8; padding: 12px 32px; display: flex; gap: 24px; z-index: 100; }
    nav a { font-family: 'DM Sans', sans-serif; font-size: 13px; color: #424242; text-decoration: none; font-weight: 500; }
    nav a:hover { color: #0B0B45; }
  </style>
</head>
<body>
  <header style="background:linear-gradient(135deg,#0B0B45 0%,#1E90FF 100%);padding:32px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
    <div style="display:flex;align-items:center;gap:16px;">
      ${logoImg}
      <div>
        <h1 style="font-family:'Clash Display',sans-serif;font-size:28px;font-weight:700;color:#FFFFFF;line-height:1.1;">Design System Tokens</h1>
        <p style="font-family:'Satoshi',sans-serif;font-size:14px;color:rgba(255,255,255,0.75);margin-top:4px;">v${tokens.meta.version} | Generated ${new Date().toISOString().split('T')[0]}</p>
      </div>
    </div>
    <button id="toggle-btn" onclick="toggleTheme()" style="background:rgba(255,255,255,0.15);color:#FFFFFF;border:1px solid rgba(255,255,255,0.3);padding:8px 18px;border-radius:6px;font-family:'DM Sans',sans-serif;font-size:13px;cursor:pointer;">Dark Mode</button>
  </header>
  <nav>
    <a href="#colors">Colors</a>
    <a href="#typography">Typography</a>
    <a href="#shadows">Shadows</a>
    <a href="#spacing">Spacing</a>
    <a href="#components">Components</a>
  </nav>
  <main class="container" style="max-width:1200px;margin:0 auto;padding:48px 32px;">
    ${body}
  </main>
  <footer style="text-align:center;padding:32px;border-top:1px solid #E8E8E8;font-family:'DM Sans',sans-serif;font-size:12px;color:#9E9E9E;">
    MAIS+ Framework v${FRAMEWORK_VERSION} | Generated from tokens.json SOT | DO NOT EDIT DIRECTLY
  </footer>
  <script>${toggleScript}</script>
</body>
</html>`;
}

/**
 * @owner mais_tech_one
 * Generate complete standalone HTML style guide
 * @param {Object} tokens - Full tokens object from tokens.json
 * @param {string} logoDataUri - Base64 encoded logo data URI (optional)
 * @returns {string} Complete HTML document string
 */
function generateStyleGuide(tokens, logoDataUri) {
  const sections = [
    renderColors(tokens),
    renderTypography(tokens),
    renderShadows(tokens),
    renderSpacing(tokens),
    renderComponents(tokens)
  ].join('\n');

  return buildHtmlDocument(sections, logoDataUri || '', tokens);
}

module.exports = { generateStyleGuide, renderColors, renderTypography, renderShadows, renderSpacing, renderComponents };
