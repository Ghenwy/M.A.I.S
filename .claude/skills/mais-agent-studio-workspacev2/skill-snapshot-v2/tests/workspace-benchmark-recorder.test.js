'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { recordWorkspaceBenchmark } = require('../runtime/workspace-benchmark-recorder');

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

const workspaceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-workspace-recorder-'));

try {
  const result = recordWorkspaceBenchmark({
    workspaceDir,
    report: {
      agent_name: 'mais_back_one',
      generated_at: '2026-03-13T00:00:00Z',
      final_score: 86,
      token_estimate: 1200,
      confidence: { score: 88, band: 'high' },
      stability: { score: 90 },
      grader_divergence: { score: 84 },
      learning_events: [],
      tasks: [{ durationMs: 1600 }]
    }
  });

  const benchmark = JSON.parse(fs.readFileSync(result.benchmarkPath, 'utf8'));
  const runManifest = JSON.parse(fs.readFileSync(result.runManifestPath, 'utf8'));

  assert(benchmark.origin === 'v2-native', 'recorder marks benchmark origin as v2-native');
  assert(benchmark.metadata.skill_name === 'mais-agent-studiov2', 'recorder stores v2 skill name');
  assert(runManifest.agent_name === 'mais_back_one', 'recorder writes run manifest agent name');
  assert(benchmark.run_summary['with_skill_v2.0.0'].pass_rate.mean === 0.86, 'recorder normalizes final score into pass rate');
} finally {
  fs.rmSync(workspaceDir, { recursive: true, force: true });
}

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) process.exit(1);
