// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import * as path from 'node:path';
import { execSync } from 'node:child_process';

// Import functions to test
import {
  readPlanJson,
  extractAgentsFromPlanJson,
  countSubphases,
  determinePlanStatusFromJson,
  computeConfidence,
  loadAllPlans,
  getPlanListPayload,
  getPlanAnalyticsPayload,
  getPlanWorkloadPayload,
  archiveStalePlans,
  getExecutorStatusPayload,
  deletePlan,
  writeStatusOverride,
  removeStatusOverride,
  findPlanFilePath,
  loadMarkdownPlans,
  loadPlanCreatorPlans,
} from '../service';

// Mock external dependencies - use vi.fn() directly
vi.mock('node:fs');
vi.mock('node:fs/promises');
vi.mock('node:path');
vi.mock('node:child_process');

describe('Plans Service - Core Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mock fs/promises methods
    vi.spyOn(fsp, 'readFile').mockImplementation();
    vi.spyOn(fsp, 'stat').mockImplementation();
    vi.spyOn(fsp, 'access').mockImplementation();
    vi.spyOn(fsp, 'readdir').mockImplementation();
    vi.spyOn(fsp, 'writeFile').mockImplementation();
    vi.spyOn(fsp, 'mkdir').mockImplementation();
    vi.spyOn(fsp, 'rm').mockImplementation();
    vi.spyOn(fsp, 'unlink').mockImplementation();

    // Mock fs methods
    vi.spyOn(fs, 'stat').mockImplementation();

    // Mock path methods
    vi.spyOn(path, 'join').mockImplementation((...args) => args.join('/'));

    // Mock execSync
    vi.spyOn({ execSync }, 'execSync').mockImplementation();
  });

  describe('readPlanJson', () => {
    it('should parse valid JSON file', async () => {
      const mockData = { plan_id: 'test-plan', status: 'completed' };
      vi.mocked(fsp.readFile).mockResolvedValue(JSON.stringify(mockData));

      const result = await readPlanJson('/test/path.json');

      expect(result).toEqual(mockData);
      expect(fsp.readFile).toHaveBeenCalledWith('/test/path.json', 'utf-8');
    });

    it('should return null on JSON parse error', async () => {
      vi.mocked(fsp.readFile).mockResolvedValue('invalid json {');

      const result = await readPlanJson('/test/path.json');

      expect(result).toBeNull();
    });

    it('should return null on file read error', async () => {
      fsp.readFile.mockRejectedValue(new Error('File not found'));

      const result = await readPlanJson('/test/path.json');

      expect(result).toBeNull();
    });
  });

  describe('extractAgentsFromPlanJson', () => {
    it('should extract agents from agent_assignment_summary', () => {
      const data = {
        agent_assignment_summary: {
          mais_front_one: true,
          mais_back_two: true,
          mais_qa_three: true
        }
      };

      const result = extractAgentsFromPlanJson(data);

      expect(result).toEqual(['mais_front_one', 'mais_back_two', 'mais_qa_three']);
    });

    it('should extract agents from phases as fallback', () => {
      const data = {
        phases: [
          {
            subphases: [
              { agent: 'mais_front_one', name: 'design' },
              { agent: 'mais_back_two', name: 'backend' }
            ]
          },
          {
            subphases: [
              { agent: 'mais_qa_three', name: 'testing' },
              { name: 'no-agent' }
            ]
          }
        ]
      };

      const result = extractAgentsFromPlanJson(data);

      expect(result).toEqual(['mais_front_one', 'mais_back_two', 'mais_qa_three']);
    });

    it('should handle missing agent_assignment_summary and phases', () => {
      const data = {};

      const result = extractAgentsFromPlanJson(data);

      expect(result).toEqual([]);
    });

    it('should handle phases without subphases', () => {
      const data = {
        phases: [
          { subphases: [] },
          { subphases: null }
        ]
      };

      const result = extractAgentsFromPlanJson(data);

      expect(result).toEqual([]);
    });
  });

  describe('countSubphases', () => {
    it('should count subphases correctly', () => {
      const data = {
        phases: [
          { subphases: [{}, {}] },
          { subphases: [{}, {}, {}] },
          { subphases: [] }
        ]
      };

      const result = countSubphases(data);

      expect(result).toBe(5);
    });

    it('should handle missing phases', () => {
      const data = {};

      const result = countSubphases(data);

      expect(result).toBe(0);
    });

    it('should handle phases with null subphases', () => {
      const data = {
        phases: [
          { subphases: null },
          { subphases: undefined }
        ]
      };

      const result = countSubphases(data);

      expect(result).toBe(0);
    });
  });

  describe('determinePlanStatusFromJson', () => {
    it('should map completed status', () => {
      const data = { status: 'completed' };
      expect(determinePlanStatusFromJson(data)).toBe('completed');

      data.status = 'done';
      expect(determinePlanStatusFromJson(data)).toBe('completed');
    });

    it('should map cancelled status', () => {
      const data = { status: 'cancelled' };
      expect(determinePlanStatusFromJson(data)).toBe('cancelled');
    });

    it('should map awaiting_approval status', () => {
      const data = { status: 'awaiting_approval' };
      expect(determinePlanStatusFromJson(data)).toBe('awaiting_approval');
    });

    it('should map in_progress status', () => {
      const data = { status: 'in_progress' };
      expect(determinePlanStatusFromJson(data)).toBe('in_progress');

      data.status = 'active';
      expect(determinePlanStatusFromJson(data)).toBe('in_progress');
    });

    it('should infer completed from subphases', () => {
      const data = {
        phases: [
          {
            subphases: [
              { status: 'completed' },
              { status: 'done' }
            ]
          }
        ]
      };

      expect(determinePlanStatusFromJson(data)).toBe('completed');
    });

    it('should default to in_progress for empty status', () => {
      const data = { status: '' };
      expect(determineStatusFromJson(data)).toBe('in_progress');
    });

    it('should default to in_progress for unknown status', () => {
      const data = { status: 'unknown' };
      expect(determinePlanStatusFromJson(data)).toBe('in_progress');
    });

    it('should handle mixed subphase statuses', () => {
      const data = {
        phases: [
          {
            subphases: [
              { status: 'completed' },
              { status: 'in_progress' }
            ]
          }
        ]
      };

      expect(determinePlanStatusFromJson(data)).toBe('in_progress');
    });
  });

  describe('computeConfidence', () => {
    it('should compute confidence with scope and status bonuses', () => {
      const plan = {
        scope: 'PoC',
        status: 'completed',
        issueRefs: ['#1', '#2'],
        branchRef: 'feature/test',
        agents: ['mais_front_one'],
        intentCount: 5
      };

      const result = computeConfidence(plan);

      // Base: 0.6
      // Scope PoC: +0.12
      // Status completed: +0.18
      // Issue refs >=2: +0.03 (0.07 + 0.03)
      // Branch ref: +0.04
      // Intent count 5-6: +0.05
      // Agent count 1: +0.03
      // Total: 0.6 + 0.12 + 0.18 + 0.07 + 0.03 + 0.04 + 0.05 + 0.03 = 1.12 -> capped at 0.97
      expect(result).toBe(0.97);
    });

    it('should apply scope penalties correctly', () => {
      const plan = {
        scope: 'Enterprise',
        status: 'in_progress',
        agents: [],
        intentCount: 1
      };

      const result = computeConfidence(plan);

      // Base: 0.6
      // Scope Enterprise: -0.05
      // Status in_progress: +0.04
      // Issue refs 0: 0
      // No branch ref: 0
      // Intent count <=2: -0.05
      // Agent count 0: -0.06
      // Total: 0.6 - 0.05 + 0.04 - 0.05 - 0.06 = 0.48
      expect(result).toBe(0.48);
    });

    it('should cap confidence between bounds', () => {
      // Test minimum bound
      const planMin = {
        scope: 'Enterprise',
        status: 'cancelled',
        agents: [],
        intentCount: 20
      };

      let result = computeConfidence(planMin);
      expect(result).toBeGreaterThanOrEqual(0.28);

      // Test maximum bound
      const planMax = {
        scope: 'PoC',
        status: 'completed',
        issueRefs: Array(100),
        branchRef: 'feature/test',
        agents: Array(10),
        intentCount: 8
      };

      result = computeConfidence(planMax);
      expect(result).toBeLessThanOrEqual(0.97);
    });

    it('should handle default scope and status', () => {
      const plan = {
        scope: 'unknown',
        status: 'unknown',
        agents: [],
        intentCount: 5
      };

      const result = computeConfidence(plan);

      // Base: 0.6
      // Scope unknown: +0.03
      // Status unknown: 0
      // Intent count 5: +0.05
      // Agent count 0: -0.06
      // Total: 0.6 + 0.03 + 0.05 - 0.06 = 0.62
      expect(result).toBe(0.62);
    });
  });
});

describe('Plans Service - Integration Functions', () => {
  const mockMaisRoot = '/test/mais/root';
  const mockHomeDir = '/home/user';

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.HOME = mockHomeDir;
  });

  describe('loadPlanCreatorPlans', () => {
    it('should load plans from mais_plan_creator directory', async () => {
      const mockData = {
        plan_id: 'test-plan',
        project_name: 'Test Project',
        status: 'completed'
      };

      vi.mocked(fsp.readdir).mockResolvedValue([
        { isDirectory: () => true, name: 'plan-1' } as fs.Dirent,
        { isDirectory: () => false, name: 'file.txt' } as fs.Dirent
      ]);

      vi.mocked(fsp.readFile).mockResolvedValue(JSON.stringify(mockData));

      const result = await loadPlanCreatorPlans(mockMaisRoot);

      expect(result).toHaveLength(1);
      expect(result[0].planId).toBe('plan-1');
      expect(fsp.readdir).toHaveBeenCalledWith(
        path.join(mockMaisRoot, '.claude', 'Framework', 'commands', 'mais_plan_creator'),
        { withFileTypes: true }
      );
    });

    it('should handle directory read error', async () => {
      fsp.readdir.mockRejectedValue(new Error('Directory not found'));

      const result = await loadPlanCreatorPlans(mockMaisRoot);

      expect(result).toEqual([]);
    });

    it('should skip invalid JSON files', async () => {
      vi.mocked(fsp.readdir).mockResolvedValue([
        { isDirectory: () => true, name: 'plan-1' }
      ]);

      fsp.readFile.mockRejectedValue(new Error('Invalid JSON'));

      const result = await loadPlanCreatorPlans(mockMaisRoot);

      expect(result).toEqual([]);
    });
  });

  describe('loadMarkdownPlans', () => {
    it('should load markdown plans from directory', async () => {
      const mockContent = '# Test Plan\nScope: MVP\n';
      const mockStat = { mtime: new Date() };

      vi.mocked(fsp.readdir).mockResolvedValue([
        { isFile: () => true, name: 'test.md' },
        { isFile: () => false, name: 'dir' }
      ]);

      vi.mocked(fsp.readFile).mockResolvedValue(mockContent);
      vi.mocked(fsp.stat).mockResolvedValue(mockStat);

      const result = await loadMarkdownPlans('/test/dir');

      expect(result).toHaveLength(1);
      expect(result[0].planId).toBe('test');
      expect(result[0].projectName).toBe('Test Plan');
    });

    it('should handle read errors gracefully', async () => {
      vi.mocked(fsp.readdir).mockResolvedValue([
        { isFile: () => true, name: 'test.md' }
      ]);

      fsp.readFile.mockRejectedValue(new Error('Read failed'));

      const result = await loadMarkdownPlans('/test/dir');

      expect(result).toEqual([]);
    });
  });

  describe('findPlanFilePath', () => {
    it('should find local markdown plan', async () => {
      fsp.access.mockImplementation((path) => {
        if (path.includes('local-test.md')) return Promise.resolve();
        return Promise.reject(new Error('Not found'));
      });

      const result = await findPlanFilePath(mockMaisRoot, 'local-test');

      expect(result).toBe(path.join(mockMaisRoot, '.claude', 'plans', 'test.md'));
    });

    it('should find global markdown plan', async () => {
      fsp.access.mockImplementation((path) => {
        if (path.includes('.claude/plans/global.md')) return Promise.resolve();
        return Promise.reject(new Error('Not found'));
      });

      const result = await findPlanFilePath(mockMaisRoot, 'global');

      expect(result).toBe(path.join(mockHomeDir, '.claude', 'plans', 'global.md'));
    });

    it('should find json plan directory', async () => {
      fsp.access.mockImplementation((path) => {
        if (path.includes('mais_plan_creator/json-plan')) return Promise.resolve();
        return Promise.reject(new Error('Not found'));
      });

      const result = await findPlanFilePath(mockMaisRoot, 'json-plan');

      expect(result).toBe(path.join(mockMaisRoot, '.claude', 'Framework', 'commands', 'mais_plan_creator', 'json-plan'));
    });

    it('should return null for non-existent plan', async () => {
      fsp.access.mockRejectedValue(new Error('Not found'));

      const result = await findPlanFilePath(mockMaisRoot, 'non-existent');

      expect(result).toBeNull();
    });
  });

  describe('deletePlan', () => {
    it('should delete file plan and remove override', async () => {
      const mockFilePath = '/test/path.md';
      const mockStat = { isDirectory: () => false };

      vi.mocked(fsp.access).mockResolvedValue();
      vi.mocked(fsp.stat).mockResolvedValue(mockStat);
      vi.mocked(fsp.unlink).mockResolvedValue();
      vi.mocked(removeStatusOverride).mockResolvedValue();

      await deletePlan(mockMaisRoot, 'test-plan');

      expect(fsp.unlink).toHaveBeenCalledWith(mockFilePath);
      expect(removeStatusOverride).toHaveBeenCalledWith(mockMaisRoot, 'test-plan');
    });

    it('should delete directory plan recursively', async () => {
      const mockDirPath = '/test/dir';
      const mockStat = { isDirectory: () => true };

      vi.mocked(fsp.access).mockResolvedValue();
      vi.mocked(fsp.stat).mockResolvedValue(mockStat);
      vi.mocked(fsp.rm).mockResolvedValue();
      vi.mocked(removeStatusOverride).mockResolvedValue();

      await deletePlan(mockMaisRoot, 'test-plan');

      expect(fsp.rm).toHaveBeenCalledWith(mockDirPath, { recursive: true, force: true });
      expect(removeStatusOverride).toHaveBeenCalledWith(mockMaisRoot, 'test-plan');
    });

    it('should throw error for non-existent plan', async () => {
      fsp.access.mockRejectedValue(new Error('Not found'));

      await expect(deletePlan(mockMaisRoot, 'non-existent')).rejects.toThrow('Plan file not found');
    });
  });

  describe('archiveStalePlans', () => {
    it('should archive stale plans', async () => {
      const mockPlans = [
        { planId: 'stale-1', status: 'in_progress', createdAt: '2020-01-01T00:00:00.000Z' },
        { planId: 'recent-1', status: 'in_progress', createdAt: new Date().toISOString() },
        { planId: 'completed-1', status: 'completed', createdAt: '2020-01-01T00:00:00.000Z' }
      ];

      vi.mocked(loadAllPlans).mockResolvedValue(mockPlans);
      writeStatusOverride.mockResolvedValue();

      const result = await archiveStalePlans(mockMaisRoot, 365);

      expect(result).toEqual({ archived: 1 });
      expect(writeStatusOverride).toHaveBeenCalledWith(mockMaisRoot, 'stale-1', 'archived');
    });
  });

  describe('getPlanListPayload', () => {
    it('should convert plans to list payload format', async () => {
      const mockPlans = [
        {
          planId: 'test-1',
          projectName: 'Test Plan 1',
          status: 'completed',
          scope: 'MVP',
          intentCount: 5,
          agents: ['mais_front_one'],
          createdAt: '2023-01-01T00:00:00.000Z',
          confidence: 0.85,
          estMinutes: 120
        }
      ];

      vi.mocked(loadAllPlans).mockResolvedValue(mockPlans);

      const result = await getPlanListPayload(mockMaisRoot);

      expect(result).toEqual([
        {
          plan_id: 'test-1',
          request: 'Test Plan 1',
          status: 'completed',
          phase: 'MVP',
          intent_count: 5,
          agents: ['mais_front_one'],
          created_at: '2023-01-01T00:00:00.000Z',
          confidence: 0.85,
          estimated_hours: 2
        }
      ]);
    });

    it('should calculate estimated hours correctly', async () => {
      const mockPlans = [
        {
          planId: 'test-1',
          projectName: 'Test Plan 1',
          status: 'in_progress',
          scope: 'PoC',
          intentCount: 3,
          agents: ['mais_back_one'],
          createdAt: new Date().toISOString(),
          confidence: 0.75,
          estMinutes: 90
        }
      ];

      vi.mocked(loadAllPlans).mockResolvedValue(mockPlans);

      const result = await getPlanListPayload(mockMaisRoot);

      expect(result[0].estimated_hours).toBe(1.5);
    });

    it('should omit estimated_hours when 0', async () => {
      const mockPlans = [
        {
          planId: 'test-1',
          projectName: 'Test Plan 1',
          status: 'in_progress',
          scope: 'PoC',
          intentCount: 2,
          agents: ['mais_qa_one'],
          createdAt: new Date().toISOString(),
          confidence: 0.7,
          estMinutes: 0
        }
      ];

      vi.mocked(loadAllPlans).mockResolvedValue(mockPlans);

      const result = await getPlanListPayload(mockMaisRoot);

      expect(result[0].estimated_hours).toBeUndefined();
    });
  });

  describe('getPlanAnalyticsPayload', () => {
    it('should calculate analytics correctly', async () => {
      const mockPlans = [
        { status: 'completed', scope: 'MVP', agents: ['mais_front_one'], confidence: 0.9 },
        { status: 'in_progress', scope: 'PoC', agents: ['mais_back_one', 'mais_qa_one'], confidence: 0.8 },
        { status: 'cancelled', scope: 'MVP', agents: ['mais_front_one'], confidence: 0.7 }
      ];

      vi.mocked(loadAllPlans).mockResolvedValue(mockPlans);

      const result = await getPlanAnalyticsPayload(mockMaisRoot);

      expect(result.total_plans).toBe(3);
      expect(result.by_status).toEqual({ completed: 1, in_progress: 1, cancelled: 1 });
      expect(result.by_scope).toEqual({ MVP: 2, PoC: 1 });
      expect(result.approval_rate).toBe(1/3);
      expect(result.avg_confidence).toBe(0.8);
      expect(result.top_agents).toEqual([
        { agent: 'mais_front_one', count: 2 },
        { agent: 'mais_back_one', count: 1 },
        { agent: 'mais_qa_one', count: 1 }
      ]);
    });

    it('should handle empty plans array', async () => {
      vi.mocked(loadAllPlans).mockResolvedValue([]);

      const result = await getPlanAnalyticsPayload(mockMaisRoot);

      expect(result.total_plans).toBe(0);
      expect(result.approval_rate).toBe(0);
      expect(result.avg_confidence).toBe(0);
      expect(result.top_agents).toEqual([]);
    });
  });

  describe('getPlanWorkloadPayload', () => {
    it('should calculate agent workload correctly', async () => {
      const mockPlans = [
        {
          status: 'completed',
          agents: ['mais_front_one', 'mais_back_one']
        },
        {
          status: 'in_progress',
          agents: ['mais_front_one', 'mais_qa_one']
        },
        {
          status: 'cancelled',
          agents: ['mais_back_one']
        }
      ];

      vi.mocked(loadAllPlans).mockResolvedValue(mockPlans);

      const result = await getPlanWorkloadPayload(mockMaisRoot);

      expect(result.value).toEqual([
        {
          agent_id: 'mais_front_one',
          active_plans: 1,
          completed_plans: 1,
          success_rate: 0.5,
          avg_duration: 0
        },
        {
          agent_id: 'mais_back_one',
          active_plans: 0,
          completed_plans: 1,
          success_rate: 0.5,
          avg_duration: 0
        },
        {
          agent_id: 'mais_qa_one',
          active_plans: 1,
          completed_plans: 0,
          success_rate: 0,
          avg_duration: 0
        }
      ]);

      expect(result.coverage).toEqual({ plansWithAgents: 3, totalPlans: 3 });
    });

    it('should handle plans without agents', async () => {
      const mockPlans = [
        { status: 'in_progress', agents: [] },
        { status: 'completed', agents: ['mais_front_one'] }
      ];

      vi.mocked(loadAllPlans).mockResolvedValue(mockPlans);

      const result = await getPlanWorkloadPayload(mockMaisRoot);

      expect(result.coverage).toEqual({ plansWithAgents: 1, totalPlans: 2 });
    });
  });

  describe('getExecutorStatusPayload', () => {
    it('should return inactive when no toon file exists', async () => {
      fsp.stat.mockRejectedValue(new Error('Not found'));
      vi.mocked(loadAllPlans).mockResolvedValue([]);

      const result = await getExecutorStatusPayload(mockMaisRoot);

      expect(result).toEqual({ active: false, lastCompleted: null });
    });

    it('should return stale when toon file is old', async () => {
      const oldStat = { mtimeMs: Date.now() - 11 * 60 * 1000 };
      vi.mocked(fsp.stat).mockResolvedValue(oldStat);
      vi.mocked(loadAllPlans).mockResolvedValue([]);

      const result = await getExecutorStatusPayload(mockMaisRoot);

      expect(result).toEqual({ active: false, stale: true, lastCompleted: null });
    });

    it('should return active when toon file is recent', async () => {
      const recentStat = { mtimeMs: Date.now() - 5 * 60 * 1000 };
      const mockContent = { plan_id: 'active-plan', status: 'in_progress' };

      vi.mocked(fsp.stat).mockResolvedValue(recentStat);
      vi.mocked(fsp.readFile).mockResolvedValue(JSON.stringify(mockContent));
      vi.mocked(loadAllPlans).mockResolvedValue([
        { planId: 'last-completed', projectName: 'Last Completed', status: 'completed', createdAt: '2023-01-01T00:00:00.000Z' }
      ]);

      const result = await getExecutorStatusPayload(mockMaisRoot);

      expect(result.active).toBe(true);
      expect(result.plan).toEqual(mockContent);
      expect(result.ageMs).toBeLessThan(6 * 60 * 1000);
      expect(result.lastCompleted).toEqual({
        plan_id: 'last-completed',
        request: 'Last Completed',
        status: 'completed',
        created_at: '2023-01-01T00:00:00.000Z'
      });
    });
  });

  describe('Status Override Functions', () => {
    it('should write status override', async () => {
      const mockOverrides = {};
      vi.mocked(fsp.readFile).mockResolvedValue('{}');

      await writeStatusOverride(mockMaisRoot, 'test-plan', 'completed');

      expect(fsp.readFile).toHaveBeenCalledWith(
        path.join(mockMaisRoot, '.claude', 'plans', 'status-overrides.json'),
        'utf-8'
      );
      expect(fsp.writeFile).toHaveBeenCalledWith(
        expect.any(String),
        JSON.stringify({ 'test-plan': { status: 'completed', updatedAt: expect.any(String) } }, null, 2),
        'utf-8'
      );
    });

    it('should remove status override', async () => {
      vi.mocked(fsp.readFile).mockResolvedValue(JSON.stringify({
        'test-plan': { status: 'completed', updatedAt: '2023-01-01T00:00:00.000Z' }
      }));

      await removeStatusOverride(mockMaisRoot, 'test-plan');

      expect(fsp.writeFile).toHaveBeenCalledWith(
        expect.any(String),
        JSON.stringify({}, null, 2),
        'utf-8'
      );
    });

    it('should not remove non-existent override', async () => {
      vi.mocked(fsp.readFile).mockResolvedValue('{}');

      await removeStatusOverride(mockMaisRoot, 'non-existent');

      expect(fsp.writeFile).not.toHaveBeenCalled();
    });
  });
});

// Test router integration functions (these depend on Express request/response)
describe('Plans Service - Router Integration', () => {
  const mockMaisRoot = '/test/mais/root';

  describe('getPlanValidators', () => {
    it('should return validation schemas', () => {
      const { getPlanValidators } = require('../service');
      const validators = getPlanValidators();

      expect(validators).toHaveProperty('planStatusPatchSchema');
      expect(validators).toHaveProperty('planArchiveStaleSchema');
      expect(validators).toHaveProperty('planDeleteSchema');
    });
  });
});