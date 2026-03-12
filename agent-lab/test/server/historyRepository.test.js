import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

import { RUNTIME } from '../../server/runtime.js';
import {
  createVersionedDocument,
  writeVersionedJsonFile
} from '../../server/versioned-storage.js';
import {
  appendHistory,
  loadTrendSessions,
  loadRsiHistory,
  loadRsiDiagnosis,
  persistPipelineRun
} from '../../server/capabilities/history-repository/service.js';

let tempDir;
let originalReportsDir;

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), 'agent-lab-history-'));
  originalReportsDir = RUNTIME.reportsDir;
  RUNTIME.reportsDir = tempDir;
});

afterEach(() => {
  RUNTIME.reportsDir = originalReportsDir;
  rmSync(tempDir, { recursive: true, force: true });
});

describe('history repository persistence compatibility', () => {
  it('appends history.jsonl as versioned lines and reads them back', () => {
    appendHistory({
      agents: [
        { agent: 'mais_back_one', tier: 'diamond', sc: 90, cq: 88, td: 85, total: 88 }
      ]
    });

    const historyPath = join(tempDir, 'history.jsonl');
    const rawLine = JSON.parse(readFileSync(historyPath, 'utf8').trim());
    expect(rawLine.schema).toBe('history-line.v1');

    const sessions = loadTrendSessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0].agents[0]).toMatchObject({
      agent: 'mais_back_one',
      tier: 'diamond'
    });
  });

  it('reads mixed legacy and versioned history.jsonl without breaking trends', () => {
    const historyPath = join(tempDir, 'history.jsonl');
    const legacy = {
      timestamp: '2026-03-10T12:40:03.180Z',
      session_id: 'legacy-1',
      agents: [{ agent: 'mais_qa_one', scores: { sc: 100, cq: 100, td: 90, total: 96 } }]
    };
    const versioned = {
      schema: 'history-line.v1',
      version: 'v1',
      producer: 'test',
      generated_at: '2026-03-12T10:00:00.000Z',
      checksum: 'placeholder',
      data: {
        timestamp: '2026-03-10T12:41:03.180Z',
        session_id: 'versioned-1',
        agents: [{ agent: 'mais_back_two', scores: { sc: 100, cq: 100, td: 90, total: 96 } }]
      }
    };
    versioned.checksum = createVersionedDocument(versioned.data, {
      schema: 'history-line.v1',
      producer: 'test',
      generated_at: versioned.generated_at
    }).checksum;
    writeFileSync(historyPath, `${JSON.stringify(legacy)}\n${JSON.stringify(versioned)}\n`, 'utf8');

    const sessions = loadTrendSessions();
    expect(sessions).toHaveLength(2);
    expect(sessions[0].session_id).toBe('legacy-1');
    expect(sessions[1].session_id).toBe('versioned-1');
  });

  it('persists and loads rsi-history.json as versioned state', () => {
    persistPipelineRun({
      timestamp: '2026-03-12T10:00:00.000Z',
      agent: 'mais_back_one',
      delta: 5,
      status: 'IMPROVED'
    });

    const historyPath = join(tempDir, 'rsi-history.json');
    const raw = JSON.parse(readFileSync(historyPath, 'utf8'));
    expect(raw.schema).toBe('rsi-history.v1');

    const history = loadRsiHistory();
    expect(history.entries).toHaveLength(1);
    expect(history.entries[0]).toMatchObject({
      agent: 'mais_back_one',
      status: 'IMPROVED'
    });
  });

  it('loads diagnosis from AI or static versioned files without changing API shape', () => {
    writeVersionedJsonFile(join(tempDir, 'rsi-diagnosis-ai.json'), {
      meta: { generated: '2026-03-12T08:56:26.269Z' },
      diagnoses: [{ agent: 'mais_back_one', urgency: 'QUEUE' }]
    }, {
      schema: 'rsi-diagnosis-ai.v1',
      producer: 'test'
    });

    const diagnosis = loadRsiDiagnosis();
    expect(diagnosis).not.toBeNull();
    expect(diagnosis.agents).toHaveLength(1);
    expect(diagnosis.agents[0]).toMatchObject({
      agent: 'mais_back_one',
      urgency: 'QUEUE'
    });
  });
});
