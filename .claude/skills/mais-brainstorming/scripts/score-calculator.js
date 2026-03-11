#!/usr/bin/env node

/**
 * Brainstorming Scoring Calculator
 * Calculates weighted scores for ideas based on MAIS+ formula
 * 
 * Usage: node score-calculator.js <ideas-json>
 * Input: JSON array of ideas with feasibility, impact, unique, maisFit scores
 * Output: Ranked ideas with total scores
 */

const fs = require('fs');

// MAIS+ Scoring Formula
const WEIGHTS = {
  feasibility: 0.30,  // Technical + time + complexity
  impact: 0.40,       // How much it improves the problem
  unique: 0.15,       // Differentiation / copiability
  maisFit: 0.15       // Alignment with MAIS+ quality standards
};

function calculateScore(idea) {
  const feasibility = normalize(idea.feasibility || 5, 1, 10);
  const impact = normalize(idea.impact || 5, 1, 10);
  const unique = normalize(idea.unique || 5, 1, 10);
  const maisFit = normalize(idea.maisFit || 5, 1, 10);
  
  const total = (
    (feasibility * WEIGHTS.feasibility) +
    (impact * WEIGHTS.impact) +
    (unique * WEIGHTS.unique) +
    (maisFit * WEIGHTS.maisFit)
  ) * 100;
  
  return {
    ...idea,
    scores: { feasibility, impact, unique, maisFit },
    totalScore: Math.round(total * 10) / 10
  };
}

function normalize(value, min, max) {
  return (value - min) / (max - min);
}

function rankIdeas(ideas) {
  return ideas
    .map(calculateScore)
    .sort((a, b) => b.totalScore - a.totalScore)
    .map((idea, index) => ({
      ...idea,
      rank: index + 1
    }));
}

function main() {
  const inputFile = process.argv[2] || '/dev/stdin';
  const outputFile = process.argv[3] || '/dev/stdout';
  
  try {
    const input = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
    const ideas = Array.isArray(input) ? input : input.ideas || [];
    
    if (ideas.length === 0) {
      console.error('No ideas found in input');
      process.exit(1);
    }
    
    const ranked = rankIdeas(ideas);
    
    // Output format compatible with skill expectations
    const output = {
      ranked: ranked,
      summary: {
        total: ranked.length,
        winner: ranked[0],
        avgScore: ranked.reduce((sum, i) => sum + i.totalScore, 0) / ranked.length
      }
    };
    
    fs.writeFileSync(outputFile, JSON.stringify(output, null, 2));
    console.error(`✓ Ranked ${ranked.length} ideas`);
    console.error(`  Winner: ${ranked[0].name} (${ranked[0].totalScore}/100)`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { calculateScore, rankIdeas };
