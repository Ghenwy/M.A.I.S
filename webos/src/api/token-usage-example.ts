/**
 * Token Audit API Usage Examples
 * v1.0.0
 *
 * This file demonstrates how to use the Token Audit API endpoints
 * from both server-side (Node.js) and client-side (browser) contexts.
 */

// ============================================
// CLIENT-SIDE USAGE (Browser/Svelte Component)
// ============================================

import {
  fetchUsageTrends,
  fetchAuditStatus,
  saveSnapshot,
  fetchFileAges,
  triggerAuditNow,
  formatTokenCount,
  getTrendIndicator,
  getRiskColorClass
} from './token-client';

/**
 * Example 1: Fetch and display token usage trends
 */
export async function displayUsageTrends() {
  try {
    // Fetch last 30 days of trends
    const trends = await fetchUsageTrends('30d');

    console.log(`Token Usage Trends (${trends.period}):`);
    console.log(`Total Tokens: ${formatTokenCount(trends.summary.total_tokens)}`);
    console.log(`Daily Average: ${formatTokenCount(trends.summary.avg_tokens)}`);
    console.log(`Trend: ${getTrendIndicator(trends.summary.trend)} ${trends.summary.trend}`);

    // Display last 7 days
    console.log('\nLast 7 days:');
    trends.data.slice(-7).forEach(day => {
      console.log(`  ${day.date}: ${formatTokenCount(day.tokens)} tokens, ${day.files} files`);
    });
  } catch (error) {
    console.error('Failed to fetch trends:', error);
  }
}

/**
 * Example 2: Check audit scheduler status
 */
export async function checkAuditStatus() {
  try {
    const status = await fetchAuditStatus();

    console.log('Audit Status:');
    console.log(`  Scheduler: ${status.scheduler_enabled ? 'Enabled' : 'Disabled'}`);
    console.log(`  Last Run: ${status.last_run || 'Never'}`);
    console.log(`  Next Run: ${status.next_run || 'Not scheduled'}`);
    console.log(`  Last Score: ${status.last_score ?? 'N/A'} (${status.last_grade ?? 'N/A'})`);
  } catch (error) {
    console.error('Failed to fetch status:', error);
  }
}

/**
 * Example 3: Save a snapshot from current session data
 */
export async function saveCurrentSnapshot(tokensByCategory: Record<string, number>) {
  try {
    const categories = Object.entries(tokensByCategory).map(([category, tokens]) => ({
      category,
      tokens,
      files_count: 0 // Would be populated from actual scan
    }));

    const result = await saveSnapshot(categories);

    if (result.success) {
      console.log(`Snapshot saved successfully! ID: ${result.id}`);
    }
  } catch (error) {
    console.error('Failed to save snapshot:', error);
  }
}

/**
 * Example 4: Analyze file ages by risk category
 */
export async function analyzeFileRisk(directory = '.claude/') {
  try {
    const ages = await fetchFileAges(directory);

    console.log(`File Age Analysis for ${directory}:`);
    console.log(`  Total Files: ${ages.total_files}`);
    console.log('\nRisk Distribution:');
    console.log(`  Low: ${ages.by_risk.low}`);
    console.log(`  Medium: ${ages.by_risk.medium}`);
    console.log(`  High: ${ages.by_risk.high}`);
    console.log(`  Critical: ${ages.by_risk.critical}`);

    if (ages.oldest_files.length > 0) {
      console.log('\nOldest Files (Top 10):');
      ages.oldest_files.slice(0, 10).forEach(file => {
        console.log(`  ${file.age_days}d - ${file.path} (${file.size})`);
      });
    }
  } catch (error) {
    console.error('Failed to analyze file ages:', error);
  }
}

/**
 * Example 5: Trigger an immediate audit run
 */
export async function runAuditNow() {
  try {
    const result = await triggerAuditNow();

    if (result.success) {
      console.log('Audit triggered successfully!');
      console.log('Results:', result.results);
    }
  } catch (error) {
    console.error('Failed to trigger audit:', error);
  }
}

// ============================================
// SVELTE COMPONENT EXAMPLE
// ============================================

/*
<script lang="ts">
  import { onMount } from 'svelte';
  import {
    fetchUsageTrends,
    fetchAuditStatus,
    formatTokenCount
  } from '@api/token-client';

  let trends = null;
  let status = null;
  let loading = true;
  let error = null;

  onMount(async () => {
    try {
      [trends, status] = await Promise.all([
        fetchUsageTrends('7d'),
        fetchAuditStatus()
      ]);
    } catch (e) {
      error = e.message;
    } finally {
      loading = false;
    }
  });
</script>

{#if loading}
  <p>Loading token audit data...</p>
{:else if error}
  <p class="error">Error: {error}</p>
{:else}
  <div class="token-dashboard">
    <h2>Token Usage (7 days)</h2>
    <p>Total: {formatTokenCount(trends.summary.total_tokens)}</p>
    <p>Trend: {trends.summary.trend}</p>

    <h2>Audit Status</h2>
    <p>Scheduler: {status.scheduler_enabled ? 'Enabled' : 'Disabled'}</p>
    <p>Last Run: {status.last_run || 'Never'}</p>
  </div>
{/if}
*/

// ============================================
// SERVER-SIDE USAGE (Node.js/Vite Plugin)
// ============================================

/**
 * Example 6: Direct server-side usage (in another Vite plugin)
 */
/*
import { viteTokenRoutesPlugin } from './src/api/token-routes';

// In vite.config.ts:
export default defineConfig({
  plugins: [
    // ... other plugins
    viteTokenRoutesPlugin()
  ]
});
*/

// ============================================
// TESTING EXAMPLES
// ============================================

/**
 * Example 7: Unit test for API client
 */
/*
import { describe, it, expect, beforeEach } from 'vitest';
import { fetchUsageTrends } from './token-client';

describe('Token Audit API', () => {
  it('should fetch usage trends', async () => {
    // Mock fetch in test environment
    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          ok: true,
          data: {
            period: '7d',
            data: [
              { date: '2026-03-01', tokens: 5000, files: 120 }
            ],
            summary: {
              total_tokens: 35000,
              avg_tokens: 5000,
              trend: 'increasing'
            }
          }
        })
      })
    );

    const trends = await fetchUsageTrends('7d');
    expect(trends.period).toBe('7d');
    expect(trends.data).toHaveLength(1);
    expect(trends.summary.total_tokens).toBe(35000);
  });
});
*/

export {
  displayUsageTrends,
  checkAuditStatus,
  saveCurrentSnapshot,
  analyzeFileRisk,
  runAuditNow
};
