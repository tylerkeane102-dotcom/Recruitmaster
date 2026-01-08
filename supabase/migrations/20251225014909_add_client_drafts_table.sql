/*
  # Add Client Drafts Table

  ## Overview
  This migration adds a drafts table for auto-saving client form data as users type,
  allowing them to restore their work if they close the modal.

  ## New Tables
  
  ### drafts
  - `id` (uuid, primary key) - Unique draft identifier
  - `user_id` (uuid, not null) - Reference to the user who created the draft
  - `client_id` (uuid, nullable) - Reference to client if editing existing client
  - `draft_type` (text, not null) - Type of draft: 'client', 'candidate', etc.
  - `draft_data` (jsonb, not null) - The draft form data
  - `created_at` (timestamptz) - Draft creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - Enable RLS on drafts table
  - Users can only access their own drafts
  - Auto-cleanup: Drafts older than 7 days will be deleted

  ## Indexes
  - Index on user_id and draft_type for efficient queries
  - Index on created_at for cleanup queries
*/

-- Create drafts table
CREATE TABLE IF NOT EXISTS drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  client_id uuid,
  draft_type text NOT NULL DEFAULT 'client',
  draft_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add foreign key constraint
ALTER TABLE drafts DROP CONSTRAINT IF EXISTS drafts_user_id_fkey;
ALTER TABLE drafts ADD CONSTRAINT drafts_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE drafts DROP CONSTRAINT IF EXISTS drafts_client_id_fkey;
ALTER TABLE drafts ADD CONSTRAINT drafts_client_id_fkey 
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_drafts_user_id_type ON drafts(user_id, draft_type);
CREATE INDEX IF NOT EXISTS idx_drafts_created_at ON drafts(created_at);

-- Enable Row Level Security
ALTER TABLE drafts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for drafts table
CREATE POLICY "Users can view their own drafts"
  ON drafts FOR SELECT
  TO authenticated
  USING (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own drafts"
  ON drafts FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own drafts"
  ON drafts FOR UPDATE
  TO authenticated
  USING (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  )
  WITH CHECK (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own drafts"
  ON drafts FOR DELETE
  TO authenticated
  USING (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_drafts_updated_at ON drafts;
CREATE TRIGGER update_drafts_updated_at BEFORE UPDATE ON drafts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to cleanup old drafts (older than 7 days)
CREATE OR REPLACE FUNCTION cleanup_old_drafts()
RETURNS void AS $$
BEGIN
  DELETE FROM drafts WHERE created_at < now() - interval '7 days';
END;
$$ LANGUAGE plpgsql;
