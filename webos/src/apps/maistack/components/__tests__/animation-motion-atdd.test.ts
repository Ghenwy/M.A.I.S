/**
 * ATDD Test Suite: MaiStack 10x Animation/Motion Plan (web-maistack-10x-anim-0028)
 *
 * Static analysis + component verification tests for 10 animation features.
 * Tests read source files via fs and assert CSS/JS patterns.
 * BDD format: describe('Feature') + it('should behavior when condition').
 */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

// -- Helpers -----------------------------------------------------------------

const MAISTACK_ROOT = resolve(__dirname, '../..');
const COMPONENTS = resolve(MAISTACK_ROOT, 'components');

function readComponent(name: string): string {
  return readFileSync(resolve(COMPONENTS, name), 'utf8');
}

function readFile(relativePath: string): string {
  return readFileSync(resolve(MAISTACK_ROOT, relativePath), 'utf8');
}

/**
 * Extracts the <style> block from a Svelte file.
 * Returns empty string if no style block found.
 */
function extractStyleBlock(svelteSrc: string): string {
  const match = svelteSrc.match(/<style[^>]*>([\s\S]*?)<\/style>/);
  return match ? match[1] : '';
}

/**
 * Extracts the <script> block from a Svelte file.
 */
function extractScriptBlock(svelteSrc: string): string {
  const match = svelteSrc.match(/<script[^>]*>([\s\S]*?)<\/script>/);
  return match ? match[1] : '';
}

/**
 * Extracts the template (everything outside script and style) from a Svelte file.
 */
function extractTemplate(svelteSrc: string): string {
  return svelteSrc
    .replace(/<script[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, '');
}

// -- Gem-11: Token Consolidation ---------------------------------------------

describe('Gem-11: Token Consolidation', () => {
  it('AT-UNIT-001: should have zero standalone --os-* tokens in ToolTrace.svelte (all must be fallback patterns)', () => {
    const src = readComponent('ToolTrace.svelte');
    // Find all --os-* usages
    const osTokenMatches = src.match(/--os-[a-z][\w-]*/g) || [];
    // For each match, verify it appears inside a var(--ms-*, var(--os-*)) fallback pattern
    // or inside a var(--os-*, <literal>) fallback pattern
    for (const token of osTokenMatches) {
      // Build a regex that checks this token appears inside a var() as a fallback value
      // e.g. var(--ms-warning, var(--os-warning))
      // or var(--os-radius-lg, 10px)  -- os token IS the primary with its own fallback
      const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const isFallback = new RegExp(
        `var\\(--ms-[\\w-]+,\\s*var\\(${escapedToken}` +
        `|var\\(${escapedToken},\\s*[^)]+\\)`,
      ).test(src);
      expect(isFallback, `Standalone --os-* token found: ${token}`).toBe(true);
    }
  });

  it('AT-UNIT-002: should have zero standalone --os-* tokens in session-browser.css (all must be fallback patterns)', () => {
    const src = readComponent('session-browser.css');
    const osTokenMatches = src.match(/--os-[a-z][\w-]*/g) || [];
    for (const token of osTokenMatches) {
      const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const isFallback = new RegExp(
        `var\\(--ms-[\\w-]+,\\s*var\\(${escapedToken}` +
        `|var\\(${escapedToken},\\s*[^)]+\\)`,
      ).test(src);
      expect(isFallback, `Standalone --os-* token found: ${token}`).toBe(true);
    }
  });

  it('AT-UNIT-003: should have zero hardcoded timing values (0.1s, 0.15s, 0.24s standalone) in migrated component files', () => {
    const migrated = [
      'ToolTrace.svelte',
      'EditDiffGroup.svelte',
      'AgentDispatch.svelte',
      'ThinkingIndicator.svelte',
      'ChatPanel.svelte',
      'MessageBubble.svelte',
    ];
    // These hardcoded timing values should have been replaced with design tokens
    // We only flag them as standalone values (not inside var() or as keyframe internal values)
    const hardcodedTimings = /(?<![\w-])(?:0\.1s|0\.15s|0\.24s)(?![\w])/g;
    for (const file of migrated) {
      const src = readComponent(file);
      const styleBlock = extractStyleBlock(src);
      const matches = styleBlock.match(hardcodedTimings) || [];
      expect(
        matches.length,
        `Hardcoded timing values found in ${file} style block: ${matches.join(', ')}`,
      ).toBe(0);
    }
  });
});

// -- Gem-12: Keyframe Dedup --------------------------------------------------

describe('Gem-12: Keyframe Dedup', () => {
  it('AT-UNIT-004: should have zero @keyframes spin/smc-spin/pulse in component files (only in maistack.css)', () => {
    const componentFiles = [
      'ToolTrace.svelte',
      'EditDiffGroup.svelte',
      'AgentDispatch.svelte',
      'ThinkingIndicator.svelte',
      'ChatPanel.svelte',
      'MessageBubble.svelte',
      'message-bubble.css',
      'agent-dispatch.css',
      'sidebar.css',
    ];
    // These legacy keyframe names should NOT appear in component files
    const legacyKeyframes = /@keyframes\s+(spin|smc-spin|pulse)\b/g;
    for (const file of componentFiles) {
      const src = readComponent(file);
      const matches = src.match(legacyKeyframes) || [];
      expect(
        matches.length,
        `Legacy @keyframes found in ${file}: ${matches.join(', ')}`,
      ).toBe(0);
    }
  });

  it('AT-UNIT-005: should reference ms-rotate/ms-pulse (not spin/smc-spin/pulse) for animation properties', () => {
    const filesUsingAnimations = [
      'agent-dispatch.css',
      'message-bubble.css',
    ];
    for (const file of filesUsingAnimations) {
      const src = readComponent(file);
      // Check that animation references use ms-* names
      const animationLines = src.match(/animation:\s*[^;]+;/g) || [];
      for (const line of animationLines) {
        // Should not reference bare 'spin' or 'smc-spin' or bare 'pulse' (but ms-pulse is OK)
        expect(line, `Legacy animation name in ${file}`).not.toMatch(
          /\b(?:(?<!ms-)spin|smc-spin|(?<!ms-)pulse)\b/,
        );
      }
    }
  });

  it('AT-UNIT-006: should preserve unique keyframes ms-tick-pop in agent-dispatch.css', () => {
    const agentDispatchCss = readComponent('agent-dispatch.css');
    expect(agentDispatchCss).toContain('@keyframes ms-tick-pop');
  });
});

// -- Gem-13: Chevron Rotation ------------------------------------------------

describe('Gem-13: Chevron Rotation', () => {
  it('AT-UNIT-007: ToolTrace.svelte should have NO Unicode ternary for chevron, and SHOULD have transform.*rotate', () => {
    const src = readComponent('ToolTrace.svelte');
    // No Unicode triangles for chevron toggling
    expect(src).not.toContain('\u25B2'); // BLACK UP-POINTING TRIANGLE
    expect(src).not.toContain('\u25BC'); // BLACK DOWN-POINTING TRIANGLE
    // Should use CSS transform rotate for chevron
    const styleBlock = extractStyleBlock(src);
    expect(styleBlock).toMatch(/transform:\s*rotate\(/);
  });

  it('AT-UNIT-008: EditDiffGroup.svelte should have NO Unicode ternary for chevron, SHOULD have transform.*rotate, and NO rotate(0deg) dead CSS', () => {
    const src = readComponent('EditDiffGroup.svelte');
    // No Unicode triangles
    expect(src).not.toContain('\u25B4'); // SMALL UP-POINTING TRIANGLE
    expect(src).not.toContain('\u25BE'); // SMALL DOWN-POINTING TRIANGLE
    // Should use CSS transform rotate
    const styleBlock = extractStyleBlock(src);
    expect(styleBlock).toMatch(/transform:\s*rotate\(/);
    // No dead CSS rotate(0deg) rules (the default state needs no explicit rule)
    expect(styleBlock).not.toMatch(/rotate\(0deg\)/);
  });
});

// -- Gem-19: Scroll Button Fly -----------------------------------------------

describe('Gem-19: Scroll Button Fly', () => {
  it('AT-UNIT-009: ChatPanel.svelte scroll button should have transition:fly attribute', () => {
    const src = readComponent('ChatPanel.svelte');
    const template = extractTemplate(src);
    // The scroll-to-bottom button should use Svelte fly transition
    expect(template).toMatch(/transition:fly/);
    // Verify the fly transition is on or near the scroll button element
    expect(src).toMatch(/transition:fly.*chat-panel-scroll-btn|chat-panel-scroll-btn[\s\S]*?transition:fly/s);
  });
});

// -- Gem-20: Empty State Entrance --------------------------------------------

describe('Gem-20: Empty State Entrance', () => {
  it('AT-UNIT-010: ChatPanel.svelte empty state elements should have staggered animation-delay (0ms, 80ms, 160ms, 240ms)', () => {
    // CSS extracted to chat-panel.css (D-06 decomposition)
    const css = readFile('components/chat-panel.css');
    expect(css).toMatch(/80ms\s+both/);
    expect(css).toMatch(/160ms\s+both/);
    expect(css).toMatch(/240ms\s+both/);
  });

  it('AT-UNIT-011: ChatPanel.svelte empty state should use ms-enter-soft keyframe reference', () => {
    // CSS extracted to chat-panel.css (D-06 decomposition)
    const css = readFile('components/chat-panel.css');
    expect(css).toMatch(/ms-enter-soft/);
    const emptyLogoRule = css.match(/\.chat-panel-empty-logo\s*\{[^}]+\}/)?.[0] ?? '';
    expect(emptyLogoRule).toContain('ms-enter-soft');
  });
});

// -- Gem-15: Wire ToolTrace --------------------------------------------------

describe('Gem-15: Wire ToolTrace', () => {
  it('AT-UNIT-012: MessageBubble.svelte should delegate tool traces to BubbleToolTraces sub-component', () => {
    // ToolTrace rendering delegated to BubbleToolTraces (D-08 decomposition)
    const src = readComponent('MessageBubble.svelte');
    const scriptBlock = extractScriptBlock(src);
    expect(scriptBlock).toMatch(/import\s+BubbleToolTraces\s+from/);
    // BubbleToolTraces sub-component imports ToolTrace
    const tracesSrc = readComponent('BubbleToolTraces.svelte');
    expect(tracesSrc).toMatch(/import\s+ToolTrace\s+from/);
  });

  it('AT-UNIT-013: MessageBubble.svelte should render BubbleToolTraces for tool_use messages', () => {
    // ToolTrace rendering delegated to BubbleToolTraces (D-08 decomposition)
    const src = readComponent('MessageBubble.svelte');
    const template = extractTemplate(src);
    expect(template).toMatch(/<BubbleToolTraces\s/);
  });
});

// -- GC-3: Spring Collapsibles -----------------------------------------------

describe('GC-3: Spring Collapsibles', () => {
  it('AT-UNIT-014: AgentDispatch.svelte should import spring from svelte/motion and NOT use transition:slide', () => {
    const src = readComponent('AgentDispatch.svelte');
    const scriptBlock = extractScriptBlock(src);
    expect(scriptBlock).toMatch(/import\s*\{[^}]*spring[^}]*\}\s*from\s*['"]svelte\/motion['"]/);
    // No slide transition
    expect(src).not.toMatch(/transition:slide/);
  });

  it('AT-UNIT-015: EditDiffGroup.svelte should import spring from svelte/motion and NOT use transition:slide', () => {
    const src = readComponent('EditDiffGroup.svelte');
    const scriptBlock = extractScriptBlock(src);
    expect(scriptBlock).toMatch(/import\s*\{[^}]*spring[^}]*\}\s*from\s*['"]svelte\/motion['"]/);
    // No slide transition
    expect(src).not.toMatch(/transition:slide/);
  });

  it('AT-UNIT-016: Both files should have spring() calls with stiffness and damping parameters', () => {
    for (const file of ['AgentDispatch.svelte', 'EditDiffGroup.svelte']) {
      const src = readComponent(file);
      const scriptBlock = extractScriptBlock(src);
      // spring() should be called with stiffness and damping config
      expect(scriptBlock, `spring config missing in ${file}`).toMatch(
        /spring\s*\([^)]*stiffness/,
      );
      expect(scriptBlock, `damping config missing in ${file}`).toMatch(
        /spring\s*\([^)]*damping/,
      );
    }
  });
});

// -- Gem-18: Thinking Dots Spring --------------------------------------------

describe('Gem-18: Thinking Dots Spring', () => {
  it('AT-UNIT-017: ThinkingIndicator.svelte should import spring from svelte/motion', () => {
    const src = readComponent('ThinkingIndicator.svelte');
    const scriptBlock = extractScriptBlock(src);
    expect(scriptBlock).toMatch(/import\s*\{[^}]*spring[^}]*\}\s*from\s*['"]svelte\/motion['"]/);
  });

  it('AT-UNIT-018: ThinkingIndicator.svelte should have NO @keyframes ms-bounce in its style block', () => {
    const src = readComponent('ThinkingIndicator.svelte');
    const styleBlock = extractStyleBlock(src);
    // ms-bounce should NOT exist -- dots are spring-driven now
    expect(styleBlock).not.toMatch(/@keyframes\s+ms-bounce/);
  });
});

// -- MR-5: Stagger Entrance -------------------------------------------------

describe('MR-5: Stagger Entrance', () => {
  it('AT-UNIT-019: AgentDispatch.svelte {#each} should have index variable and transition:fly with delay', () => {
    const src = readComponent('AgentDispatch.svelte');
    const template = extractTemplate(src);
    // {#each ... as tool, idx ...} with transition:fly and delay
    expect(template).toMatch(/\{#each\s+[\w.]+\s+as\s+\w+,\s*\w+/);
    expect(template).toMatch(/transition:fly/);
    // delay should reference the index variable
    expect(template).toMatch(/delay:\s*(?:Math\.min\()?[\w]+\s*\*/);
  });

  it('AT-UNIT-020: EditDiffGroup.svelte {#each} should have index variable and transition:fly with delay', () => {
    const src = readComponent('EditDiffGroup.svelte');
    const template = extractTemplate(src);
    // {#each ... as diff, idx ...} with transition:fly and delay
    expect(template).toMatch(/\{#each\s+[\w.]+\s+as\s+\w+,\s*\w+/);
    expect(template).toMatch(/transition:fly/);
    expect(template).toMatch(/delay:\s*(?:Math\.min\()?[\w]+\s*\*/);
  });

  it('AT-UNIT-021: Both files should cap delay (Math.min or max 360)', () => {
    for (const file of ['AgentDispatch.svelte', 'EditDiffGroup.svelte']) {
      const src = readComponent(file);
      // Should have Math.min with 360 cap or equivalent
      expect(src, `Delay cap missing in ${file}`).toMatch(/Math\.min\([^)]*360/);
    }
  });
});

// -- MR-7: Scroll Reveal ----------------------------------------------------

describe('MR-7: Scroll Reveal', () => {
  it('AT-UNIT-022: MessageBubble.svelte should use IntersectionObserver or import reveal action', () => {
    const src = readComponent('MessageBubble.svelte');
    const scriptBlock = extractScriptBlock(src);
    // Should import the reveal action
    const hasRevealImport = scriptBlock.includes("from '../utils/reveal'")
      || scriptBlock.includes('from "../utils/reveal"');
    // Or uses IntersectionObserver directly
    const hasObserver = scriptBlock.includes('IntersectionObserver');
    expect(
      hasRevealImport || hasObserver,
      'MessageBubble should use reveal action or IntersectionObserver',
    ).toBe(true);
  });

  it('AT-UNIT-023: Reveal should use ms-enter-soft CSS class/animation', () => {
    // Check the message-bubble.css for the reveal animation
    const css = readComponent('message-bubble.css');
    expect(css).toContain('message-reveal--visible');
    expect(css).toMatch(/ms-enter-soft/);
  });

  it('AT-UNIT-024: Observer should have rootMargin with negative bottom value', () => {
    const revealSrc = readFile('utils/reveal.ts');
    // rootMargin should have a negative bottom value (e.g., '0px 0px -40px 0px')
    expect(revealSrc).toMatch(/rootMargin:\s*['"][^'"]*-\d+px[^'"]*['"]/);
  });
});

// -- Integration Tests -------------------------------------------------------

describe('Integration: Build & Type Safety', () => {
  it('AT-INTEGRATION-003: No unused slide/cubicOut imports in modified files that removed them', () => {
    // AgentDispatch still uses cubicOut (for fly easing), so only check for bare 'slide' imports
    const files = [
      'AgentDispatch.svelte',
      'EditDiffGroup.svelte',
    ];
    for (const file of files) {
      const src = readComponent(file);
      const scriptBlock = extractScriptBlock(src);
      // If slide is imported but never used in template
      if (scriptBlock.includes("import") && scriptBlock.match(/\bslide\b/)) {
        const template = extractTemplate(src);
        expect(template, `Unused 'slide' import in ${file}`).toMatch(/transition:slide/);
      }
    }
  });

  it('AT-INTEGRATION-004: All modified component files should be under 650 LOC gate', () => {
    const files = [
      'ToolTrace.svelte',
      'EditDiffGroup.svelte',
      'MessageBubble.svelte',
      'AgentDispatch.svelte',
      'ThinkingIndicator.svelte',
      'ChatPanel.svelte',
      'message-bubble.css',
      'agent-dispatch.css',
      'session-browser.css',
      'sidebar.css',
    ];
    for (const file of files) {
      const src = readComponent(file);
      const lineCount = src.split('\n').length;
      expect(
        lineCount,
        `${file} exceeds 650 LOC gate (has ${lineCount} lines)`,
      ).toBeLessThanOrEqual(650);
    }
  });
});
