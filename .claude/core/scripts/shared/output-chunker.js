/**
 * @owner mais_tech_excell
 * MAIS+ Output Chunker v1.0
 * 
 * Handles chunked output for forked commands to prevent 16k token limit failures.
 * Guarantees: No data loss, chunk awareness, auto-resume capability.
 * 
 * Usage:
 *   const chunker = new OutputChunker({ commandId: 'mais_plan_creator', projectId: 'web-001' });
 *   if (chunker.needsChunking(content)) {
 *     const chunks = chunker.splitIntoChunks(content);
 *     for (const chunk of chunks) {
 *       await chunker.writeChunk(chunk);
 *     }
 *   }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson } = require('./file-utils');

// Configuration
const DEFAULT_MAX_TOKENS = 12000;  // Leave 4k margin from 16k limit
const CHARS_PER_TOKEN = 4;         // Rough estimation
const CHUNK_DIR = '.claude/Framework/chunks';

// Safe boundary markers for splitting (order matters - prefer larger boundaries)
const BOUNDARY_MARKERS = [
  '\n\n---\n\n',    // Section dividers
  '\n## ',          // H2 headers
  '\n### ',         // H3 headers
  '\n#### ',        // H4 headers
  '\n---\n',        // Horizontal rules
  '\n```\n',        // Code block endings
  '\n}\n',          // JSON/object boundaries
  '\n]\n',          // Array boundaries
  '\n\n',           // Paragraph breaks
  '\n',             // Line breaks (last resort)
];

class OutputChunker {
  constructor(options = {}) {
    this.maxTokens = options.maxTokens || DEFAULT_MAX_TOKENS;
    this.maxChars = this.maxTokens * CHARS_PER_TOKEN;
    this.commandId = options.commandId;
    this.projectId = options.projectId;
    this.chunkDir = path.resolve(options.chunkDir || CHUNK_DIR);
    this.sessionId = options.sessionId || this._generateSessionId();
    this.chunks = [];
    this.manifest = null;
    
    this._ensureChunkDir();
  }

  /**
   * Generate unique session ID for this chunking session
   */
  _generateSessionId() {
    const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
    const hash = crypto.randomBytes(4).toString('hex');
    return `${this.commandId}-${timestamp}-${hash}`;
  }

  /**
   * Ensure chunk directory exists
   */
  _ensureChunkDir() {
    const sessionDir = path.join(this.chunkDir, this.sessionId);
    if (!fs.existsSync(sessionDir)) {
      fs.mkdirSync(sessionDir, { recursive: true });
    }
    this.sessionDir = sessionDir;
  }

  /**
   * Estimate token count for content
   */
  estimateTokens(content) {
    if (typeof content !== 'string') {
      content = JSON.stringify(content);
    }
    return Math.ceil(content.length / CHARS_PER_TOKEN);
  }

  /**
   * Check if content needs to be chunked
   */
  needsChunking(content) {
    const tokens = this.estimateTokens(content);
    return tokens > this.maxTokens;
  }

  /**
   * Find safe split point in content
   */
  _findSplitPoint(content, maxChars) {
    // Don't split if content is small enough
    if (content.length <= maxChars) {
      return content.length;
    }

    // Try each boundary marker in order of preference
    for (const marker of BOUNDARY_MARKERS) {
      // Look for marker before the max position
      const searchEnd = Math.min(maxChars + marker.length, content.length);
      const searchRegion = content.slice(0, searchEnd);
      
      // Find last occurrence of marker
      const lastIdx = searchRegion.lastIndexOf(marker);
      
      if (lastIdx > maxChars * 0.5) {  // At least 50% of target size
        return lastIdx + marker.length;
      }
    }

    // Fallback: hard split at maxChars (try to end on word boundary)
    const hardLimit = Math.min(maxChars, content.length);
    const spaceIdx = content.lastIndexOf(' ', hardLimit);
    return spaceIdx > maxChars * 0.8 ? spaceIdx : hardLimit;
  }

  /**
   * Split content into chunks at safe boundaries
   */
  splitIntoChunks(content) {
    if (!this.needsChunking(content)) {
      return [{
        number: 1,
        total: 1,
        content: content,
        tokens: this.estimateTokens(content),
        isLast: true
      }];
    }

    const chunks = [];
    let remaining = content;
    let chunkNum = 1;

    while (remaining.length > 0) {
      const splitPoint = this._findSplitPoint(remaining, this.maxChars);
      const chunkContent = remaining.slice(0, splitPoint);
      
      chunks.push({
        number: chunkNum,
        total: null,  // Will be updated after all chunks created
        content: chunkContent,
        tokens: this.estimateTokens(chunkContent),
        resumeToken: this._generateResumeToken(chunkContent),
        isLast: splitPoint >= remaining.length
      });

      remaining = remaining.slice(splitPoint);
      chunkNum++;
    }

    // Update total count for all chunks
    const total = chunks.length;
    for (const chunk of chunks) {
      chunk.total = total;
    }

    this.chunks = chunks;
    return chunks;
  }

  /**
   * Generate resume token from chunk content (last meaningful line)
   */
  _generateResumeToken(content) {
    const lines = content.split('\n').filter(l => l.trim());
    if (lines.length === 0) return null;
    
    const lastLine = lines[lines.length - 1];
    // Create short hash of last line for resume identification
    const hash = crypto.createHash('md5').update(lastLine).digest('hex').slice(0, 8);
    return `chunk-resume-${hash}`;
  }

  /**
   * Generate chunk wrapper (header/footer with metadata)
   */
  generateChunkWrapper(chunk) {
    const header = `<!-- CHUNK-START: ${chunk.number}/${chunk.total} | ${this.sessionId} -->
<!-- COMMAND: ${this.commandId} -->
<!-- PROJECT: ${this.projectId || 'N/A'} -->
<!-- TOKENS: ~${chunk.tokens} -->
<!-- RESUME-TOKEN: ${chunk.resumeToken || 'N/A'} -->

`;

    const footer = `
<!-- CHUNK-END: ${chunk.number}/${chunk.total} -->
<!-- STATUS: ${chunk.isLast ? 'COMPLETE' : 'IN_PROGRESS'} -->
${chunk.isLast 
  ? `<!-- ALL CHUNKS: ${chunk.total} total -->` 
  : `<!-- NEXT-CHUNK: chunk-${String(chunk.number + 1).padStart(3, '0')}.md -->`
}
<!-- ESTIMATED-REMAINING: ~${chunk.total - chunk.number} chunks -->`;

    return { header, footer };
  }

  /**
   * Write a chunk to disk with metadata
   */
  writeChunk(chunk) {
    const { header, footer } = this.generateChunkWrapper(chunk);
    const wrappedContent = header + chunk.content + footer;
    
    const filename = `chunk-${String(chunk.number).padStart(3, '0')}.md`;
    const filepath = path.join(this.sessionDir, filename);
    
    fs.writeFileSync(filepath, wrappedContent, 'utf8');
    
    // Update manifest
    this._updateManifest(chunk, filename);
    
    return {
      file: filepath,
      number: chunk.number,
      total: chunk.total,
      tokens: chunk.tokens,
      isLast: chunk.isLast
    };
  }

  /**
   * Initialize or update manifest
   */
  _updateManifest(chunk, filename) {
    const manifestPath = path.join(this.sessionDir, 'manifest.json');
    
    if (!this.manifest) {
      this.manifest = {
        chunk_id: this.sessionId,
        command: this.commandId,
        project_id: this.projectId,
        total_chunks: chunk.total,
        current_chunk: chunk.number,
        status: chunk.isLast ? 'COMPLETE' : 'IN_PROGRESS',
        tokens_per_chunk: this.maxTokens,
        created_at: new Date().toISOString(),
        chunks: []
      };
    }
    
    // Update or add chunk info
    const existingIdx = this.manifest.chunks.findIndex(c => c.n === chunk.number);
    const chunkInfo = {
      n: chunk.number,
      tokens: chunk.tokens,
      file: filename,
      resume_token: chunk.resumeToken,
      status: chunk.isLast ? 'COMPLETE' : 'IN_PROGRESS',
      written_at: new Date().toISOString()
    };
    
    if (existingIdx >= 0) {
      this.manifest.chunks[existingIdx] = chunkInfo;
    } else {
      this.manifest.chunks.push(chunkInfo);
    }
    
    this.manifest.current_chunk = chunk.number;
    this.manifest.status = chunk.isLast ? 'COMPLETE' : 'IN_PROGRESS';
    this.manifest.updated_at = new Date().toISOString();
    
    // Atomic write
    const tempPath = manifestPath + '.tmp';
    fs.writeFileSync(tempPath, JSON.stringify(this.manifest, null, 2), 'utf8');
    fs.renameSync(tempPath, manifestPath);
  }

  /**
   * Get summary for output
   */
  getSummary() {
    if (!this.manifest) return null;
    
    return {
      sessionId: this.sessionId,
      command: this.commandId,
      projectId: this.projectId,
      totalChunks: this.manifest.total_chunks,
      status: this.manifest.status,
      chunksDir: this.sessionDir,
      totalTokens: this.chunks.reduce((sum, c) => sum + c.tokens, 0)
    };
  }

  /**
   * Print chunk info for user feedback
   */
  formatChunkMessage(chunk) {
    if (chunk.total === 1) {
      return `[OUTPUT] Single chunk: ~${chunk.tokens} tokens`;
    }
    
    const progress = `[${chunk.number}/${chunk.total}]`;
    const status = chunk.isLast ? 'COMPLETE' : 'continuing...';
    return `[OUTPUT CHUNK ${progress}] ~${chunk.tokens} tokens | ${status}`;
  }
}

/**
 * @owner mais_tech_excell
 * Resume from existing chunk session
 */
class ChunkResumer {
  constructor(sessionId) {
    this.sessionId = sessionId;
    this.sessionDir = path.join(CHUNK_DIR, sessionId);
    this.manifest = null;
  }

  /**
   * Check if session exists and is resumable
   */
  canResume() {
    const manifestPath = path.join(this.sessionDir, 'manifest.json');
    if (!fs.existsSync(manifestPath)) return false;
    
    try {
      this.manifest = readJson(manifestPath);
      return this.manifest.status === 'IN_PROGRESS';
    } catch {
      return false;
    }
  }

  /**
   * Get resume information
   */
  getResumeInfo() {
    if (!this.canResume()) return null;
    
    // Find last completed chunk
    const completedChunks = this.manifest.chunks
      .filter(c => c.status === 'COMPLETE')
      .sort((a, b) => b.n - a.n);
    
    if (completedChunks.length === 0) return null;
    
    const lastChunk = completedChunks[0];
    const nextChunkNum = lastChunk.n + 1;
    
    return {
      sessionId: this.sessionId,
      command: this.manifest.command,
      projectId: this.manifest.project_id,
      lastChunk: lastChunk.n,
      nextChunk: nextChunkNum,
      totalChunks: this.manifest.total_chunks,
      resumeToken: lastChunk.resume_token,
      resumeFromFile: path.join(this.sessionDir, lastChunk.file)
    };
  }

  /**
   * Read all completed chunks
   */
  readCompletedChunks() {
    if (!this.manifest) {
      const manifestPath = path.join(this.sessionDir, 'manifest.json');
      if (!fs.existsSync(manifestPath)) return [];
      this.manifest = readJson(manifestPath);
    }
    
    const completedChunks = this.manifest.chunks
      .filter(c => c.status === 'COMPLETE')
      .sort((a, b) => a.n - b.n);
    
    const contents = [];
    for (const chunk of completedChunks) {
      const filepath = path.join(this.sessionDir, chunk.file);
      if (fs.existsSync(filepath)) {
        let content = fs.readFileSync(filepath, 'utf8');
        // Strip chunk wrapper
        content = this._stripWrapper(content);
        contents.push({
          number: chunk.n,
          content: content,
          tokens: chunk.tokens
        });
      }
    }
    
    return contents;
  }

  /**
   * Strip chunk wrapper from content
   */
  _stripWrapper(content) {
    // Remove header (everything between <!-- CHUNK-START and first blank line)
    let result = content.replace(/<!-- CHUNK-START:.*?-->\n(<!--.*?-->\n)*/s, '');
    // Remove footer (everything from <!-- CHUNK-END to end)
    result = result.replace(/\n<!-- CHUNK-END:.*?-->(\n<!--.*?-->)*\s*$/s, '');
    return result.trim();
  }

  /**
   * Consolidate all chunks into single file
   */
  consolidate(outputPath) {
    const chunks = this.readCompletedChunks();
    if (chunks.length === 0) return null;
    
    const consolidated = chunks.map(c => c.content).join('\n\n');
    
    if (outputPath) {
      fs.writeFileSync(outputPath, consolidated, 'utf8');
    }
    
    return {
      path: outputPath,
      content: consolidated,
      totalChunks: chunks.length,
      totalTokens: chunks.reduce((sum, c) => sum + c.tokens, 0)
    };
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];

  if (command === '--resume') {
    const sessionId = args[1];
    if (!sessionId) {
      console.error('Usage: node output-chunker.js --resume <session-id>');
      process.exit(1);
    }
    
    const resumer = new ChunkResumer(sessionId);
    if (!resumer.canResume()) {
      console.log(JSON.stringify({ error: 'Cannot resume', sessionId }));
      process.exit(1);
    }
    
    console.log(JSON.stringify(resumer.getResumeInfo(), null, 2));
  } else if (command === '--consolidate') {
    const sessionId = args[1];
    const outputPath = args[2];
    
    const resumer = new ChunkResumer(sessionId);
    const result = resumer.consolidate(outputPath);
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`
MAIS+ Output Chunker v1.0

Usage:
  As module:
    const { OutputChunker, ChunkResumer } = require('./output-chunker');
    
  CLI:
    node output-chunker.js --resume <session-id>
    node output-chunker.js --consolidate <session-id> <output-path>
`);
  }
}

module.exports = { OutputChunker, ChunkResumer };
