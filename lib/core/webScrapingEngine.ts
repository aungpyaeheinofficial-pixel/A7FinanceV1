// ===================================================================
// CORE LOGIC 1: WEB SCRAPING ENGINE
// ===================================================================

import * as cheerio from 'cheerio';

interface ScrapingSource {
  name: string;
  url: string;
  selector: string;
  category: string;
}

interface ScrapingResult {
  success: boolean;
  content?: string;
  processed?: any;
  error?: string;
}

export class WebScrapingEngine {
  private groqApiKey: string;

  constructor(apiKey: string) {
    this.groqApiKey = apiKey;
  }

  // Main scraping logic
  async scrapeWebsite(source: ScrapingSource): Promise<ScrapingResult> {
    try {
      // 1. Fetch HTML
      const html = await this.fetchHTML(source.url);
      
      // 2. Extract content
      const rawContent = this.extractContent(html, source.selector);
      
      if (!rawContent || rawContent.length < 100) {
        return { success: false, error: 'Insufficient content' };
      }

      // 3. Process with Groq AI
      const processed = await this.processWithGroq(rawContent, source);

      return { success: true, content: rawContent, processed };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  // Fetch HTML with timeout
  private async fetchHTML(url: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 Chrome/120.0.0.0',
          'Accept-Language': 'en-US,my;q=0.9'
        },
        signal: controller.signal
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  // Extract content using CSS selectors with fallbacks
  private extractContent(html: string, primarySelector: string): string {
    const $ = cheerio.load(html);
    
    // Try primary selector
    let content = $(primarySelector).text().trim();
    
    // Fallback selectors if primary fails
    if (!content || content.length < 50) {
      const fallbacks = ['article', '.content', '.main-content', 'main', '.post-content', 'body'];
      for (const selector of fallbacks) {
        content = $(selector).text().trim();
        if (content.length > 100) break;
      }
    }
    
    // Clean up content
    content = content.replace(/\s+/g, ' ').trim();
    
    return content;
  }

  // Process content with Groq AI
  private async processWithGroq(content: string, source: ScrapingSource) {
    // Use LangChain Groq integration
    const { ChatGroq } = await import('@langchain/groq');
    const { HumanMessage, SystemMessage } = await import('@langchain/core/messages');

    const groq = new ChatGroq({
      apiKey: this.groqApiKey,
      modelName: 'llama-3.3-70b-versatile',
      temperature: 0.3,
    });

    const prompt = `Analyze this Myanmar financial content:

Source: ${source.name}
Category: ${source.category}
Content: ${content.substring(0, 3000)}

Extract and return JSON:
{
  "title": "descriptive title in Myanmar",
  "summary": "2-3 paragraph summary in Myanmar",
  "keyPoints": ["point 1", "point 2", "point 3"],
  "relevance": "why this matters for Myanmar SMEs"
}

Return ONLY valid JSON.`;

    const response = await groq.invoke([
      new SystemMessage('You are a Myanmar financial expert. Return only JSON.'),
      new HumanMessage(prompt)
    ]);

    const text = response.content as string;
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) throw new Error('No JSON found in response');
    
    return JSON.parse(jsonMatch[0]);
  }

  // Generate simple hash for duplicate detection
  hash(content: string): string {
    let hash = 0;
    const normalized = content.trim().toLowerCase();
    for (let i = 0; i < normalized.length; i++) {
      hash = ((hash << 5) - hash) + normalized.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }
}


