/*
  # Add Developer Mode Support

  ## Overview
  This migration adds developer mode functionality to allow testing both CEO and team member views.

  ## Changes

  ### 1. Add is_dev Column
  - Adds `is_dev` boolean column to users table
  - Defaults to false for all users
  - Allows specific users to be marked as developers

  ### 2. Set Developer User
  - Sets tyler@gmail.com as a developer user

  ## Security
  - No RLS changes needed
  - Existing policies apply to dev users
  - Dev users can still only access data according to their role
*/

-- Add is_dev column to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'is_dev'
  ) THEN
    ALTER TABLE users ADD COLUMN is_dev boolean DEFAULT false;
  END IF;
END $$;

-- Set tyler@gmail.com as a developer
UPDATE users
SET is_dev = true
WHERE email = 'tyler@gmail.com';
