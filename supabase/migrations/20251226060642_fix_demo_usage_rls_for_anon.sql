/*
  # Fix Demo Usage RLS for Anonymous Access

  1. Changes
    - Drop the restrictive service role only policy
    - Add policy for anonymous users to check demo usage (SELECT)
    - Add policy for anonymous users to insert demo usage records (INSERT)
    
  2. Security
    - Only SELECT and INSERT allowed for anonymous users
    - No UPDATE or DELETE permissions
    - This allows the public demo feature to work without service role key
*/

-- Drop existing policy
DROP POLICY IF EXISTS "Service role can manage demo usage" ON demo_usage;

-- Allow anonymous users to check if an IP has used the demo
CREATE POLICY "Anyone can check demo usage"
  ON demo_usage
  FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to record demo usage
CREATE POLICY "Anyone can record demo usage"
  ON demo_usage
  FOR INSERT
  TO anon
  WITH CHECK (true);