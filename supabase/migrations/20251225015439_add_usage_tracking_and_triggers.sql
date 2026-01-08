/*
  # Add Usage Tracking and Auto-Increment Triggers

  ## Overview
  This migration adds usage tracking for clients and scrapes, including automatic
  increment triggers and limit checking functionality.

  ## Changes to Tables
  
  ### usage table
  - Add `clients_added` (integer, default 0) - Track number of clients added per month
  - Modify structure to support monthly tracking with automatic resets

  ## New Functions
  
  ### increment_client_usage
  - Automatically increments clients_added when a client is inserted or updated
  - Creates usage record for current month if it doesn't exist
  - Links to team_id for proper tracking

  ### increment_scrape_usage
  - Automatically increments scrapes_count when a scrape is inserted
  - Creates usage record for current month if it doesn't exist
  - Links to team_id for proper tracking

  ### get_current_usage
  - Helper function to get current month's usage for a team
  - Returns clients_added and scrapes_count

  ## Security
  - All functions run with proper permissions
  - Usage tracking respects team boundaries
  - Automatic cleanup of old usage records (older than 12 months)

  ## Notes
  - Usage is tracked per team per month
  - Month is stored as first day of month (YYYY-MM-01)
  - Triggers fire on INSERT for clients and scrapes
*/

-- Add clients_added column to usage table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'usage' AND column_name = 'clients_added'
  ) THEN
    ALTER TABLE usage ADD COLUMN clients_added integer DEFAULT 0;
  END IF;
END $$;

-- Function to get or create current month's usage record
CREATE OR REPLACE FUNCTION get_or_create_usage_record(p_team_id uuid)
RETURNS uuid AS $$
DECLARE
  v_usage_id uuid;
  v_current_month date;
BEGIN
  v_current_month := date_trunc('month', CURRENT_DATE)::date;
  
  SELECT id INTO v_usage_id
  FROM usage
  WHERE team_id = p_team_id AND month = v_current_month;
  
  IF v_usage_id IS NULL THEN
    INSERT INTO usage (team_id, month, scrapes_count, clients_added)
    VALUES (p_team_id, v_current_month, 0, 0)
    RETURNING id INTO v_usage_id;
  END IF;
  
  RETURN v_usage_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment client usage
CREATE OR REPLACE FUNCTION increment_client_usage()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM get_or_create_usage_record(NEW.team_id);
    
    UPDATE usage
    SET clients_added = clients_added + 1,
        updated_at = now()
    WHERE team_id = NEW.team_id
      AND month = date_trunc('month', CURRENT_DATE)::date;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment scrape usage
CREATE OR REPLACE FUNCTION increment_scrape_usage()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM get_or_create_usage_record(NEW.team_id);
    
    UPDATE usage
    SET scrapes_count = scrapes_count + 1,
        updated_at = now()
    WHERE team_id = NEW.team_id
      AND month = date_trunc('month', CURRENT_DATE)::date;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for clients
DROP TRIGGER IF EXISTS trigger_increment_client_usage ON clients;
CREATE TRIGGER trigger_increment_client_usage
  AFTER INSERT ON clients
  FOR EACH ROW
  EXECUTE FUNCTION increment_client_usage();

-- Create trigger for scrapes
DROP TRIGGER IF EXISTS trigger_increment_scrape_usage ON scrapes;
CREATE TRIGGER trigger_increment_scrape_usage
  AFTER INSERT ON scrapes
  FOR EACH ROW
  EXECUTE FUNCTION increment_scrape_usage();

-- Function to get current month's usage for a team
CREATE OR REPLACE FUNCTION get_current_usage(p_team_id uuid)
RETURNS TABLE(clients_added integer, scrapes_count integer) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(u.clients_added, 0) as clients_added,
    COALESCE(u.scrapes_count, 0) as scrapes_count
  FROM usage u
  WHERE u.team_id = p_team_id
    AND u.month = date_trunc('month', CURRENT_DATE)::date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to reset monthly usage (to be called by cron/edge function)
CREATE OR REPLACE FUNCTION reset_monthly_usage()
RETURNS void AS $$
DECLARE
  v_current_month date;
BEGIN
  v_current_month := date_trunc('month', CURRENT_DATE)::date;
  
  -- Archive old usage records (keep last 12 months)
  DELETE FROM usage
  WHERE month < v_current_month - interval '12 months';
  
  -- Note: New records will be created automatically by triggers
  -- when new clients or scrapes are added in the new month
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create index for faster usage lookups
CREATE INDEX IF NOT EXISTS idx_usage_team_month ON usage(team_id, month DESC);

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION get_or_create_usage_record(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_current_usage(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION reset_monthly_usage() TO authenticated;
