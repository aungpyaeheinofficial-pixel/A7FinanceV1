import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import { ChatGroq } from '@langchain/groq';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { SystemMessage, HumanMessage } from '@langchain/core/messages';

// Using Node.js runtime (not edge) for file operations
// export const runtime = 'edge';

interface ScrapeResult {
  title: string;
  text: string;
  summary: string;
  tags: string[];
  url: string;
}

/**
 * Clean HTML and extract main content
 */
function extractMainContent(html: string, url: string): { title: string; text: string } {
  const $ = cheerio.load(html);
  
  // Remove unwanted elements
  $('script, style, nav, header, footer, aside, .ad, .ads, .advertisement, .sidebar, .menu, .navigation, [class*="ad"], [id*="ad"]').remove();
  
  // Try to find the main article content
  let content = $('article, main, [role="main"], .content, .post-content, .article-content, .entry-content, #content, #main-content');
  
  if (content.length === 0) {
    // Fallback: use body, but remove common clutter
    content = $('body');
    $('nav, header, footer, aside, .sidebar, .menu, .navigation, script, style').remove();
  }
  
  // Extract title
  let title = $('title').text() || 
              $('h1').first().text() || 
              $('meta[property="og:title"]').attr('content') ||
              url.split('/').pop() || 
              'Untitled Document';
  
  title = title.trim();
  
  // Extract text content
  let text = content.text() || $('body').text();
  
  // Clean up text: remove extra whitespace, normalize line breaks
  text = text
    .replace(/\s+/g, ' ')
    .replace(/\n\s*\n/g, '\n\n')
    .trim();
  
  return { title, text };
}

/**
 * Download and extract text from PDF
 */
async function extractPDFText(url: string): Promise<{ title: string; text: string }> {
  try {
    // Dynamically import pdf-parse to avoid build-time issues
    const pdf = await import('pdf-parse');
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch PDF: ${response.statusText}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    const pdfData = await pdf.default(buffer);
    
    // Extract title from PDF metadata or filename
    const title = pdfData.info?.Title || 
                  url.split('/').pop()?.replace(/\.pdf$/i, '') || 
                  'PDF Document';
    
    return {
      title,
      text: pdfData.text
    };
  } catch (error: any) {
    throw new Error(`PDF extraction failed: ${error.message}`);
  }
}

/**
 * Generate summary and tags using LLM
 */
async function generateMetadata(text: string, url: string): Promise<{ summary: string; tags: string[] }> {
  const hasGroq = Boolean(process.env.GROQ_API_KEY);
  const hasGemini = Boolean(process.env.GOOGLE_API_KEY);
  
  const prompt = `Analyze the following content scraped from a web page and provide:
1. A brief summary (2-3 sentences) in English
2. 3-5 relevant tags/keywords (e.g., "CBM Policy", "2024", "Banking Regulations", "Myanmar Finance")

Content (first 2000 characters):
${text.substring(0, 2000)}

Respond in JSON format:
{
  "summary": "Brief summary here",
  "tags": ["tag1", "tag2", "tag3"]
}`;

  try {
    if (hasGroq) {
      const groq = new ChatGroq({
        apiKey: process.env.GROQ_API_KEY,
        modelName: 'llama-3.3-70b-versatile',
        temperature: 0.3,
      });
      
      const response = await groq.invoke([
        new SystemMessage('You are a helpful assistant that analyzes documents and extracts key information. Always respond in valid JSON format.'),
        new HumanMessage(prompt)
      ]);
      
      const content = response.content as string;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          summary: parsed.summary || 'No summary available',
          tags: Array.isArray(parsed.tags) ? parsed.tags : []
        };
      }
    }
    
    if (hasGemini) {
      const gemini = new ChatGoogleGenerativeAI({
        modelName: 'gemini-2.0-flash-exp',
        temperature: 0.3,
        apiKey: process.env.GOOGLE_API_KEY,
      });
      
      const response = await gemini.invoke([
        new SystemMessage('You are a helpful assistant that analyzes documents and extracts key information. Always respond in valid JSON format.'),
        new HumanMessage(prompt)
      ]);
      
      const content = response.content as string;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          summary: parsed.summary || 'No summary available',
          tags: Array.isArray(parsed.tags) ? parsed.tags : []
        };
      }
    }
    
    // Fallback if no LLM available
    return {
      summary: `Document scraped from ${url}. Contains ${text.split(/\s+/).length} words.`,
      tags: []
    };
  } catch (error: any) {
    console.error('[Scrape] LLM metadata generation failed:', error);
    return {
      summary: `Document scraped from ${url}. Contains ${text.split(/\s+/).length} words.`,
      tags: []
    };
  }
}

/**
 * Main scrape handler
 */
export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    
    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }
    
    // Validate URL format
    let targetUrl: URL;
    try {
      targetUrl = new URL(url);
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      );
    }
    
    console.log('[Scrape] Starting scrape for URL:', targetUrl.toString());
    
    // Check if it's a PDF
    const isPDF = targetUrl.pathname.toLowerCase().endsWith('.pdf') || 
                  targetUrl.searchParams.get('format') === 'pdf';
    
    let title: string;
    let text: string;
    
    if (isPDF) {
      console.log('[Scrape] Detected PDF, extracting text...');
      const pdfResult = await extractPDFText(targetUrl.toString());
      title = pdfResult.title;
      text = pdfResult.text;
    } else {
      console.log('[Scrape] Fetching HTML content...');
      const response = await fetch(targetUrl.toString(), {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      
      if (!response.ok) {
        return NextResponse.json(
          { error: `Failed to fetch URL: ${response.statusText}` },
          { status: response.status }
        );
      }
      
      const html = await response.text();
      console.log('[Scrape] Extracting main content from HTML...');
      const extracted = extractMainContent(html, targetUrl.toString());
      title = extracted.title;
      text = extracted.text;
    }
    
    if (!text || text.trim().length < 50) {
      return NextResponse.json(
        { error: 'Failed to extract sufficient content from the URL. The page might be protected or empty.' },
        { status: 400 }
      );
    }
    
    console.log('[Scrape] Generating metadata with LLM...');
    const metadata = await generateMetadata(text, targetUrl.toString());
    
    const result: ScrapeResult = {
      title,
      text,
      summary: metadata.summary,
      tags: metadata.tags,
      url: targetUrl.toString()
    };
    
    console.log(`[Scrape] Successfully scraped: ${title} (${text.length} characters)`);
    
    return NextResponse.json({
      success: true,
      data: result
    });
    
  } catch (error: any) {
    console.error('[Scrape] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to scrape URL' },
      { status: 500 }
    );
  }
}

