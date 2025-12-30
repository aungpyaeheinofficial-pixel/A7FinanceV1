# Core Logic Modules - Usage Guide

This directory contains the core logic modules for web scraping, embeddings, RAG, feedback learning, and text chunking.

## Modules Overview

### 1. WebScrapingEngine
Automated web scraping with AI processing using Groq.

### 2. EmbeddingEngine
Generate embeddings and perform similarity search (simple hash-based, replace with production embeddings).

### 3. RAGEngine
Retrieval-Augmented Generation for intelligent question answering.

### 4. FeedbackLearningSystem
Learn from user feedback to improve responses over time.

### 5. TextChunker
Intelligent text chunking with multiple strategies.

## Usage Examples

### Example 1: Web Scraping

```typescript
import { WebScrapingEngine } from '@/lib/core';

const scraper = new WebScrapingEngine(process.env.GROQ_API_KEY!);

const result = await scraper.scrapeWebsite({
  name: 'CBM Exchange Rates',
  url: 'https://www.cbm.gov.mm/en/exchange-rates',
  selector: '.exchange-rate-table',
  category: 'Exchange Rates'
});

if (result.success) {
  console.log('Title:', result.processed?.title);
  console.log('Summary:', result.processed?.summary);
  
  // Check for duplicates
  const hash = scraper.hash(result.content!);
}
```

### Example 2: Generate Embeddings

```typescript
import { EmbeddingEngine } from '@/lib/core';

const embedder = new EmbeddingEngine(300); // 300 dimensions

const embedding = embedder.generateEmbedding('Myanmar exchange rate USD to MMK');

// Batch generate
const texts = ['Text 1', 'Text 2', 'Text 3'];
const embeddings = embedder.generateEmbeddings(texts);

// Calculate similarity
const similarity = embedder.cosineSimilarity(embedding1, embedding2);
```

### Example 3: RAG Query

```typescript
import { RAGEngine, EmbeddingEngine } from '@/lib/core';

const rag = new RAGEngine(process.env.GROQ_API_KEY!, {
  topK: 5,
  similarityThreshold: 0.3,
  temperature: 0.3
});

const embedder = new EmbeddingEngine();

// Prepare knowledge base
const knowledgeBase = documents.map(doc => ({
  text: doc.content,
  embedding: embedder.generateEmbedding(doc.content),
  metadata: { title: doc.title, category: doc.category }
}));

// Query
const answer = await rag.query(
  'What is the current USD exchange rate?',
  knowledgeBase
);

// Get relevant chunks for inspection
const relevantChunks = await rag.getRelevantChunks(
  'What is the current USD exchange rate?',
  knowledgeBase,
  3
);
```

### Example 4: Record Feedback

```typescript
import { FeedbackLearningSystem } from '@/lib/core';

const feedback = new FeedbackLearningSystem(process.env.GROQ_API_KEY!);

// Record feedback
feedback.recordFeedback({
  query: 'What is CBM exchange rate?',
  response: 'The current rate is...',
  rating: 4,
  wasHelpful: true,
  userId: 'user123'
});

// Get statistics
const stats = feedback.getStatistics();
console.log('Average rating:', stats.averageRating);

// Get low performing queries
const lowPerforming = feedback.getLowPerformingQueries();
console.log('Queries needing improvement:', lowPerforming);
```

### Example 5: Text Chunking

```typescript
import { TextChunker } from '@/lib/core';

const chunker = new TextChunker();

// Simple chunking
const chunks = chunker.chunk(longText, 500);

// Chunk with overlap
const overlappingChunks = chunker.chunkWithOverlap(longText, 500, 50);

// Chunk by paragraphs
const paraChunks = chunker.chunkByParagraphs(longText, 3);

// Smart chunking (tries to preserve structure)
const smartChunks = chunker.smartChunk(longText, 500, 700);

// Get statistics
const stats = chunker.getChunkStats(chunks);
console.log('Average chunk length:', stats.avgLength);
```

## Integration with Existing Systems

### Using with Supabase Vector Store

```typescript
import { RAGEngine, EmbeddingEngine } from '@/lib/core';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(url, key);
const embedder = new EmbeddingEngine();
const rag = new RAGEngine(process.env.GROQ_API_KEY!);

// Load knowledge base from Supabase
const { data: documents } = await supabase
  .from('documents')
  .select('content, metadata');

const knowledgeBase = documents.map(doc => ({
  text: doc.content,
  embedding: embedder.generateEmbedding(doc.content),
  metadata: doc.metadata
}));

// Query
const answer = await rag.query(userQuery, knowledgeBase);
```

### Using with Automated Scraping

```typescript
import { WebScrapingEngine, TextChunker, EmbeddingEngine } from '@/lib/core';

const scraper = new WebScrapingEngine(process.env.GROQ_API_KEY!);
const chunker = new TextChunker();
const embedder = new EmbeddingEngine();

// Scrape
const result = await scraper.scrapeWebsite(source);

if (result.success) {
  // Chunk the content
  const chunks = chunker.smartChunk(result.content!, 500);
  
  // Generate embeddings
  const embeddedChunks = chunks.map(chunk => ({
    text: chunk.text,
    embedding: embedder.generateEmbedding(chunk.text),
    metadata: { source: source.name, category: source.category }
  }));
  
  // Store in database
  // ...
}
```

## API Reference

### WebScrapingEngine

**Methods:**
- `scrapeWebsite(source: ScrapingSource): Promise<ScrapingResult>`
- `hash(content: string): string`

### EmbeddingEngine

**Methods:**
- `generateEmbedding(text: string): number[]`
- `generateEmbeddings(texts: string[]): number[][]`
- `cosineSimilarity(a: number[], b: number[]): number`
- `findMostSimilar(queryEmbedding, chunks, topK, threshold): SimilarityResult[]`

### RAGEngine

**Methods:**
- `query(userQuery: string, knowledgeBase: EmbeddingChunk[]): Promise<string>`
- `queryWithFilter(userQuery, knowledgeBase, metadataFilter): Promise<string>`
- `getRelevantChunks(userQuery, knowledgeBase, topK): Promise<SimilarityResult[]>`

### FeedbackLearningSystem

**Methods:**
- `recordFeedback(feedback: Feedback): void`
- `getFeedbackHistory(): Feedback[]`
- `getLowPerformingQueries(): LowPerformingQuery[]`
- `getStatistics(): Statistics`
- `exportFeedback(format: 'json' | 'csv'): string`

### TextChunker

**Methods:**
- `chunk(text: string, maxLength: number): Chunk[]`
- `chunkWithOverlap(text, chunkSize, overlap): Chunk[]`
- `chunkByParagraphs(text, maxParagraphs): Chunk[]`
- `smartChunk(text, targetLength, maxLength): Chunk[]`
- `getChunkStats(chunks): ChunkStats`

## Production Considerations

1. **Embeddings**: Replace simple hash-based embeddings with:
   - OpenAI embeddings (`text-embedding-ada-002`)
   - Sentence transformers
   - Gemini embeddings
   - Supabase vector store native embeddings

2. **Feedback Storage**: Store feedback in database instead of memory:
   ```typescript
   // Store in Supabase
   await supabase.from('feedback').insert(feedback);
   ```

3. **Error Handling**: Add comprehensive error handling and retry logic.

4. **Rate Limiting**: Implement rate limiting for API calls.

5. **Caching**: Cache embeddings and RAG responses where appropriate.

## Notes

- All modules use dynamic imports for LangChain to avoid build issues
- Embeddings are simple hash-based - replace with production-quality embeddings
- Feedback learning triggers improvements automatically based on thresholds
- Text chunking supports multiple strategies for different use cases


