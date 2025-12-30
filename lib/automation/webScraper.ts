// This file is server-side only - used only in API routes
import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenerativeAI } from '@google/generative-ai';

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!url || !key) {
    throw new Error('Missing Supabase environment variables');
  }
  
  return createClient(url, key);
}

function getGeminiClient() {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GOOGLE_API_KEY environment variable');
  }
  return new GoogleGenerativeAI(apiKey);
}

interface ScrapingSource {
  name: string;
  url: string;
  type: 'cbm' | 'ministry' | 'bank' | 'news';
  selector: string;
  category: string;
}

// Myanmar Financial Sources
const SCRAPING_SOURCES: ScrapingSource[] = [
  {
    name: 'Central Bank of Myanmar',
    url: 'https://www.cbm.gov.mm/en/content/directives-and-orders',
    type: 'cbm',
    selector: '.content-area',
    category: 'Regulations'
  },
  {
    name: 'CBM Exchange Rates',
    url: 'https://www.cbm.gov.mm/en/exchange-rates',
    type: 'cbm',
    selector: '.exchange-rate-table',
    category: 'Exchange Rates'
  },
  {
    name: 'Ministry of Commerce',
    url: 'https://www.commerce.gov.mm/en/announcements',
    type: 'ministry',
    selector: '.announcement-list',
    category: 'Policy'
  },
  {
    name: 'Myanmar Times Business',
    url: 'https://www.mmtimes.com/business',
    type: 'news',
    selector: 'article.news-item',
    category: 'News'
  }
];

export class AutomatedDataCollector {
  /**
   * Main scraping function - runs daily via cron job
   */
  static async collectAllData(): Promise<void> {
    console.log('🚀 Starting automated data collection...');
    
    for (const source of SCRAPING_SOURCES) {
      try {
        await this.scrapeSource(source);
        await this.sleep(5000); // Rate limiting: 5 seconds between requests
      } catch (error) {
        console.error(`❌ Failed to scrape ${source.name}:`, error);
        // Log error but continue with other sources
        await this.logError(source.name, error);
      }
    }
    
    console.log('✅ Data collection completed');
  }

  /**
   * Scrape individual source
   */
  private static async scrapeSource(source: ScrapingSource): Promise<void> {
    console.log(`📡 Scraping ${source.name}...`);
    
    // Fetch the webpage
    const response = await fetch(source.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Myanmar Finance Bot)'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    // Extract content based on selector
    const content = $(source.selector).text().trim();
    
    if (!content || content.length < 100) {
      console.log(`⚠️ No sufficient content found for ${source.name}`);
      return;
    }
    
    // Check if content already exists (avoid duplicates)
    const contentHash = this.generateHash(content);
    const supabase = getSupabaseClient();
    const { data: existing } = await supabase
      .from('scraped_content')
      .select('id')
      .eq('content_hash', contentHash)
      .single();
    
    if (existing) {
      console.log(`ℹ️ Content already exists for ${source.name}`);
      return;
    }
    
    // Clean and process content with AI
    const processedContent = await this.processWithAI(content, source);
    
    // Store raw scraped content
    const { data: scrapedRecord } = await supabase
      .from('scraped_content')
      .insert({
        source_name: source.name,
        source_url: source.url,
        source_type: source.type,
        raw_content: content,
        content_hash: contentHash,
        scraped_at: new Date().toISOString()
      })
      .select()
      .single();
    
    // Auto-generate knowledge base entry
    await this.addToKnowledgeBase({
      title: processedContent.title,
      category: source.category,
      content: processedContent.summary,
      source_id: scrapedRecord?.id,
      auto_generated: true
    });
    
    console.log(`✅ Successfully processed ${source.name}`);
  }

  /**
   * Process scraped content with AI to extract key information
   */
  private static async processWithAI(
    rawContent: string,
    source: ScrapingSource
  ): Promise<{ title: string; summary: string; keyPoints: string[] }> {
    const gemini = getGeminiClient();
    const model = gemini.getGenerativeModel({ model: 'gemini-1.5-flash' });
    
    const prompt = `
သင်သည် Myanmar financial content ကို analyze လုပ်သော expert ဖြစ်ပါသည်။

Source: ${source.name}
Category: ${source.category}

Raw Content:
${rawContent.substring(0, 3000)}

Task: ဒီ content ကို analyze လုပ်ပြီး အောက်ပါ format အတိုင်း return ပြန်ပါ:

{
  "title": "Brief descriptive title in Myanmar language",
  "summary": "2-3 paragraph summary in Myanmar language explaining the key information",
  "keyPoints": ["Key point 1 in Myanmar", "Key point 2", "Key point 3"],
  "relevance": "How this information is relevant to Myanmar SMEs"
}

Return ONLY valid JSON, no markdown formatting.`;

    try {
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      
      // Extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Failed to extract JSON from AI response');
      }
      
      const parsed = JSON.parse(jsonMatch[0]);
      
      // Combine summary with keyPoints if needed
      const fullSummary = parsed.summary + '\n\n' + 
        parsed.keyPoints.map((kp: string) => `• ${kp}`).join('\n');
      
      return {
        title: parsed.title || 'Untitled Document',
        summary: fullSummary,
        keyPoints: parsed.keyPoints || []
      };
    } catch (error: any) {
      console.error('AI processing error:', error);
      // Fallback to basic processing
      return {
        title: `${source.name} - ${new Date().toLocaleDateString()}`,
        summary: rawContent.substring(0, 1000),
        keyPoints: []
      };
    }
  }

  /**
   * Add processed content to knowledge base
   */
  private static async addToKnowledgeBase(data: {
    title: string;
    category: string;
    content: string;
    source_id?: string;
    auto_generated: boolean;
  }): Promise<void> {
    try {
      const supabase = getSupabaseClient();
      
      // Chunk the content
      const chunks = this.chunkText(data.content, 500);
      
      // Insert into knowledge base
      const { data: kbEntry, error: kbError } = await supabase
        .from('knowledge_documents')
        .insert({
          title: data.title,
          category: data.category,
          content: data.content,
          metadata: {
            chunks: chunks.length,
            source_id: data.source_id,
            auto_generated: data.auto_generated
          }
        })
        .select()
        .single();
      
      if (kbError) {
        console.error('Knowledge base insert error:', kbError);
        throw kbError;
      }
      
      // Generate embeddings for each chunk and store in documents table
      // Note: This integrates with the existing RAG system
      // Dynamic imports to avoid build-time issues
      const langchainTextSplitter = await import('langchain/text_splitter');
      const langchainGoogleGenAI = await import('@langchain/google-genai');
      const langchainCommunity = await import('@langchain/community/vectorstores/supabase');
      const langchainCore = await import('@langchain/core/documents');
      
      const { RecursiveCharacterTextSplitter } = langchainTextSplitter;
      const { GoogleGenerativeAIEmbeddings } = langchainGoogleGenAI;
      const { SupabaseVectorStore } = langchainCommunity;
      const { Document } = langchainCore;
      
      const embeddings = new GoogleGenerativeAIEmbeddings({
        modelName: 'models/text-embedding-004'
      });
      
      const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 50
      });
      
      const splitDocs = await splitter.splitDocuments([
        new Document({
          pageContent: data.content,
          metadata: {
            title: data.title,
            category: data.category,
            source_id: data.source_id,
            auto_generated: data.auto_generated
          }
        })
      ]);
      
      // Store in vector database using existing Supabase setup
      const vectorStore = await SupabaseVectorStore.fromDocuments(
        splitDocs,
        embeddings,
        {
          client: supabase,
          tableName: 'documents',
          queryName: 'match_documents'
        }
      );
      
      console.log(`✅ Stored ${splitDocs.length} chunks in vector database`);
    } catch (error: any) {
      console.error('Error adding to knowledge base:', error);
      // Don't throw - allow scraping to continue even if KB insertion fails
    }
  }

  /**
   * Chunk text into smaller pieces
   */
  private static chunkText(text: string, maxLength: number): string[] {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const chunks: string[] = [];
    let currentChunk = '';
    
    for (const sentence of sentences) {
      if (currentChunk.length + sentence.length <= maxLength) {
        currentChunk += sentence + ' ';
      } else {
        if (currentChunk.trim()) chunks.push(currentChunk.trim());
        currentChunk = sentence + ' ';
      }
    }
    
    if (currentChunk.trim()) chunks.push(currentChunk.trim());
    
    // Ensure at least one chunk
    if (chunks.length === 0) {
      chunks.push(text.substring(0, maxLength));
    }
    
    return chunks;
  }

  /**
   * Generate content hash for duplicate detection
   */
  private static generateHash(content: string): string {
    // Use a simple hash function (for production, consider crypto.createHash)
    let hash = 0;
    const normalizedContent = content.trim().toLowerCase();
    
    for (let i = 0; i < normalizedContent.length; i++) {
      const char = normalizedContent.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    return Math.abs(hash).toString(36);
  }

  /**
   * Sleep utility for rate limiting
   */
  private static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Log scraping errors
   */
  private static async logError(sourceName: string, error: any): Promise<void> {
    try {
      const supabase = getSupabaseClient();
      // Try to insert into scraping_logs, but don't fail if table doesn't exist
      await supabase.from('scraping_logs').insert({
        source_name: sourceName,
        error_message: error?.message || 'Unknown error',
        error_stack: error?.stack || '',
        occurred_at: new Date().toISOString()
      });
    } catch (logError) {
      // Silently fail - logging is not critical
      console.error('Failed to log error:', logError);
    }
  }

  /**
   * Get scraping statistics
   */
  static async getStats(): Promise<{
    totalSources: number;
    lastScrape: string | null;
    totalContent: number;
  }> {
    try {
      const supabase = getSupabaseClient();
      const { count } = await supabase
        .from('scraped_content')
        .select('*', { count: 'exact', head: true });
      
      const { data: lastScrape } = await supabase
        .from('scraped_content')
        .select('scraped_at')
        .order('scraped_at', { ascending: false })
        .limit(1)
        .single();
      
      return {
        totalSources: SCRAPING_SOURCES.length,
        lastScrape: lastScrape?.scraped_at || null,
        totalContent: count || 0
      };
    } catch (error) {
      console.error('Error getting stats:', error);
      return {
        totalSources: SCRAPING_SOURCES.length,
        lastScrape: null,
        totalContent: 0
      };
    }
  }
}

