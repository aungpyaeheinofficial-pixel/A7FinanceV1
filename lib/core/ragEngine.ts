// ===================================================================
// CORE LOGIC 3: RAG (RETRIEVAL-AUGMENTED GENERATION)
// ===================================================================

import { EmbeddingEngine, EmbeddingChunk, SimilarityResult } from './embeddingEngine';

export interface RAGConfig {
  topK?: number;
  similarityThreshold?: number;
  maxContextLength?: number;
  temperature?: number;
}

export class RAGEngine {
  private groqApiKey: string;
  private embedder: EmbeddingEngine;
  private config: Required<RAGConfig>;

  constructor(apiKey: string, config: RAGConfig = {}) {
    this.groqApiKey = apiKey;
    this.embedder = new EmbeddingEngine();
    this.config = {
      topK: config.topK ?? 5,
      similarityThreshold: config.similarityThreshold ?? 0.3,
      maxContextLength: config.maxContextLength ?? 2000,
      temperature: config.temperature ?? 0.3,
    };
  }

  // Main RAG query logic
  async query(
    userQuery: string,
    knowledgeBase: EmbeddingChunk[]
  ): Promise<string> {
    try {
      // 1. Generate query embedding
      const queryEmbedding = this.embedder.generateEmbedding(userQuery);

      // 2. Find relevant chunks
      const relevantChunks = this.embedder.findMostSimilar(
        queryEmbedding,
        knowledgeBase,
        this.config.topK,
        this.config.similarityThreshold
      );

      if (relevantChunks.length === 0) {
        return 'အောက်ပါ knowledge base တွင် သတင်းအချက်အလက် မတွေ့ရှိပါ။';
      }

      // 3. Build context (truncate if too long)
      let context = relevantChunks
        .map((chunk, i) => `[${i + 1}] ${chunk.text}`)
        .join('\n\n');

      if (context.length > this.config.maxContextLength) {
        context = context.substring(0, this.config.maxContextLength) + '...';
      }

      // 4. Generate response with Groq
      const response = await this.generateResponse(userQuery, context);

      return response;
    } catch (error: any) {
      console.error('RAG query error:', error);
      return `စနစ်အမှား: ${error.message}`;
    }
  }

  private async generateResponse(query: string, context: string): Promise<string> {
    // Use LangChain Groq integration
    const { ChatGroq } = await import('@langchain/groq');
    const { HumanMessage, SystemMessage } = await import('@langchain/core/messages');

    const groq = new ChatGroq({
      apiKey: this.groqApiKey,
      modelName: 'llama-3.3-70b-versatile',
      temperature: this.config.temperature,
    });

    const systemPrompt = `သင်သည် Myanmar banking နှင့် financial expert ဖြစ်ပါသည်။

Knowledge Base Context:
${context}

Instructions:
- Use the context above to answer questions accurately
- Answer in Myanmar language (unless user asks in English)
- If context doesn't have the answer, say so clearly
- Provide practical, actionable advice for SMEs
- Be concise but comprehensive
- Use Myanmar numerals and formatting`;

    const response = await groq.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(query)
    ]);

    return response.content as string;
  }

  // Query with metadata filtering
  async queryWithFilter(
    userQuery: string,
    knowledgeBase: EmbeddingChunk[],
    metadataFilter?: (chunk: EmbeddingChunk) => boolean
  ): Promise<string> {
    let filteredBase = knowledgeBase;
    
    if (metadataFilter) {
      filteredBase = knowledgeBase.filter(metadataFilter);
    }

    return this.query(userQuery, filteredBase);
  }

  // Get relevant chunks for inspection
  async getRelevantChunks(
    userQuery: string,
    knowledgeBase: EmbeddingChunk[],
    topK?: number
  ): Promise<SimilarityResult[]> {
    const queryEmbedding = this.embedder.generateEmbedding(userQuery);
    return this.embedder.findMostSimilar(
      queryEmbedding,
      knowledgeBase,
      topK ?? this.config.topK,
      this.config.similarityThreshold
    );
  }
}


