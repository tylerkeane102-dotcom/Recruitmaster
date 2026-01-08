/*
  # Add Demo Usage Tracking

  1. New Tables
    - `demo_usage`
      - `id` (uuid, primary key)
      - `ip_address` (text, indexed) - User's IP address
      - `user_agent` (text) - Browser user agent for additional tracking
      - `used_at` (timestamptz) - When the demo was used
      - `description` (text) - The role description they searched for
      
  2. Security
    - Enable RLS on `demo_usage` table
    - Add policy for service role only (no public access)
    
  3. Indexes
    - Index on ip_address for fast lookups
    - Index on used_at for cleanup queries
*/

CREATE TABLE IF NOT EXISTS demo_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text NOT NULL,
  user_agent text,
  used_at timestamptz DEFAULT now(),
  description text
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_demo_usage_ip_address ON demo_usage(ip_address);
CREATE INDEX IF NOT EXISTS idx_demo_usage_used_at ON demo_usage(used_at);

-- Enable RLS
ALTER TABLE demo_usage ENABLE ROW LEVEL SECURITY;

-- Only service role can access this table (API uses service role key)
CREATE POLICY "Service role can manage demo usage"
  ON demo_usage
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);