/*
  # Add Chat System and Permissions

  ## Changes
  1. Add chat_permission column to users table
  2. Create messages table for team chat
  3. Add RLS policies for chat functionality

  ## New Tables
  
  ### messages
  - `id` (uuid, primary key) - Unique message identifier
  - `team_id` (uuid, not null) - Reference to team
  - `user_id` (uuid, not null) - Reference to users table (not auth_id)
  - `text` (text, not null) - Message content
  - `created_at` (timestamptz) - Message timestamp

  ## Security
  - Enable RLS on messages table
  - Team members can view messages for their team
  - Users with chat_permission can send messages
  - CEO can always send messages
*/

-- Add chat_permission column to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'chat_permission'
  ) THEN
    ALTER TABLE users ADD COLUMN chat_permission boolean DEFAULT true;
  END IF;
END $$;

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  user_id uuid NOT NULL,
  text text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Add foreign key constraints
ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_team_id_fkey;
ALTER TABLE messages ADD CONSTRAINT messages_team_id_fkey 
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;

ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_user_id_fkey;
ALTER TABLE messages ADD CONSTRAINT messages_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_messages_team_id ON messages(team_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);

-- Enable Row Level Security
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for messages table
CREATE POLICY "Team members can view messages for their team"
  ON messages FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id IN (
        SELECT id FROM users WHERE auth_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users with permission can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id IN (
      SELECT id FROM users 
      WHERE auth_id = auth.uid() 
      AND (chat_permission = true OR role = 'ceo')
    )
    AND
    team_id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id IN (
        SELECT id FROM users WHERE auth_id = auth.uid()
      )
    )
  );

-- Function to notify on new message (for realtime)
CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM pg_notify('new_message', json_build_object(
    'team_id', NEW.team_id,
    'message_id', NEW.id
  )::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for new message notifications
DROP TRIGGER IF EXISTS on_new_message ON messages;
CREATE TRIGGER on_new_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_message();