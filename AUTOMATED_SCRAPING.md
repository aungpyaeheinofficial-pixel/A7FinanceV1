# Automated Web Scraping System

## Overview

The Automated Data Collector is a system that automatically scrapes Myanmar financial sources and adds them to the knowledge base. It processes content with AI, generates embeddings, and stores everything in Supabase.

## Features

### 🤖 Automated Collection
- Scrapes multiple Myanmar financial sources daily
- Central Bank of Myanmar (CBM) directives and exchange rates
- Ministry of Commerce announcements
- Myanmar Times business news
- Automatic duplicate detection

### 🧠 AI Processing
- Uses Gemini AI to extract key information
- Generates summaries in Myanmar language
- Identifies key points and relevance for SMEs
- Auto-tags content by category

### 📊 Knowledge Base Integration
- Automatically adds scraped content to knowledge base
- Generates embeddings for RAG (Retrieval Augmented Generation)
- Chunks content for efficient search
- Links to source URLs for reference

## Setup

### 1. Database Schema

Run the SQL schema in Supabase:

```bash
# Run this file in Supabase SQL Editor
supabase/scraping_schema.sql
```

This creates:
- `scraped_content` table - stores raw scraped content
- `scraping_logs` table - error logs and monitoring
- Indexes for performance
- RLS policies for security

### 2. Environment Variables

Ensure these are set in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GOOGLE_API_KEY=your_gemini_api_key
```

### 3. API Routes

The system exposes two API endpoints:

**GET `/api/admin/scrape/automated`**
- Returns scraping statistics
- Shows total sources, last scrape time, content count

**POST `/api/admin/scrape/automated`**
- Triggers manual scraping run
- Runs in background (non-blocking)
- Processes all configured sources

## Usage

### Manual Trigger (Admin Portal)

1. Navigate to `/admin/knowledge`
2. Find "Automated Data Collection" section
3. Click "Run Now" button
4. View statistics and progress

### Automated Scheduling

Set up a cron job to run daily:

#### Option 1: Vercel Cron (Recommended)

Create `vercel.json`:

```json
{
  "crons": [{
    "path": "/api/admin/scrape/automated",
    "schedule": "0 2 * * *"
  }]
}
```

#### Option 2: GitHub Actions

Create `.github/workflows/scrape.yml`:

```yaml
name: Daily Scraping
on:
  schedule:
    - cron: '0 2 * * *'  # 2 AM UTC daily
  workflow_dispatch:  # Allow manual trigger

jobs:
  scrape:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Scraping
        run: |
          curl -X POST ${{ secrets.APP_URL }}/api/admin/scrape/automated \
            -H "Authorization: Bearer ${{ secrets.ADMIN_API_KEY }}"
```

#### Option 3: External Cron Service

Use services like:
- cron-job.org
- EasyCron
- Cronitor

Call: `POST https://your-domain.com/api/admin/scrape/automated`

## Configuration

### Adding New Sources

Edit `lib/automation/webScraper.ts`:

```typescript
const SCRAPING_SOURCES: ScrapingSource[] = [
  {
    name: 'Your Source Name',
    url: 'https://example.com/page',
    type: 'news', // or 'cbm', 'ministry', 'bank'
    selector: '.content-selector', // CSS selector for content
    category: 'Your Category'
  },
  // ... existing sources
];
```

### Adjusting Scraping Behavior

In `AutomatedDataCollector` class:

- **Rate Limiting**: Change `sleep(5000)` to adjust delay between requests
- **Content Minimum**: Modify `content.length < 100` threshold
- **AI Model**: Change `gemini-1.5-flash` to different model
- **Chunk Size**: Adjust `chunkText(data.content, 500)` chunk size

## Monitoring

### Statistics Dashboard

View real-time stats in Admin Portal:
- Total monitored sources
- Total scraped content items
- Last scraping run time

### Error Logs

Check `scraping_logs` table in Supabase:
```sql
SELECT * FROM scraping_logs 
ORDER BY occurred_at DESC 
LIMIT 10;
```

### Content Review

View scraped content:
```sql
SELECT 
  source_name,
  source_type,
  scraped_at,
  LEFT(raw_content, 100) as preview
FROM scraped_content
ORDER BY scraped_at DESC;
```

## Troubleshooting

### Common Issues

**1. "Missing Supabase environment variables"**
- Ensure `.env.local` has all required variables
- Restart dev server after adding variables

**2. "Content already exists"**
- Normal behavior - prevents duplicates
- Check `content_hash` in database

**3. "No sufficient content found"**
- Website structure may have changed
- Update CSS selector in source configuration
- Check if website is accessible

**4. AI Processing Errors**
- Check `GOOGLE_API_KEY` is valid
- Verify Gemini API quota
- Review error logs in `scraping_logs` table

### Debugging

Enable verbose logging:

```typescript
// In webScraper.ts
console.log('Scraping:', source.name);
console.log('Content length:', content.length);
console.log('Hash:', contentHash);
```

## Architecture

```
┌─────────────────┐
│  Admin Portal   │
│  (Manual Trigger)│
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  API Route      │
│  /automated     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Automated      │
│  Data Collector │
└────────┬────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌────────┐ ┌──────────┐
│Cheerio │ │  Gemini  │
│Scraper │ │    AI    │
└────┬───┘ └────┬─────┘
     │          │
     └────┬─────┘
          ▼
    ┌──────────┐
    │ Supabase │
    │  (RAG)   │
    └──────────┘
```

## Security

- **RLS Policies**: Only service role can write, authenticated users can read
- **Rate Limiting**: 5-second delay between requests
- **Duplicate Prevention**: Content hashing prevents duplicates
- **Error Isolation**: One source failure doesn't stop others

## Performance

- **Parallel Processing**: Sources processed sequentially (rate limiting)
- **Background Jobs**: API returns immediately, scraping runs async
- **Efficient Storage**: Content hashing prevents duplicate embeddings
- **Indexed Queries**: Database indexes for fast lookups

## Future Enhancements

- [ ] Webhook notifications on new content
- [ ] Content quality scoring
- [ ] Automatic selector detection
- [ ] Multi-language support
- [ ] Scheduled scraping by source type
- [ ] Content change detection (diff tracking)


