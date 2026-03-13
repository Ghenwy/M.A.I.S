import { existsSync } from 'fs';
import { resolve } from 'path';
import { ensureDir, appendTextLine, readJsonFile, readTextFile, writeJsonFile } from '../../runtime.js';
import { RUNTIME } from '../../runtime.js';
import {
  appendVersionedJsonl,
  readVersionedJsonl
} from '../../versioned-storage.js';

function getHistoryPath() {
  return resolve(RUNTIME.reportsDir, 'history.jsonl');
}

export function appendHistory(benchmarkData) {
  if (!benchmarkData || !Array.isArray(benchmarkData.agents)) return;
  const entry = {
    timestamp: new Date().toISOString(),
    session_id: Date.now().toString(36),
    agents: benchmarkData.agents.map((agent) => ({
      agent: agent.agent,
      tier: agent.tier,
      scores: {
        sc: agent.sc ?? 0,
        cq: agent.cq ?? 0,
        td: agent.td ?? 0,
        total: agent.total ?? (agent.sc ?? 0) + (agent.cq ?? 0) + (agent.td ?? 0),
      },
    })),
    };

  try {
    ensureDir(RUNTIME.reportsDir);
    appendVersionedJsonl(getHistoryPath(), entry, {
      schema: 'history-line.v1',
      producer: 'agent-lab-history-repository'
    });
  } catch {
    // non-fatal by contract
  }
}

export function loadEvalBenchmark() {
  return readJsonFile(resolve(RUNTIME.reportsDir, 'eval-benchmark.json'));
}

export function loadEvalBaseline() {
  return readJsonFile(resolve(RUNTIME.reportsDir, 'eval-baseline.json'));
}

export function loadEvalReport() {
  return readTextFile(resolve(RUNTIME.reportsDir, 'eval-report.md'));
}

export function loadRsiHistory() {
  return readJsonFile(resolve(RUNTIME.reportsDir, 'rsi-history.json')) || { entries: [] };
}

export function loadPipelineHistory() {
  return loadRsiHistory();
}

export function loadRsiDiagnosis() {
  const dataAi = readJsonFile(resolve(RUNTIME.reportsDir, 'rsi-diagnosis-ai.json'));
  const dataStatic = readJsonFile(resolve(RUNTIME.reportsDir, 'rsi-diagnosis.json'));
  const data = dataAi ?? dataStatic;
  if (!data) return null;
  return { ...data, agents: data.agents ?? data.diagnoses ?? [] };
}

export function loadBenchmarkReal() {
  return readJsonFile(resolve(RUNTIME.reportsDir, 'eval-real-benchmark.json'));
}

export function loadTrendSessions() {
  const historyPath = getHistoryPath();
  if (!existsSync(historyPath)) {
    return [];
  }
  return readVersionedJsonl(historyPath);
}

export function persistPipelineRun(entry) {
  const historyPath = resolve(RUNTIME.reportsDir, 'rsi-history.json');
  const history = loadRsiHistory();
  history.entries = history.entries || [];
  history.entries.push(entry);
  writeJsonFile(historyPath, history);
}
