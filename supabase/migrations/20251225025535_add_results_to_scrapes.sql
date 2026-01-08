/*
  # Add results column to scrapes table

  1. Changes
    - Add `results` jsonb column to `scrapes` table to store full scrape results
    - This column will store the raw profile data and scores from the scraping/scoring process
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'scrapes' AND column_name = 'results'
  ) THEN
    ALTER TABLE scrapes ADD COLUMN results jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;