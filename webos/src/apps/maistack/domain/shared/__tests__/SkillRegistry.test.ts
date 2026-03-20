// @vitest-environment jsdom
// Unit tests for SkillRegistry pure module.
// BDD format: describe + it('should...'). AAA pattern.
import { describe, it, expect, beforeEach } from 'vitest';
import { initSkillRegistry, isSkill, getSkillNames } from '../SkillRegistry';

// Reset registry to empty state before each test to isolate test cases.
beforeEach(() => {
  initSkillRegistry([]);
});

// ─── isSkill ────────────────────────────────────────────────────────────────

describe('isSkill()', () => {
  it('should return false before initSkillRegistry is called', () => {
    // Arrange: registry is empty (reset by beforeEach)
    // Act + Assert
    expect(isSkill('mais-git-sync')).toBe(false);
  });

  it('should return true for a known skill after init', () => {
    // Arrange
    initSkillRegistry(['mais-git-sync', 'mais-context']);
    // Act + Assert
    expect(isSkill('mais-git-sync')).toBe(true);
    expect(isSkill('mais-context')).toBe(true);
  });

  it('should return false for an unknown name when registry is populated', () => {
    // Arrange
    initSkillRegistry(['mais-git-sync']);
    // Act + Assert
    expect(isSkill('Bash')).toBe(false);
    expect(isSkill('Agent')).toBe(false);
  });

  it('should return false for empty string', () => {
    // Arrange
    initSkillRegistry(['mais-git-sync']);
    // Act + Assert
    expect(isSkill('')).toBe(false);
  });
});

// ─── initSkillRegistry ──────────────────────────────────────────────────────

describe('initSkillRegistry()', () => {
  it('should be idempotent — second call replaces the set', () => {
    // Arrange
    initSkillRegistry(['skill-a', 'skill-b']);
    expect(isSkill('skill-a')).toBe(true);
    // Act: second call replaces
    initSkillRegistry(['skill-c']);
    // Assert
    expect(isSkill('skill-a')).toBe(false);
    expect(isSkill('skill-c')).toBe(true);
  });

  it('should accept an empty array gracefully', () => {
    // Arrange
    initSkillRegistry(['mais-learn']);
    // Act
    initSkillRegistry([]);
    // Assert
    expect(isSkill('mais-learn')).toBe(false);
  });

  it('should accept an iterable (Set)', () => {
    // Arrange
    const names = new Set(['mais-git-sync', 'mais-learn']);
    // Act
    initSkillRegistry(names);
    // Assert
    expect(isSkill('mais-learn')).toBe(true);
  });
});

// ─── getSkillNames ──────────────────────────────────────────────────────────

describe('getSkillNames()', () => {
  it('should return an empty set when registry has not been initialized', () => {
    // Arrange: registry is empty (reset by beforeEach)
    // Act + Assert
    expect(getSkillNames().size).toBe(0);
  });

  it('should return all registered skill names after init', () => {
    // Arrange
    initSkillRegistry(['skill-a', 'skill-b', 'skill-c']);
    // Act
    const names = getSkillNames();
    // Assert
    expect(names.size).toBe(3);
    expect(names.has('skill-a')).toBe(true);
    expect(names.has('skill-b')).toBe(true);
    expect(names.has('skill-c')).toBe(true);
  });

  it('should reflect the latest init after idempotent replacement', () => {
    // Arrange
    initSkillRegistry(['old-skill']);
    initSkillRegistry(['new-skill']);
    // Act
    const names = getSkillNames();
    // Assert
    expect(names.has('old-skill')).toBe(false);
    expect(names.has('new-skill')).toBe(true);
  });
});
