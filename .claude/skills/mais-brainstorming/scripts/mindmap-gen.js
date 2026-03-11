#!/usr/bin/env node

/**
 * Mind Map Generator for Brainstorming
 * Generates Mermaid mindmap from ranked ideas JSON
 * Supports both compact and visual output formats
 * 
 * Usage: node mindmap-gen.js <ideas-json> [--compact|--visual]
 */

const fs = require('fs');

function generateMermaid(ideas, options = {}) {
  const compact = options.compact || false;
  const topic = options.topic || 'Topic';
  
  if (compact) {
    // Compact format: JSON structure
    return {
      format: 'mermaid-compact',
      topic,
      nodes: ideas.map((idea, i) => ({
        id: `idea${i}`,
        label: idea.name || idea.concept,
        score: idea.totalScore || idea.score,
        children: []
      }))
    };
  }
  
  // Visual format: Mermaid diagram
  const lines = [
    'mindmap',
    `  root(($${topic}))`
  ];
  
  ideas.forEach((idea, i) => {
    const name = idea.name || idea.concept || `Idea ${i + 1}`;
    const score = idea.totalScore || idea.score || 'N/A';
    const rank = idea.rank || i + 1;
    
    // Main idea node
    lines.push(`    ${rank}.${name} [${score}/100]`);
    
    // Add advantages if available
    if (idea.advantages && Array.isArray(idea.advantages)) {
      idea.advantages.slice(0, 2).forEach(adv => {
        lines.push(`      ${typeof adv === 'string' ? adv : adv.benefit || adv}`);
      });
    }
    
    // Add risk if available
    if (idea.risks && Array.isArray(idea.risks) && idea.risks[0]) {
      const risk = typeof idea.risks[0] === 'string' 
        ? idea.risks[0] 
        : idea.risks[0].risk || idea.risks[0];
      lines.push(`      Risk: ${risk.substring(0, 50)}...`);
    }
  });
  
  return {
    format: 'mermaid-visual',
    diagram: lines.join('\n'),
    css: `
classDef idea fill:#1E90FF,stroke:#0B0B45,color:#fff
classDef cluster fill:#0B0B45,stroke:#fff,color:#1E90FF
`
  };
}

function generateAscii(ideas, topic = 'Topic') {
  const lines = [`# ${topic}`];
  
  ideas.forEach((idea, i) => {
    const name = idea.name || idea.concept || `Idea ${i + 1}`;
    const score = idea.totalScore || idea.score || 'N/A';
    
    lines.push(`├── ${name} (${score}/100)`);
    
    if (idea.advantages && idea.advantages[0]) {
      const adv = typeof idea.advantages[0] === 'string' 
        ? idea.advantages[0] 
        : idea.advantages[0].benefit || idea.advantages[0];
      lines.push(`│   └── ${adv.substring(0, 60)}...`);
    }
  });
  
  return lines.join('\n');
}

function main() {
  const inputFile = process.argv[2] || '/dev/stdin';
  const format = process.argv[3] || 'visual';
  const outputFile = process.argv[4] || '/dev/stdout';
  
  try {
    const input = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
    const ideas = Array.isArray(input) ? input : input.ranked || input.ideas || [];
    const options = {
      compact: format === 'compact',
      topic: input.topic || 'Brainstorming'
    };
    
    if (ideas.length === 0) {
      console.error('No ideas found in input');
      process.exit(1);
    }
    
    const output = format === 'ascii' 
      ? { format: 'ascii', diagram: generateAscii(ideas, options.topic) }
      : generateMermaid(ideas, options);
    
    fs.writeFileSync(outputFile, JSON.stringify(output, null, 2));
    console.error(`✓ Generated ${output.format} mindmap with ${ideas.length} ideas`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { generateMermaid, generateAscii };
