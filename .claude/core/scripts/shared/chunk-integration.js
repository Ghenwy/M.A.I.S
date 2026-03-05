/**
 * @owner mais_tech_excell
 * MAIS+ Chunk Integration Helper v1.0
 * 
 * Provides easy integration for forked commands to use chunked output.
 * This script is called by commands to handle chunking transparently.
 * 
 * Usage in commands:
 *   ```
 *   # After generating output, check if chunking needed
 *   EXECUTE: node .claude/core/scripts/shared/chunk-integration.js \
 *     --command mais_plan_creator \
 *     --project {project_id} \
 *     --input {output_file_path} \
 *     --output-dir {session_dir}
 *   ```
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('./file-utils');
const { OutputChunker, ChunkResumer } = require('./output-chunker');

const CHUNK_DIR = '.claude/Framework/chunks';

// Parse CLI args
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {};
  
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      const value = args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true;
      result[key] = value;
      if (value !== true) i++;
    }
  }
  
  return result;
}

// Main execution
async function main() {
  const args = parseArgs();
  
  // Validate required args
  if (!args.command) {
    console.error(JSON.stringify({ error: 'MISSING_COMMAND', message: '--command required' }));
    process.exit(1);
  }
  
  const command = args.command;
  const project = args.project || 'unknown';
  const maxTokens = parseInt(args['max-tokens']) || 12000;
  
  // Mode 1: Check if chunking needed
  if (args['check'] && args.input) {
    const content = fs.readFileSync(args.input, 'utf8');
    const chunker = new OutputChunker({ commandId: command, projectId: project, maxTokens });
    
    const needsChunking = chunker.needsChunking(content);
    const tokens = chunker.estimateTokens(content);
    
    console.log(JSON.stringify({
      needsChunking,
      estimatedTokens: tokens,
      maxTokens,
      recommendChunking: needsChunking
    }));
    return;
  }
  
  // Mode 2: Perform chunking
  if (args.input) {
    const content = fs.readFileSync(args.input, 'utf8');
    const chunker = new OutputChunker({ 
      commandId: command, 
      projectId: project, 
      maxTokens,
      chunkDir: args['output-dir']
    });
    
    if (!chunker.needsChunking(content)) {
      // No chunking needed, output info
      console.log(JSON.stringify({
        chunked: false,
        estimatedTokens: chunker.estimateTokens(content),
        message: 'Output within limits, no chunking required'
      }));
      return;
    }
    
    // Split and write chunks
    const chunks = chunker.splitIntoChunks(content);
    const results = [];
    
    for (const chunk of chunks) {
      const result = chunker.writeChunk(chunk);
      results.push(result);
      
      // Print progress
      console.error(`[CHUNK ${chunk.number}/${chunk.total}] Written: ${result.file}`);
    }
    
    // Output final summary
    const summary = chunker.getSummary();
    console.log(JSON.stringify({
      chunked: true,
      ...summary,
      message: `Output split into ${chunks.length} chunks`
    }));
    return;
  }
  
  // Mode 3: Resume check
  if (args['resume-check'] && args.session) {
    const resumer = new ChunkResumer(args.session);
    
    if (!resumer.canResume()) {
      console.log(JSON.stringify({
        canResume: false,
        message: 'Session not found or already complete'
      }));
      return;
    }
    
    const resumeInfo = resumer.getResumeInfo();
    console.log(JSON.stringify({
      canResume: true,
      ...resumeInfo
    }));
    return;
  }
  
  // Mode 4: Consolidate chunks
  if (args['consolidate'] && args.session) {
    const resumer = new ChunkResumer(args.session);
    const outputPath = args.output || path.join(CHUNK_DIR, args.session, 'consolidated.md');
    
    const result = resumer.consolidate(outputPath);
    
    if (!result) {
      console.error(JSON.stringify({ error: 'CONSOLIDATE_FAILED', message: 'No completed chunks found' }));
      process.exit(1);
    }
    
    console.log(JSON.stringify({
      success: true,
      ...result
    }));
    return;
  }
  
  // Mode 5: List sessions
  if (args['list-sessions']) {
    const chunkDir = path.resolve('.claude/Framework/chunks');
    if (!fs.existsSync(chunkDir)) {
      console.log(JSON.stringify({ sessions: [] }));
      return;
    }
    
    const sessions = fs.readdirSync(chunkDir)
      .filter(f => fs.statSync(path.join(chunkDir, f)).isDirectory())
      .map(sessionId => {
        const manifestPath = path.join(chunkDir, sessionId, 'manifest.json');
        if (!fs.existsSync(manifestPath)) return null;
        
        try {
          const manifest = readJson(manifestPath);
          return {
            sessionId,
            command: manifest.command,
            projectId: manifest.project_id,
            status: manifest.status,
            totalChunks: manifest.total_chunks,
            createdAt: manifest.created_at
          };
        } catch {
          return null;
        }
      })
      .filter(s => s !== null);
    
    console.log(JSON.stringify({ sessions }));
    return;
  }
  
  // No valid mode specified
  console.error(`
MAIS+ Chunk Integration Helper

Usage:
  # Check if chunking needed
  node chunk-integration.js --check --command <cmd> --input <file>
  
  # Perform chunking
  node chunk-integration.js --command <cmd> --project <id> --input <file>
  
  # Check resume status
  node chunk-integration.js --resume-check --session <session-id>
  
  # Consolidate chunks
  node chunk-integration.js --consolidate --session <session-id> --output <file>
  
  # List sessions
  node chunk-integration.js --list-sessions

Options:
  --command       Command name (e.g., mais_plan_creator)
  --project       Project ID
  --input         Input file to chunk
  --output-dir    Custom output directory
  --max-tokens    Max tokens per chunk (default: 12000)
  --session       Session ID for resume/consolidate
`);
}

main().catch(err => {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
});
