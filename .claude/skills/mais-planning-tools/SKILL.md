---
name: mais-planning-tools
description: "Planning tooling: plan-actual tracker, complexity trends, scope mapper, caching, schema validation. Use for planning automation."
---

# MAIS+ Planning Tools v1.0

> 5 planning tools in one skill. IA-first, compact, executable.

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | tool_name (trackPlanActual / analyzeComplexityTrends / mapComplexityToScope / cacheComplexityScore / validateSpecSchema), spec/plan files, options |
| **Outputs** | JSON report con comparison, metrics, calibration, scope mapping, validation results |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | PLAN-NO-SPEC: spec file not found / PLAN-NO-HISTORY: insufficient history data / PLAN-SCHEMA-FAIL: schema validation failed |

## Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | spec_file, plan_file, options |
| **Outputs** | JSON reports |
| **Errors** | `PLAN-NO-SPEC` | `PLAN-NO-HISTORY` | `PLAN-SCHEMA-FAIL` |

---

## TOOLS

### 1. Plan-Actual Tracker (GC1)
```javascript
function trackPlanActual(planData, actualData, opts = {}) {
  const results = { comparison: [], metrics: {}, calibration: {}, recommendations: [] };

  if (!planData || !actualData) {
    results.error = 'MISSING_DATA';
    return results;
  }

  const planPhases = planData.phases || [];
  const actualPhases = actualData.phases || [];
  const errors = [];
  let totalPlanned = 0, totalActual = 0;

  for (const planPhase of planPhases) {
    const actualPhase = actualPhases.find(p => p.id === planPhase.id || p.name === planPhase.name);
    const plannedTime = planPhase.estimated_minutes || planPhase.time || 0;
    const actualTime = actualPhase?.actual_minutes || actualPhase?.time || 0;
    const error = plannedTime > 0 ? ((actualTime - plannedTime) / plannedTime) * 100 : 0;

    results.comparison.push({
      phase: planPhase.name || planPhase.id,
      planned: plannedTime,
      actual: actualTime,
      error: Math.round(error * 10) / 10,
      status: Math.abs(error) <= 20 ? 'ACCURATE' : Math.abs(error) <= 50 ? 'DEVIATION' : 'OFF'
    });

    totalPlanned += plannedTime;
    totalActual += actualTime;
    if (plannedTime > 0) errors.push(error);
  }

  const meanError = errors.length > 0 ? errors.reduce((a, b) => a + b, 0) / errors.length : 0;
  const variance = errors.length > 1 ? errors.reduce((s, e) => s + Math.pow(e - meanError, 2), 0) / errors.length : 0;
  const stdDev = Math.sqrt(variance);

  results.metrics = {
    totalPlanned, totalActual,
    overallError: totalPlanned > 0 ? Math.round(((totalActual - totalPlanned) / totalPlanned) * 1000) / 10 : 0,
    meanError: Math.round(meanError * 10) / 10,
    stdDeviation: Math.round(stdDev * 10) / 10,
    accuracy: Math.round((100 - Math.abs(meanError)) * 10) / 10
  };

  // Calibration suggestions
  if (meanError > 20) {
    results.calibration.multiplier = 1 + (meanError / 100);
    results.recommendations.push({ type: 'CALIBRATE_UP', message: `Consider multiplying estimates by ${results.calibration.multiplier.toFixed(2)}` });
  } else if (meanError < -20) {
    results.calibration.multiplier = 1 + (meanError / 100);
    results.recommendations.push({ type: 'CALIBRATE_DOWN', message: `Estimates may be padded by ${Math.abs(meanError).toFixed(0)}%` });
  }

  // Identify problematic patterns
  const inaccuratePhases = results.comparison.filter(c => c.status === 'OFF');
  if (inaccuratePhases.length > 0) {
    results.recommendations.push({ type: 'REVIEW_PHASES', phases: inaccuratePhases.map(p => p.phase) });
  }

  return results;
}
```

### 2. Complexity Trend Analyzer (MR2)
```javascript
function analyzeComplexityTrends(historyData, opts = {}) {
  const results = { trends: [], alerts: [], summary: {} };

  if (!historyData || historyData.length < 2) {
    results.error = 'INSUFFICIENT_HISTORY';
    return results;
  }

  const sorted = [...historyData].sort((a, b) => new Date(a.date) - new Date(b.date));
  const window = opts.window || 7;
  const threshold = opts.creepThreshold || 15;

  // Calculate trends
  for (let i = window; i < sorted.length; i++) {
    const recent = sorted.slice(i - window, i);
    const current = sorted[i];
    const avgRecent = recent.reduce((s, h) => s + h.score, 0) / recent.length;
    const delta = current.score - avgRecent;
    const percentChange = avgRecent > 0 ? (delta / avgRecent) * 100 : 0;

    results.trends.push({
      date: current.date,
      project: current.project,
      score: current.score,
      avgRecent: Math.round(avgRecent * 10) / 10,
      delta: Math.round(delta * 10) / 10,
      percentChange: Math.round(percentChange * 10) / 10,
      trend: percentChange > threshold ? 'INCREASING' : percentChange < -threshold ? 'DECREASING' : 'STABLE'
    });

    if (percentChange > threshold) {
      results.alerts.push({
        type: 'SCOPE_CREEP',
        date: current.date,
        project: current.project,
        message: `Complexity increased ${percentChange.toFixed(0)}% vs ${window}-day average`,
        severity: percentChange > threshold * 2 ? 'HIGH' : 'MEDIUM'
      });
    }
  }

  // Summary statistics
  const scores = sorted.map(h => h.score);
  const firstScore = scores[0], lastScore = scores[scores.length - 1];
  const overallChange = firstScore > 0 ? ((lastScore - firstScore) / firstScore) * 100 : 0;

  results.summary = {
    dataPoints: sorted.length,
    firstScore, lastScore,
    overallChange: Math.round(overallChange * 10) / 10,
    avgScore: Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10,
    minScore: Math.min(...scores),
    maxScore: Math.max(...scores),
    scopeCreepAlerts: results.alerts.filter(a => a.type === 'SCOPE_CREEP').length
  };

  results.recommendation = results.summary.scopeCreepAlerts > results.trends.length * 0.3 ? 'REVIEW_SCOPE_MANAGEMENT' : 'MONITOR';

  return results;
}
```

### 3. Complexity-to-Scope Mapper (MR5)
```javascript
function mapComplexityToScope(complexityScore, opts = {}) {
  const results = { scope: null, rationale: [], timeEstimate: null, qaRequirements: [] };

  const scopeMatrix = opts.scopeMatrix || {
    PoC: { maxScore: 25, maxTime: 24, iaTime: 2.5, qa: ['LINT', 'BUILD', 'SMOKE'] },
    MVP: { maxScore: 50, maxTime: 80, iaTime: 5, qa: ['LINT', 'BUILD', 'SMOKE', 'UNIT_CRITICAL'] },
    MVPPlus: { maxScore: 70, maxTime: 168, iaTime: 8.3, qa: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'E2E'] },
    Production: { maxScore: 85, maxTime: 360, iaTime: 20, qa: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'E2E', 'MANUAL', 'LOG'] },
    Enterprise: { maxScore: 100, maxTime: 720, iaTime: 50, qa: ['LINT', 'BUILD', 'SMOKE', 'UNIT', 'E2E', 'MANUAL', 'LOG', 'A11Y'] }
  };

  // Find matching scope
  const entries = Object.entries(scopeMatrix);
  for (const [scope, config] of entries) {
    if (complexityScore <= config.maxScore) {
      results.scope = scope;
      results.timeEstimate = {
        human: `<${config.maxTime}h`,
        ia: `<${config.iaTime}h`
      };
      results.qaRequirements = config.qa;
      break;
    }
  }

  if (!results.scope) {
    results.scope = 'Enterprise';
    results.warning = 'COMPLEXITY_EXCEEDS_ENTERPRISE';
    const lastConfig = entries[entries.length - 1][1];
    results.timeEstimate = { human: `>${lastConfig.maxTime}h`, ia: `>${lastConfig.iaTime}h` };
  }

  // Generate rationale
  const thresholds = opts.thresholds || { low: 25, medium: 50, high: 70, critical: 85 };
  if (complexityScore <= thresholds.low) {
    results.rationale.push('Low complexity: Quick validation suitable');
  } else if (complexityScore <= thresholds.medium) {
    results.rationale.push('Medium complexity: MVP-level effort');
  } else if (complexityScore <= thresholds.high) {
    results.rationale.push('High complexity: Production-grade investment');
  } else {
    results.rationale.push('Critical complexity: Enterprise-scale planning');
  }

  // Edge case handling
  if (opts.hasExistingCode) {
    results.timeEstimate.human = `~${Math.round(parseFloat(results.timeEstimate.human.match(/\d+/)[0]) * 0.7)}h`;
    results.rationale.push('Reduced estimate due to existing codebase');
  }

  return results;
}
```

### 4. Complexity Score Caching (Gem 1)
```javascript
function cacheComplexityScore(specPath, score, cache, opts = {}) {
  const results = { cached: false, hash: null, previousScore: null };

  const crypto = require('crypto');
  const fs = require('fs');

  // Calculate spec hash
  let content;
  try {
    content = fs.readFileSync(specPath, 'utf8');
  } catch (e) {
    results.error = 'SPEC_NOT_FOUND';
    return results;
  }

  const hash = crypto.createHash('md5').update(content).digest('hex');
  results.hash = hash;

  // Check cache
  const cached = cache[specPath];
  if (cached && cached.hash === hash) {
    results.cached = true;
    results.previousScore = cached.score;
    results.message = 'Using cached score (spec unchanged)';
    return results;
  }

  // Update cache
  cache[specPath] = { hash, score, timestamp: new Date().toISOString() };
  results.cached = false;
  results.message = 'Score cached for future use';

  return results;
}
```

### 5. Spec Schema Validator (Gem 9)
```javascript
function validateSpecSchema(spec, opts = {}) {
  const results = { valid: true, errors: [], warnings: [], missing: [] };

  const schema = opts.schema || {
    required: ['name', 'description', 'features'],
    recommended: ['priority', 'stack', 'constraints'],
    features: { required: ['name', 'description'] }
  };

  // Check required fields
  for (const field of schema.required) {
    if (!spec[field]) {
      results.errors.push({ field, type: 'MISSING_REQUIRED', message: `Required field '${field}' is missing` });
      results.valid = false;
    }
  }

  // Check recommended fields
  for (const field of schema.recommended) {
    if (!spec[field]) {
      results.warnings.push({ field, type: 'MISSING_RECOMMENDED', message: `Recommended field '${field}' is missing` });
      results.missing.push(field);
    }
  }

  // Validate features array
  if (spec.features && Array.isArray(spec.features)) {
    for (let i = 0; i < spec.features.length; i++) {
      const feature = spec.features[i];
      for (const field of (schema.features?.required || [])) {
        if (!feature[field]) {
          results.errors.push({ field: `features[${i}].${field}`, type: 'MISSING_FEATURE_FIELD', message: `Feature ${i} missing '${field}'` });
          results.valid = false;
        }
      }
    }
  } else if (!spec.features) {
    // Already caught by required check
  } else {
    results.errors.push({ field: 'features', type: 'INVALID_TYPE', message: 'Features must be an array' });
    results.valid = false;
  }

  // Type validation
  if (spec.name && typeof spec.name !== 'string') {
    results.errors.push({ field: 'name', type: 'INVALID_TYPE', message: 'Name must be a string' });
    results.valid = false;
  }

  if (spec.priority && !['P0', 'P1', 'P2', 'P3'].includes(spec.priority)) {
    results.warnings.push({ field: 'priority', type: 'INVALID_VALUE', message: "Priority should be P0, P1, P2, or P3" });
  }

  results.summary = {
    errorCount: results.errors.length,
    warningCount: results.warnings.length,
    completeness: Math.round(((schema.required.length + schema.recommended.length - results.missing.length) / (schema.required.length + schema.recommended.length)) * 100)
  };

  return results;
}
```

---

## Usage
```bash
/skill:mais-planning-tools --tool=trackPlanActual --plan=plan.json --actual=actual.json
/skill:mais-planning-tools --tool=analyzeComplexityTrends --history=history.json
/skill:mais-planning-tools --tool=mapComplexityToScope --score=65
/skill:mais-planning-tools --tool=cacheComplexityScore --spec=spec.json --score=72
/skill:mais-planning-tools --tool=validateSpecSchema --spec=spec.json
```

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*mais-planning-tools v1.0 | MAIS+ Framework | 5 Planning Tools*
