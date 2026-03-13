'use strict';
// @owner mais_back_one | @module dashboard-template | @domain mais-agent-studiov2
// Pure presentation layer: takes dashboard data object, returns complete HTML string.
// No I/O, no side effects. Single export: generateDashboardHTML(data).
// External deps: Google Fonts CDN (2 calls) + Chart.js 4.x CDN (1 call).

/**
 * Returns the CSS color variable value for a given grade.
 *
 * @param {string} grade - Grade string: 'S+'|'S'|'A'|'B'|'C'|'D'
 * @returns {string} CSS color hex value
 */
function gradeColor(grade) {
  const map = {
    'S+': '#0EA5E9',
    'S': '#16A34A',
    'A': '#2563EB',
    'B': '#D97706',
    'C': '#EA580C',
    'D': '#DC2626'
  };
  return map[grade] || '#64748B';
}

/**
 * Returns the CSS color for an agent tier badge.
 *
 * @param {string} tier - Tier string: 'challenger'|'master'|'diamond'|'emerald'|'unknown'
 * @returns {string} CSS color hex value
 */
function tierColor(tier) {
  const map = {
    challenger: '#9333EA',
    master: '#2563EB',
    diamond: '#06B6D4',
    emerald: '#16A34A',
    unknown: '#64748B'
  };
  return map[tier] || '#64748B';
}

/**
 * Formats a pass rate number (0-1) as a percentage string.
 *
 * @param {number} rate - Pass rate 0-1
 * @returns {string} Formatted string e.g. "95.2%"
 */
function formatRate(rate) {
  if (typeof rate !== 'number' || isNaN(rate)) return '0.0%';
  return (rate * 100).toFixed(1) + '%';
}

/**
 * Generates a simple inline SVG sparkline polyline for passRateHistory array.
 * Width 60px, height 24px. Values clamped to 0-1 range.
 *
 * @param {number[]} history - Array of pass rates (0-1)
 * @returns {string} SVG markup string
 */
function buildSparkline(history) {
  if (!history || history.length === 0) {
    return '<svg width="60" height="24" viewBox="0 0 60 24"><text x="2" y="16" font-size="9" fill="#64748B">no data</text></svg>';
  }

  if (history.length === 1) {
    const y = 22 - Math.round(history[0] * 20);
    return `<svg width="60" height="24" viewBox="0 0 60 24"><circle cx="30" cy="${y}" r="3" fill="#16A34A"/></svg>`;
  }

  const w = 60;
  const h = 24;
  const pad = 3;
  const step = (w - pad * 2) / (history.length - 1);

  const points = history.map((v, i) => {
    const x = Math.round(pad + i * step);
    const y = Math.round(pad + (1 - Math.min(1, Math.max(0, v))) * (h - pad * 2));
    return `${x},${y}`;
  }).join(' ');

  const lastRate = history[history.length - 1];
  const lineColor = lastRate >= 0.88 ? '#16A34A' : lastRate >= 0.65 ? '#D97706' : '#DC2626';

  return `<svg width="60" height="24" viewBox="0 0 60 24" aria-hidden="true"><polyline points="${points}" fill="none" stroke="${lineColor}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

/**
 * Builds the agent card HTML for a single AgentStats object.
 *
 * @param {import('./dashboard-parser').AgentStats} agent - Agent stats object
 * @param {number} idx - Card index (used for stagger animation)
 * @param {boolean} isActive - Whether this card is the most recently evaluated
 * @returns {string} HTML string for the card
 */
function buildAgentCard(agent, idx, isActive) {
  const sparkline = buildSparkline(agent.passRateHistory);
  const gradeHex = gradeColor(agent.lastGrade);
  const tierHex = tierColor(agent.tier);
  const activeClass = isActive ? ' card-active' : '';
  const originLabel = agent.lastOrigin || 'unknown';
  const confidence = agent.lastConfidence != null ? agent.lastConfidence : '--';

  return `
  <div class="agent-card${activeClass}" data-tier="${agent.tier}" data-agent="${agent.name}" style="opacity:0;transform:translateY(16px)" onclick="toggleAgentChart('${agent.name}', this)">
    <div class="card-header">
      <span class="agent-name">${escapeHtml(agent.name)}</span>
      <span class="tier-badge" style="background:${tierHex}20;color:${tierHex};border:1px solid ${tierHex}40">${agent.tier}</span>
    </div>
    <div class="grade-badge" style="background:${gradeHex}18;color:${gradeHex};border:1px solid ${gradeHex}30">
      <span class="grade-letter">${agent.lastGrade}</span>
    </div>
    <div class="metrics-row">
      <div class="metric">
        <span class="metric-label">Evals</span>
        <span class="metric-value mono">${agent.evalCount}</span>
      </div>
      <div class="metric">
        <span class="metric-label">Pass Rate</span>
        <span class="metric-value mono">${formatRate(agent.lastPassRate)}</span>
      </div>
      <div class="metric">
        <span class="metric-label">Iterations</span>
        <span class="metric-value mono">${agent.iterationsEvaluated.length}</span>
      </div>
    </div>
    <div class="meta-row">
      <span class="meta-pill">${escapeHtml(originLabel)}</span>
      <span class="meta-pill">conf ${escapeHtml(String(confidence))}</span>
    </div>
    <div class="sparkline-wrap">${sparkline}</div>
  </div>`;
}

/**
 * Escapes HTML special characters to prevent XSS in generated markup.
 *
 * @param {string} str - Input string
 * @returns {string} HTML-escaped string
 */
function escapeHtml(str) {
  if (typeof str !== 'string') return String(str);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds the recent evaluations table HTML (last 10 with_skill runs across iterations).
 *
 * @param {import('./dashboard-parser').IterationData[]} iterations - All iteration data
 * @returns {string} HTML table markup
 */
function buildRecentEvalsTable(iterations) {
  const rows = [];

  for (let i = iterations.length - 1; i >= 0; i--) {
    const iter = iterations[i];
    const withSkillRuns = (iter.runs || []).filter(r =>
      r.configuration && r.configuration.startsWith('with_skill')
    );

    for (const run of withSkillRuns) {
      const pr = run.result ? run.result.pass_rate : 0;
      const grade = pr != null ? computeGradeLocal(pr) : '--';
      const tokens = run.result ? (run.result.tokens || 0).toLocaleString() : '--';
      const time = run.result ? (run.result.time_seconds || 0).toFixed(1) + 's' : '--';
      const gradeHex = gradeColor(grade);
      const confidence = iter.confidence && typeof iter.confidence.score === 'number' ? iter.confidence.score : '--';
      const origin = iter.origin || 'unknown';
      const manifest = iter.runManifests && iter.runManifests.get(String(run.eval_id));
      const agentLabel = run.agent_name || (manifest && manifest.agent_name) || iter.skillName || 'unknown';

      rows.push(`<tr>
        <td class="mono">${iter.iteration}</td>
        <td>${escapeHtml(agentLabel)}</td>
        <td>BENCHMARK</td>
        <td class="mono">${formatRate(pr)}</td>
        <td><span class="inline-grade" style="color:${gradeHex}">${grade}</span></td>
        <td class="mono">${tokens}</td>
        <td class="mono">${time}</td>
        <td>${escapeHtml(origin)}</td>
        <td class="mono">${confidence}</td>
      </tr>`);

      if (rows.length >= 10) break;
    }
    if (rows.length >= 10) break;
  }

  if (rows.length === 0) {
    return '<tr><td colspan="9" class="empty-row">No evaluation data available</td></tr>';
  }

  return rows.join('\n');
}

/**
 * Local pass rate -> grade computation (avoids require cycle with parser).
 *
 * @param {number} passRate - 0-1
 * @returns {string} Grade
 */
function computeGradeLocal(passRate) {
  if (passRate >= 0.95) return 'S+';
  if (passRate >= 0.88) return 'S';
  if (passRate >= 0.78) return 'A';
  if (passRate >= 0.65) return 'B';
  if (passRate >= 0.50) return 'C';
  return 'D';
}

/**
 * Generates the full self-contained HTML dashboard string from dashboard data.
 * All CSS inline in <style>. All JS inline in <script>.
 * External: Google Fonts (2 CDN) + Chart.js 4.4.0 (1 CDN).
 *
 * @param {import('./dashboard-parser').DashboardData} data - Full dashboard data object
 * @returns {string} Complete HTML document string
 */
function generateDashboardHTML(data) {
  const agents = data.agents || [];
  const iterations = data.iterations || [];
  const modeUsage = data.modeUsage || { benchmark: 0, create: 0, correct: 0, migrate: 0 };

  const maxIterNum = Math.max(...iterations.map(i => i.iteration), 0);
  const agentCardsHtml = agents.map((agent, idx) => {
    const isActive = agent.iterationsEvaluated.includes(maxIterNum);
    return buildAgentCard(agent, idx, isActive);
  }).join('\n');

  const agentNamesJson = JSON.stringify(agents.map(a => a.name));
  const agentHistoriesJson = JSON.stringify(agents.map(a => ({
    name: a.name,
    history: a.passRateHistory,
    iterations: a.iterationsEvaluated
  })));
  const iterationLabelsJson = JSON.stringify(
    iterations.map(i => 'Iter ' + i.iteration)
  );
  const modeUsageJson = JSON.stringify(modeUsage);
  const recentEvalsHtml = buildRecentEvalsTable(iterations);

  const heroPassRate = formatRate(data.globalPassRate || 0);
  const skillDisplay = escapeHtml(data.skillName || 'mais-agent-studiov2');
  const versionDisplay = escapeHtml(data.currentVersion || 'unknown');
  const generatedAt = escapeHtml(data.generatedAt || new Date().toISOString());
  const importedCount = data.originStats ? data.originStats.imported || 0 : 0;
  const nativeCount = data.originStats ? data.originStats.native || 0 : 0;
  const meanConfidence = data.meanConfidence != null ? data.meanConfidence : '--';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MAIS+ Agent Studio Dashboard</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
<style>
${buildCSS()}
</style>
</head>
<body>
<header class="site-header">
  <div class="header-inner">
    <div class="logo-block">
      <span class="logo-mark">MAIS+</span>
      <span class="logo-sub">Agent Studio</span>
      <span class="version-badge">${versionDisplay}</span>
    </div>
    <div class="hero-metrics">
      <div class="hero-metric card-inset">
        <span class="hero-value mono" data-target="${agents.length}">0</span>
        <span class="hero-label">Agents Tracked</span>
      </div>
      <div class="hero-metric card-inset">
        <span class="hero-value mono" data-target="${data.totalIterations || 0}">0</span>
        <span class="hero-label">Total Iterations</span>
      </div>
      <div class="hero-metric card-inset">
        <span class="hero-value mono" id="hero-pass-rate">${heroPassRate}</span>
        <span class="hero-label">Global Pass Rate</span>
      </div>
      <div class="hero-metric card-inset">
        <span class="hero-value mono">${importedCount}/${nativeCount}</span>
        <span class="hero-label">Imported/Native</span>
      </div>
      <div class="hero-metric card-inset">
        <span class="hero-value mono">${meanConfidence}</span>
        <span class="hero-label">Mean Confidence</span>
      </div>
    </div>
  </div>
</header>

<div class="tier-filter-tabs" role="tablist" aria-label="Filter by tier">
  <button class="tab-btn active" data-tier="all" onclick="filterByTier('all',this)">ALL</button>
  <button class="tab-btn" data-tier="emerald" onclick="filterByTier('emerald',this)">EMERALD</button>
  <button class="tab-btn" data-tier="diamond" onclick="filterByTier('diamond',this)">DIAMOND</button>
  <button class="tab-btn" data-tier="master" onclick="filterByTier('master',this)">MASTER</button>
  <button class="tab-btn" data-tier="challenger" onclick="filterByTier('challenger',this)">CHALLENGER</button>
</div>

<main class="main-content">
  <section class="section" id="section-agents">
    <h2 class="section-title">Agent Grid</h2>
    <div class="agent-grid" id="agent-grid">
      ${agentCardsHtml || '<p class="empty-state">No agent data found in workspace.</p>'}
    </div>
  </section>

  <section class="section" id="section-evolution">
    <h2 class="section-title">Evolution Chart</h2>
    <div class="chart-card card">
      <div class="chart-controls">
        <span class="chart-hint">Click agent cards to toggle lines (max 5)</span>
      </div>
      <div class="chart-wrap">
        <canvas id="evolutionChart" aria-label="Agent pass rate evolution over iterations"></canvas>
      </div>
    </div>
  </section>

  <section class="section" id="section-usage">
    <h2 class="section-title">Usage Breakdown</h2>
    <div class="usage-layout">
      <div class="donut-card card">
        <h3 class="chart-subtitle">Mode Distribution</h3>
        <div class="donut-wrap">
          <canvas id="usageDonut" aria-label="Mode usage distribution"></canvas>
        </div>
      </div>
      <div class="table-card card">
        <h3 class="chart-subtitle">Recent Evaluations</h3>
        <div class="table-scroll">
          <table class="evals-table">
            <thead>
              <tr>
                <th>Iter</th>
                <th>Agent/Skill</th>
                <th>Mode</th>
                <th>Pass Rate</th>
                <th>Grade</th>
                <th>Tokens</th>
                <th>Time</th>
                <th>Origin</th>
                <th>Confidence</th>
              </tr>
            </thead>
            <tbody>
              ${recentEvalsHtml}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</main>

<footer class="site-footer">
  Generated by mais-agent-studiov2 &nbsp;|&nbsp; ${generatedAt}
</footer>

<script>
${buildJS(agentNamesJson, agentHistoriesJson, iterationLabelsJson, modeUsageJson, data.globalPassRate || 0)}
</script>
</body>
</html>`;
}

/**
 * Returns the complete inline CSS string for the dashboard.
 *
 * @returns {string} CSS content
 */
function buildCSS() {
  return `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --green-600:#16A34A;--green-500:#22C55E;--green-50:#F0FDF4;--green-100:#DCFCE7;
  --blue-600:#2563EB;--blue-50:#EFF6FF;
  --slate-900:#0F172A;--slate-700:#334155;--slate-500:#64748B;--slate-300:#CBD5E1;--slate-100:#F1F5F9;
  --white:#FFFFFF;--page-bg:#EDF2F7;
  --grade-sp:#0EA5E9;--grade-s:#16A34A;--grade-a:#2563EB;--grade-b:#D97706;--grade-c:#EA580C;--grade-d:#DC2626;
  --font-ui:'Montserrat',sans-serif;--font-mono:'JetBrains Mono',monospace;
}
body{font-family:var(--font-ui);background:var(--page-bg);color:var(--slate-900);min-height:100vh}
.site-header{background:rgba(255,255,255,0.92);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);
  border-bottom:1px solid rgba(203,213,225,0.6);position:sticky;top:0;z-index:100;padding:12px 24px}
.header-inner{max-width:1400px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.logo-block{display:flex;align-items:center;gap:8px}
.logo-mark{font-size:20px;font-weight:700;color:var(--green-600);letter-spacing:-0.5px}
.logo-sub{font-size:16px;font-weight:500;color:var(--slate-700)}
.version-badge{background:var(--green-100);color:var(--green-600);border:1px solid var(--green-600);
  padding:2px 10px;border-radius:999px;font-size:11px;font-family:var(--font-mono);font-weight:500}
.hero-metrics{display:flex;gap:12px;flex-wrap:wrap}
.hero-metric{padding:8px 20px;text-align:center;min-width:120px;
  background:rgba(241,245,249,0.8);box-shadow:inset 4px 4px 8px rgba(163,177,198,0.4),inset -2px -2px 6px rgba(255,255,255,0.8);border-radius:12px}
.hero-value{display:block;font-size:22px;font-weight:700;color:var(--green-600);font-family:var(--font-mono)}
.hero-label{font-size:10px;color:var(--slate-500);text-transform:uppercase;letter-spacing:0.5px}
.tier-filter-tabs{position:fixed;top:80px;right:20px;z-index:200;display:flex;flex-direction:column;gap:4px}
.tab-btn{background:rgba(255,255,255,0.85);backdrop-filter:blur(12px);border:1px solid rgba(203,213,225,0.7);
  border-radius:999px;padding:5px 12px;font-size:10px;font-family:var(--font-ui);font-weight:600;
  color:var(--slate-700);cursor:pointer;transition:all 150ms ease;letter-spacing:0.3px}
.tab-btn:hover{background:var(--green-50);color:var(--green-600);border-color:var(--green-600)}
.tab-btn.active{background:var(--green-600);color:var(--white);border-color:var(--green-600)}
.main-content{max-width:1400px;margin:0 auto;padding:32px 24px;display:flex;flex-direction:column;gap:48px}
.section-title{font-size:18px;font-weight:700;color:var(--slate-900);margin-bottom:20px;
  padding-left:12px;border-left:3px solid var(--green-600)}
.agent-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px}
.agent-card{background:rgba(255,255,255,0.85);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);
  border:1px solid rgba(255,255,255,0.9);border-bottom-color:rgba(203,213,225,0.5);border-right-color:rgba(203,213,225,0.5);
  box-shadow:6px 6px 14px rgba(163,177,198,0.5),-4px -4px 10px rgba(255,255,255,0.9);
  border-radius:16px;padding:20px;cursor:pointer;transition:transform 150ms ease,box-shadow 150ms ease}
.agent-card:hover{transform:translateY(-2px);box-shadow:8px 8px 20px rgba(163,177,198,0.55),-5px -5px 14px rgba(255,255,255,0.95)}
.agent-card.card-active{animation:breathingBorder 3s ease-in-out infinite alternate}
.agent-card.chart-selected{border:2px solid var(--green-600);box-shadow:6px 6px 14px rgba(163,177,198,0.5),-4px -4px 10px rgba(255,255,255,0.9),0 0 0 2px rgba(22,163,74,0.2)}
@keyframes breathingBorder{from{box-shadow:6px 6px 14px rgba(163,177,198,0.5),-4px -4px 10px rgba(255,255,255,0.9),0 0 0 2px rgba(22,163,74,0.3)}
  to{box-shadow:6px 6px 14px rgba(163,177,198,0.5),-4px -4px 10px rgba(255,255,255,0.9),0 0 0 2px rgba(22,163,74,0.8)}}
.card-header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.agent-name{font-size:13px;font-weight:600;color:var(--slate-900);word-break:break-all}
.tier-badge{font-size:10px;font-weight:600;padding:2px 8px;border-radius:999px;text-transform:uppercase;white-space:nowrap}
.grade-badge{display:flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:12px;margin:8px 0;transition:box-shadow 400ms ease}
.grade-badge.pulse{animation:gradePulse 400ms ease forwards}
@keyframes gradePulse{0%{box-shadow:0 0 0 0 currentColor}50%{box-shadow:0 0 12px 4px currentColor}100%{box-shadow:0 0 0 0 currentColor}}
.grade-letter{font-size:24px;font-weight:700;font-family:var(--font-mono)}
.metrics-row{display:flex;gap:8px;margin-top:12px}
.metric{flex:1;text-align:center}
.metric-label{display:block;font-size:9px;color:var(--slate-500);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px}
.metric-value{font-size:13px;font-weight:600;color:var(--slate-700)}
.meta-row{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
.meta-pill{font-size:10px;padding:2px 8px;border-radius:999px;background:var(--slate-100);color:var(--slate-700);font-family:var(--font-mono)}
.sparkline-wrap{margin-top:12px;display:flex;justify-content:flex-end}
.chart-card{padding:24px}
.chart-controls{margin-bottom:12px;display:flex;align-items:center;gap:12px}
.chart-hint{font-size:11px;color:var(--slate-500);font-style:italic}
.chart-wrap{position:relative;height:280px}
.usage-layout{display:grid;grid-template-columns:1fr 2fr;gap:24px}
@media(max-width:768px){.usage-layout{grid-template-columns:1fr}}
.donut-card,.table-card{padding:24px}
.chart-subtitle{font-size:14px;font-weight:600;color:var(--slate-700);margin-bottom:16px}
.donut-wrap{position:relative;height:220px;display:flex;align-items:center;justify-content:center}
.table-scroll{overflow-x:auto}
.evals-table{width:100%;border-collapse:collapse;font-size:12px}
.evals-table th{text-align:left;padding:8px 12px;background:var(--slate-100);color:var(--slate-500);
  font-size:10px;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid var(--slate-300)}
.evals-table td{padding:8px 12px;border-bottom:1px solid rgba(203,213,225,0.4);color:var(--slate-700)}
.evals-table tr:last-child td{border-bottom:none}
.evals-table tr:hover td{background:rgba(240,253,244,0.5)}
.inline-grade{font-weight:700;font-family:var(--font-mono)}
.empty-row{text-align:center;color:var(--slate-500);font-style:italic;padding:24px!important}
.empty-state{color:var(--slate-500);text-align:center;padding:40px;font-size:14px}
.site-footer{text-align:center;padding:24px;color:var(--slate-500);font-size:11px;border-top:1px solid var(--slate-300);margin-top:48px}
.card{background:rgba(255,255,255,0.85);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);
  border:1px solid rgba(255,255,255,0.9);border-bottom-color:rgba(203,213,225,0.5);border-right-color:rgba(203,213,225,0.5);
  box-shadow:6px 6px 14px rgba(163,177,198,0.5),-4px -4px 10px rgba(255,255,255,0.9);border-radius:16px}
.card-inset{background:rgba(241,245,249,0.8);box-shadow:inset 4px 4px 8px rgba(163,177,198,0.4),inset -2px -2px 6px rgba(255,255,255,0.8);border-radius:12px}
.mono{font-family:var(--font-mono)}
`;
}

/**
 * Returns the complete inline JavaScript string for all interactive dashboard behavior.
 *
 * @param {string} agentNamesJson - JSON array of agent names
 * @param {string} agentHistoriesJson - JSON array of {name,history,iterations}
 * @param {string} iterationLabelsJson - JSON array of label strings
 * @param {string} modeUsageJson - JSON object with mode counts
 * @param {number} globalPassRate - 0-1 global pass rate
 * @returns {string} JavaScript source
 */
function buildJS(agentNamesJson, agentHistoriesJson, iterationLabelsJson, modeUsageJson, globalPassRate) {
  return `
'use strict';
const AGENT_NAMES = ${agentNamesJson};
const AGENT_HISTORIES = ${agentHistoriesJson};
const ITER_LABELS = ${iterationLabelsJson};
const MODE_USAGE = ${modeUsageJson};
const GLOBAL_PASS_RATE = ${globalPassRate};
const LINE_COLORS = ['#16A34A','#2563EB','#D97706','#0EA5E9','#9333EA'];
const MAX_SELECTED = 5;

let evolutionChart = null;
let usageChart = null;
let selectedAgents = [];

// --- Counter animation ---
function easeOutExpo(t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }

function animateCounter(el, target, duration) {
  const start = performance.now();
  function tick(now) {
    const t = Math.min((now - start) / duration, 1);
    const v = Math.round(easeOutExpo(t) * target);
    el.textContent = v;
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// --- Card entrance stagger ---
function animateCards() {
  const cards = document.querySelectorAll('.agent-card');
  cards.forEach(function(card, i) {
    setTimeout(function() {
      card.style.transition = 'opacity 500ms cubic-bezier(0.16,1,0.3,1), transform 500ms cubic-bezier(0.16,1,0.3,1)';
      card.style.opacity = '1';
      card.style.transform = 'translateY(0)';
    }, i * 60);

    // Grade badge pulse
    const badge = card.querySelector('.grade-badge');
    if (badge) {
      setTimeout(function() { badge.classList.add('pulse'); }, i * 60 + 300);
    }
  });
}

// --- Tier filter ---
function filterByTier(tier, btn) {
  document.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); });
  btn.classList.add('active');
  document.querySelectorAll('.agent-card').forEach(function(card) {
    const match = tier === 'all' || card.dataset.tier === tier;
    card.style.transition = 'opacity 200ms ease';
    card.style.opacity = match ? '1' : '0.15';
    card.style.pointerEvents = match ? 'auto' : 'none';
  });
}

// --- Evolution chart toggle ---
function toggleAgentChart(agentName, cardEl) {
  const idx = selectedAgents.indexOf(agentName);
  if (idx >= 0) {
    selectedAgents.splice(idx, 1);
    cardEl.classList.remove('chart-selected');
  } else {
    if (selectedAgents.length >= MAX_SELECTED) {
      const oldest = selectedAgents.shift();
      const oldCard = document.querySelector('[data-agent="' + oldest + '"]');
      if (oldCard) oldCard.classList.remove('chart-selected');
    }
    selectedAgents.push(agentName);
    cardEl.classList.add('chart-selected');
  }
  updateEvolutionChart();
}

function buildEvolutionDatasets() {
  return selectedAgents.map(function(name, i) {
    const info = AGENT_HISTORIES.find(function(a) { return a.name === name; });
    if (!info) return null;
    const data = info.iterations.map(function(iterNum, j) {
      return { x: 'Iter ' + iterNum, y: info.history[j] != null ? Math.round(info.history[j] * 10000) / 100 : null };
    });
    return {
      label: name,
      data: data,
      borderColor: LINE_COLORS[i % LINE_COLORS.length],
      backgroundColor: LINE_COLORS[i % LINE_COLORS.length] + '18',
      borderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
      tension: 0.4,
      fill: false
    };
  }).filter(Boolean);
}

function updateEvolutionChart() {
  if (!evolutionChart) return;
  evolutionChart.data.datasets = buildEvolutionDatasets();
  evolutionChart.update();
}

function initEvolutionChart() {
  const ctx = document.getElementById('evolutionChart');
  if (!ctx) return;
  evolutionChart = new Chart(ctx, {
    type: 'line',
    data: { labels: ITER_LABELS, datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1200, easing: 'easeInOutQuart' },
      scales: {
        x: {
          grid: { color: 'rgba(203,213,225,0.5)' },
          ticks: { font: { family: "'JetBrains Mono'", size: 11 }, color: '#64748B' }
        },
        y: {
          min: 0,
          max: 100,
          grid: { color: 'rgba(203,213,225,0.5)' },
          ticks: {
            font: { family: "'JetBrains Mono'", size: 11 },
            color: '#64748B',
            callback: function(v) { return v + '%'; }
          }
        }
      },
      plugins: {
        legend: { labels: { font: { family: "'Montserrat'" }, color: '#334155' } },
        tooltip: {
          backgroundColor: '#FFFFFF',
          titleColor: '#0F172A',
          bodyColor: '#334155',
          borderColor: 'rgba(203,213,225,0.6)',
          borderWidth: 1,
          cornerRadius: 8,
          titleFont: { family: "'Montserrat'", weight: '600' },
          bodyFont: { family: "'JetBrains Mono'" },
          callbacks: {
            label: function(ctx) { return ctx.dataset.label + ': ' + ctx.raw.y + '%'; }
          }
        }
      }
    }
  });

  // Auto-select first agent if available
  if (AGENT_NAMES.length > 0) {
    const firstCard = document.querySelector('[data-agent="' + AGENT_NAMES[0] + '"]');
    if (firstCard) toggleAgentChart(AGENT_NAMES[0], firstCard);
  }
}

function initUsageDonut() {
  const ctx = document.getElementById('usageDonut');
  if (!ctx) return;
  const labels = ['Benchmark', 'Create', 'Correct', 'Migrate'];
  const values = [MODE_USAGE.benchmark || 0, MODE_USAGE.create || 0, MODE_USAGE.correct || 0, MODE_USAGE.migrate || 0];
  usageChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: ['#2563EB', '#16A34A', '#D97706', '#9333EA'],
        borderWidth: 2,
        borderColor: '#FFFFFF'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: "'Montserrat'", size: 11 }, color: '#334155', padding: 12 }
        }
      }
    }
  });
}

// --- Scroll reveal ---
function initScrollReveal() {
  const section = document.getElementById('section-evolution');
  if (!section || !('IntersectionObserver' in window)) return;
  section.style.opacity = '0';
  section.style.transform = 'translateX(-20px)';
  const obs = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.style.transition = 'opacity 400ms ease, transform 400ms ease';
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateX(0)';
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  obs.observe(section);
}

// --- Init on DOM ready ---
document.addEventListener('DOMContentLoaded', function() {
  // Counter animations
  document.querySelectorAll('.hero-value[data-target]').forEach(function(el) {
    animateCounter(el, parseInt(el.dataset.target, 10) || 0, 800);
  });

  // Card entrance
  animateCards();

  // Charts
  initEvolutionChart();
  initUsageDonut();

  // Scroll reveal
  initScrollReveal();
});
`;
}

module.exports = { generateDashboardHTML };
