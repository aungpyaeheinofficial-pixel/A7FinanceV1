// ===================================================================
// CORE LOGIC 5: TEXT CHUNKING
// ===================================================================

export interface Chunk {
  text: string;
  index: number;
  start: number;
  end: number;
}

export class TextChunker {
  // Chunk text into smaller pieces for embedding
  chunk(text: string, maxLength: number = 500): Chunk[] {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const chunks: Chunk[] = [];
    let currentChunk = '';
    let start = 0;
    let index = 0;

    for (const sentence of sentences) {
      if (currentChunk.length + sentence.length <= maxLength) {
        if (!currentChunk) {
          start = text.indexOf(sentence);
        }
        currentChunk += sentence;
      } else {
        if (currentChunk) {
          chunks.push({
            text: currentChunk.trim(),
            index: index++,
            start,
            end: start + currentChunk.length
          });
        }
        start = text.indexOf(sentence);
        currentChunk = sentence;
      }
    }

    if (currentChunk.trim()) {
      chunks.push({
        text: currentChunk.trim(),
        index: index,
        start,
        end: text.length
      });
    }

    // If no chunks created (text too short), return the whole text
    if (chunks.length === 0 && text.trim()) {
      return [{
        text: text.trim(),
        index: 0,
        start: 0,
        end: text.length
      }];
    }

    return chunks;
  }

  // Chunk with overlap for better context
  chunkWithOverlap(
    text: string,
    chunkSize: number = 500,
    overlap: number = 50
  ): Chunk[] {
    const words = text.split(/\s+/);
    const chunks: Chunk[] = [];
    let i = 0;
    let index = 0;

    while (i < words.length) {
      const chunkWords = words.slice(i, i + chunkSize);
      const chunkText = chunkWords.join(' ');
      
      // Find position in original text
      const start = text.indexOf(chunkWords[0]);
      const end = start + chunkText.length;

      chunks.push({
        text: chunkText,
        index: index++,
        start,
        end
      });

      i += chunkSize - overlap;
    }

    return chunks;
  }

  // Chunk by paragraphs (preserves structure)
  chunkByParagraphs(text: string, maxParagraphs: number = 3): Chunk[] {
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim());
    const chunks: Chunk[] = [];
    let currentChunk = '';
    let start = 0;
    let index = 0;

    for (let i = 0; i < paragraphs.length; i++) {
      const para = paragraphs[i].trim();
      
      if ((currentChunk.split(/\n\s*\n/).length >= maxParagraphs) || 
          (currentChunk.length + para.length > 2000)) {
        if (currentChunk) {
          chunks.push({
            text: currentChunk.trim(),
            index: index++,
            start,
            end: start + currentChunk.length
          });
        }
        start = text.indexOf(para);
        currentChunk = para;
      } else {
        if (!currentChunk) {
          start = text.indexOf(para);
        }
        currentChunk += (currentChunk ? '\n\n' : '') + para;
      }
    }

    if (currentChunk.trim()) {
      chunks.push({
        text: currentChunk.trim(),
        index: index,
        start,
        end: text.length
      });
    }

    return chunks;
  }

  // Smart chunking: tries to preserve sentence boundaries and paragraphs
  smartChunk(
    text: string,
    targetLength: number = 500,
    maxLength: number = 700
  ): Chunk[] {
    // First try paragraph-based
    const paraChunks = this.chunkByParagraphs(text, 2);
    
    // If paragraphs are too large, use sentence-based
    if (paraChunks.some(c => c.text.length > maxLength)) {
      return this.chunk(text, targetLength);
    }
    
    // If paragraphs are too small, merge them
    const merged: Chunk[] = [];
    let current: Chunk | null = null;

    for (const chunk of paraChunks) {
      if (!current) {
        current = { ...chunk };
      } else if (current.text.length + chunk.text.length <= maxLength) {
        current.text += '\n\n' + chunk.text;
        current.end = chunk.end;
      } else {
        merged.push(current);
        current = { ...chunk };
      }
    }

    if (current) {
      merged.push(current);
    }

    return merged;
  }

  // Get chunk statistics
  getChunkStats(chunks: Chunk[]): {
    count: number;
    avgLength: number;
    minLength: number;
    maxLength: number;
    totalLength: number;
  } {
    if (chunks.length === 0) {
      return {
        count: 0,
        avgLength: 0,
        minLength: 0,
        maxLength: 0,
        totalLength: 0,
      };
    }

    const lengths = chunks.map(c => c.text.length);
    const totalLength = lengths.reduce((a, b) => a + b, 0);

    return {
      count: chunks.length,
      avgLength: Math.round(totalLength / chunks.length),
      minLength: Math.min(...lengths),
      maxLength: Math.max(...lengths),
      totalLength,
    };
  }
}


