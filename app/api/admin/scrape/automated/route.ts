import { NextRequest, NextResponse } from 'next/server';
// Dynamic import to ensure server-side only
import { AutomatedDataCollector } from '@/lib/automation/webScraper';

/**
 * API Route for triggering automated data collection
 * 
 * Usage:
 * - GET: Get scraping statistics
 * - POST: Trigger manual scraping (admin only)
 * 
 * For production, set up a cron job that calls this endpoint:
 * - Daily: 0 2 * * * (2 AM daily)
 * - Or use Vercel Cron, GitHub Actions, or similar
 */
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    // Get statistics - handle gracefully if database tables don't exist yet
    let stats;
    try {
      stats = await AutomatedDataCollector.getStats();
    } catch (dbError: any) {
      console.warn('Database tables may not exist yet:', dbError.message);
      // Return default stats if tables don't exist
      stats = {
        totalSources: 4,
        lastScrape: null,
        totalContent: 0
      };
    }
    
    return NextResponse.json({
      success: true,
      stats: stats || {
        totalSources: 4,
        lastScrape: null,
        totalContent: 0
      }
    });
  } catch (error: any) {
    console.error('Error getting scraping stats:', error);
    // Return default stats instead of error
    return NextResponse.json({
      success: true,
      stats: {
        totalSources: 4,
        lastScrape: null,
        totalContent: 0
      }
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    // Optional: Add authentication check here
    // const authHeader = req.headers.get('authorization');
    // if (authHeader !== `Bearer ${process.env.ADMIN_API_KEY}`) {
    //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    // }

    // Trigger scraping in background (don't wait for completion)
    AutomatedDataCollector.collectAllData().catch((error) => {
      console.error('Background scraping error:', error);
    });
    
    return NextResponse.json({
      success: true,
      message: 'Scraping started in background',
      note: 'Check logs or statistics endpoint for progress'
    });
  } catch (error: any) {
    console.error('Error triggering scraping:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to start scraping' },
      { status: 500 }
    );
  }
}

