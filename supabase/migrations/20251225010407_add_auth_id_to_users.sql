/*
  # Add auth_id to users table

  ## Changes
  1. Add `auth_id` column to users table to link with Supabase auth.users
  2. Update foreign key constraints to use auth_id instead of id
  3. Update RLS policies to use proper auth_id references
  4. Add temp_password field for team members

  ## Notes
  - auth_id links to auth.users(id) for authentication
  - id remains the primary key for our users table
  - temp_password is nullable and only used for team members during onboarding
*/

-- Add auth_id column to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'auth_id'
  ) THEN
    ALTER TABLE users ADD COLUMN auth_id uuid UNIQUE;
  END IF;
END $$;

-- Add temp_password column for team member onboarding
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'temp_password'
  ) THEN
    ALTER TABLE users ADD COLUMN temp_password text;
  END IF;
END $$;

-- Add foreign key constraint for auth_id
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_auth_id_fkey;
ALTER TABLE users ADD CONSTRAINT users_auth_id_fkey 
  FOREIGN KEY (auth_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Update teams foreign key to reference users.id instead of auth.users
ALTER TABLE teams DROP CONSTRAINT IF EXISTS teams_ceo_id_fkey;
ALTER TABLE teams ADD CONSTRAINT teams_ceo_id_fkey 
  FOREIGN KEY (ceo_id) REFERENCES users(id) ON DELETE CASCADE;

-- Drop old policies
DROP POLICY IF EXISTS "Users can view their own user record" ON users;
DROP POLICY IF EXISTS "Users can update their own user record" ON users;
DROP POLICY IF EXISTS "CEOs can view users in their team" ON users;

-- Create updated RLS policies for users table
CREATE POLICY "Users can view their own user record"
  ON users FOR SELECT
  TO authenticated
  USING (auth_id = auth.uid());

CREATE POLICY "Users can update their own user record"
  ON users FOR UPDATE
  TO authenticated
  USING (auth_id = auth.uid())
  WITH CHECK (auth_id = auth.uid());

CREATE POLICY "CEOs can view users in their team"
  ON users FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
    )
  );

CREATE POLICY "System can insert new users during signup"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth_id = auth.uid() OR true);

-- Update teams policies
DROP POLICY IF EXISTS "CEOs can view their own team" ON teams;
DROP POLICY IF EXISTS "Team members can view their team" ON teams;
DROP POLICY IF EXISTS "CEOs can update their own team" ON teams;
DROP POLICY IF EXISTS "CEOs can insert their own team" ON teams;

CREATE POLICY "CEOs can view their own team"
  ON teams FOR SELECT
  TO authenticated
  USING (
    ceo_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
  );

CREATE POLICY "Team members can view their team"
  ON teams FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
    )
  );

CREATE POLICY "CEOs can update their own team"
  ON teams FOR UPDATE
  TO authenticated
  USING (
    ceo_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
  )
  WITH CHECK (
    ceo_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
  );

CREATE POLICY "CEOs can insert their own team"
  ON teams FOR INSERT
  TO authenticated
  WITH CHECK (
    ceo_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
  );

-- Update clients policies  
DROP POLICY IF EXISTS "Team members can view their team's clients" ON clients;
DROP POLICY IF EXISTS "Team members can insert clients for their team" ON clients;
DROP POLICY IF EXISTS "Team members can update their team's clients" ON clients;
DROP POLICY IF EXISTS "Team members can delete their team's clients" ON clients;

CREATE POLICY "Team members can view their team's clients"
  ON clients FOR SELECT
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

CREATE POLICY "Team members can insert clients for their team"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id IN (
        SELECT id FROM users WHERE auth_id = auth.uid()
      )
    )
  );

CREATE POLICY "Team members can update their team's clients"
  ON clients FOR UPDATE
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id IN (
        SELECT id FROM users WHERE auth_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id IN (
        SELECT id FROM users WHERE auth_id = auth.uid()
      )
    )
  );

CREATE POLICY "Team members can delete their team's clients"
  ON clients FOR DELETE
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

-- Update scrapes policies
DROP POLICY IF EXISTS "Team members can view their team's scrapes" ON scrapes;
DROP POLICY IF EXISTS "Team members can insert scrapes for their team" ON scrapes;
DROP POLICY IF EXISTS "Team members can update their team's scrapes" ON scrapes;

CREATE POLICY "Team members can view their team's scrapes"
  ON scrapes FOR SELECT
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

CREATE POLICY "Team members can insert scrapes for their team"
  ON scrapes FOR INSERT
  TO authenticated
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id IN (
        SELECT id FROM users WHERE auth_id = auth.uid()
      )
    )
  );

CREATE POLICY "Team members can update their team's scrapes"
  ON scrapes FOR UPDATE
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id IN (
        SELECT id FROM users WHERE auth_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM users WHERE auth_id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id IN (
        SELECT id FROM users WHERE auth_id = auth.uid()
      )
    )
  );

-- Update candidates policies
DROP POLICY IF EXISTS "Team members can view candidates from their team's scrapes" ON candidates;
DROP POLICY IF EXISTS "Team members can update candidates from their team's scrapes" ON candidates;

CREATE POLICY "Team members can view candidates from their team's scrapes"
  ON candidates FOR SELECT
  TO authenticated
  USING (
    scrape_id IN (
      SELECT id FROM scrapes WHERE team_id IN (
        SELECT team_id FROM users WHERE auth_id = auth.uid()
        UNION
        SELECT id FROM teams WHERE ceo_id IN (
          SELECT id FROM users WHERE auth_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Team members can update candidates from their team's scrapes"
  ON candidates FOR UPDATE
  TO authenticated
  USING (
    scrape_id IN (
      SELECT id FROM scrapes WHERE team_id IN (
        SELECT team_id FROM users WHERE auth_id = auth.uid()
        UNION
        SELECT id FROM teams WHERE ceo_id IN (
          SELECT id FROM users WHERE auth_id = auth.uid()
        )
      )
    )
  )
  WITH CHECK (
    scrape_id IN (
      SELECT id FROM scrapes WHERE team_id IN (
        SELECT team_id FROM users WHERE auth_id = auth.uid()
        UNION
        SELECT id FROM teams WHERE ceo_id IN (
          SELECT id FROM users WHERE auth_id = auth.uid()
        )
      )
    )
  );

-- Update usage policies
DROP POLICY IF EXISTS "Team members can view their team's usage" ON usage;

CREATE POLICY "Team members can view their team's usage"
  ON usage FOR SELECT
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

-- Create index on auth_id for performance
CREATE INDEX IF NOT EXISTS idx_users_auth_id ON users(auth_id);