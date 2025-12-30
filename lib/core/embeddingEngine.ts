// ===================================================================
// CORE LOGIC 2: EMBEDDING & VECTOR SEARCH
// ===================================================================

export interface EmbeddingChunk {
  text: string;
  embedding: number[];
  metadata?: Record<string, any>;
}

export interface SimilarityResult {
  text: string;
  score: number;
  metadata?: Record<string, any>;
}

export class EmbeddingEngine {
  private dimensions: number;

  constructor(dimensions: number = 300) {
    this.dimensions = dimensions;
  }

  // Generate simple hash-based embedding (300 dimensions)
  // Note: For production, use sentence-transformers, OpenAI, or Gemini embeddings
  generateEmbedding(text: string): number[] {
    const embedding = new Array(this.dimensions).fill(0);
    const normalized = text.toLowerCase().trim();

    // Simple frequency-based embedding
    for (let i = 0; i < normalized.length; i++) {
      const charCode = normalized.charCodeAt(i);
      embedding[charCode % this.dimensions] += 1;
      
      // Also consider word boundaries
      if (normalized[i] === ' ') {
        embedding[(i * 7) % this.dimensions] += 0.5;
      }
    }

    // Add word frequency contribution
    const words = normalized.split(/\s+/);
    words.forEach((word, idx) => {
      const wordHash = this.hashString(word);
      embedding[wordHash % this.dimensions] += 1;
    });

    // Normalize to unit vector
    const magnitude = Math.sqrt(
      embedding.reduce((sum, val) => sum + val * val, 0)
    );

    if (magnitude === 0) {
      // Return zero vector if empty
      return embedding;
    }

    return embedding.map(val => val / magnitude);
  }

  // Helper: Generate hash from string
  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  // Calculate cosine similarity between two vectors
  cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      console.warn('Embedding dimensions mismatch');
      return 0;
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      magnitudeA += a[i] * a[i];
      magnitudeB += b[i] * b[i];
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) return 0;

    return dotProduct / (magnitudeA * magnitudeB);
  }

  // Search for most similar chunks
  findMostSimilar(
    queryEmbedding: number[],
    chunks: EmbeddingChunk[],
    topK: number = 5,
    threshold: number = 0.0
  ): SimilarityResult[] {
    const scores = chunks.map(chunk => ({
      text: chunk.text,
      score: this.cosineSimilarity(queryEmbedding, chunk.embedding),
      metadata: chunk.metadata
    }));

    return scores
      .filter(result => result.score >= threshold)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  // Batch generate embeddings
  generateEmbeddings(texts: string[]): number[][] {
    return texts.map(text => this.generateEmbedding(text));
  }
}


