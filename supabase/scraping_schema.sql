-- Automated Web Scraping Tables
-- Run this SQL in your Supabase SQL Editor

-- Table for storing scraped content
CREATE TABLE IF NOT EXISTS scraped_content (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('cbm', 'ministry', 'bank', 'news')),
  raw_content TEXT NOT NULL,
  content_hash TEXT NOT NULL UNIQUE,
  scraped_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster duplicate detection
CREATE INDEX IF NOT EXISTS idx_scraped_content_hash ON scraped_content(content_hash);
CREATE INDEX IF NOT EXISTS idx_scraped_content_type ON scraped_content(source_type);
CREATE INDEX IF NOT EXISTS idx_scraped_content_date ON scraped_content(scraped_at DESC);

-- Table for scraping logs/errors
CREATE TABLE IF NOT EXISTS scraping_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  source_name TEXT NOT NULL,
  error_message TEXT,
  error_stack TEXT,
  occurred_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for log queries
CREATE INDEX IF NOT EXISTS idx_scraping_logs_date ON scraping_logs(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_scraping_logs_source ON scraping_logs(source_name);

-- Add source_id column to knowledge_documents if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'knowledge_documents' 
    AND column_name = 'source_id'
  ) THEN
    ALTER TABLE knowledge_documents ADD COLUMN source_id UUID REFERENCES scraped_content(id);
  END IF;
END $$;

-- Enable Row Level Security (RLS)
ALTER TABLE scraped_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE scraping_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Allow service role to do everything
CREATE POLICY "Service role can manage scraped_content"
  ON scraped_content
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can manage scraping_logs"
  ON scraping_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Policy: Allow authenticated users to read
CREATE POLICY "Users can view scraped_content"
  ON scraped_content
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can view scraping_logs"
  ON scraping_logs
  FOR SELECT
  TO authenticated
  USING (true);

-- Function to get scraping statistics
CREATE OR REPLACE FUNCTION get_scraping_stats()
RETURNS TABLE (
  total_sources INT,
  last_scrape TIMESTAMPTZ,
  total_content BIGINT,
  content_by_type JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    4::INT as total_sources,
    MAX(sc.scraped_at) as last_scrape,
    COUNT(*)::BIGINT as total_content,
    jsonb_object_agg(
      sc.source_type,
      COUNT(*)
    ) FILTER (WHERE sc.source_type IS NOT NULL) as content_by_type
  FROM scraped_content sc;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


