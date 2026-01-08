/*
  # Create Recruiting Platform Database Schema

  ## Overview
  This migration creates the complete database schema for the AI-powered recruiting automation platform.

  ## New Tables
  
  ### 1. `users`
  - `id` (uuid, primary key) - Unique user identifier
  - `email` (text, unique, not null) - User email address
  - `phone` (text, nullable) - User phone number
  - `website` (text, nullable) - User/company website
  - `role` (text, not null) - User role: 'ceo' or 'team'
  - `team_id` (uuid, nullable) - Reference to team (null for CEOs)
  - `created_at` (timestamptz) - Account creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 2. `teams`
  - `id` (uuid, primary key) - Unique team identifier
  - `ceo_id` (uuid, not null) - Reference to CEO user
  - `name` (text, not null) - Team/company name
  - `created_at` (timestamptz) - Team creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 3. `clients`
  - `id` (uuid, primary key) - Unique client identifier
  - `team_id` (uuid, not null) - Reference to owning team
  - `name` (text, not null) - Client company name
  - `website` (text, nullable) - Client website
  - `notes` (text, nullable) - Additional notes about client
  - `roles` (jsonb, default []) - Array of role objects
  - `created_at` (timestamptz) - Client creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 4. `scrapes`
  - `id` (uuid, primary key) - Unique scrape identifier
  - `team_id` (uuid, not null) - Reference to owning team
  - `client_id` (uuid, not null) - Reference to client
  - `role_id` (text, not null) - ID of role within client's roles array
  - `status` (text, not null) - Status: 'pending', 'running', 'completed', 'failed', 'paused'
  - `results_count` (integer, default 0) - Number of candidates found
  - `error_message` (text, nullable) - Error details if failed
  - `created_at` (timestamptz) - Scrape start timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  - `completed_at` (timestamptz, nullable) - Completion timestamp

  ### 5. `candidates`
  - `id` (uuid, primary key) - Unique candidate identifier
  - `scrape_id` (uuid, not null) - Reference to source scrape
  - `profile_data` (jsonb, not null) - Candidate profile information
  - `score` (integer, not null) - AI match score (0-100)
  - `status` (text, default 'pending') - Status: 'approved', 'declined', 'pending'
  - `notes` (text, nullable) - Notes about candidate
  - `created_at` (timestamptz) - Candidate discovery timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 6. `usage`
  - `id` (uuid, primary key) - Unique usage record identifier
  - `team_id` (uuid, not null) - Reference to team
  - `scrapes_count` (integer, default 0) - Number of scrapes in period
  - `month` (date, not null) - Month for this usage record (YYYY-MM-01)
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - Enable RLS on all tables
  - CEOs can access all data for their team
  - Team members can access all data for their team (via team_id)
  - Users can only access their own user record for updates

  ## Indexes
  - Foreign key indexes for performance
  - Status indexes for filtering
  - Date indexes for usage tracking
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  phone text,
  website text,
  role text NOT NULL CHECK (role IN ('ceo', 'team')),
  team_id uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create teams table
CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ceo_id uuid NOT NULL,
  name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  name text NOT NULL,
  website text,
  notes text,
  roles jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create scrapes table
CREATE TABLE IF NOT EXISTS scrapes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  client_id uuid NOT NULL,
  role_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'paused')),
  results_count integer DEFAULT 0,
  error_message text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

-- Create candidates table
CREATE TABLE IF NOT EXISTS candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scrape_id uuid NOT NULL,
  profile_data jsonb NOT NULL,
  score integer NOT NULL CHECK (score >= 0 AND score <= 100),
  status text DEFAULT 'pending' CHECK (status IN ('approved', 'declined', 'pending')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create usage table
CREATE TABLE IF NOT EXISTS usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  scrapes_count integer DEFAULT 0,
  month date NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(team_id, month)
);

-- Add foreign key constraints
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_team_id_fkey;
ALTER TABLE users ADD CONSTRAINT users_team_id_fkey 
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;

ALTER TABLE teams DROP CONSTRAINT IF EXISTS teams_ceo_id_fkey;
ALTER TABLE teams ADD CONSTRAINT teams_ceo_id_fkey 
  FOREIGN KEY (ceo_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_team_id_fkey;
ALTER TABLE clients ADD CONSTRAINT clients_team_id_fkey 
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;

ALTER TABLE scrapes DROP CONSTRAINT IF EXISTS scrapes_team_id_fkey;
ALTER TABLE scrapes ADD CONSTRAINT scrapes_team_id_fkey 
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;

ALTER TABLE scrapes DROP CONSTRAINT IF EXISTS scrapes_client_id_fkey;
ALTER TABLE scrapes ADD CONSTRAINT scrapes_client_id_fkey 
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;

ALTER TABLE candidates DROP CONSTRAINT IF EXISTS candidates_scrape_id_fkey;
ALTER TABLE candidates ADD CONSTRAINT candidates_scrape_id_fkey 
  FOREIGN KEY (scrape_id) REFERENCES scrapes(id) ON DELETE CASCADE;

ALTER TABLE usage DROP CONSTRAINT IF EXISTS usage_team_id_fkey;
ALTER TABLE usage ADD CONSTRAINT usage_team_id_fkey 
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_team_id ON users(team_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_teams_ceo_id ON teams(ceo_id);
CREATE INDEX IF NOT EXISTS idx_clients_team_id ON clients(team_id);
CREATE INDEX IF NOT EXISTS idx_scrapes_team_id ON scrapes(team_id);
CREATE INDEX IF NOT EXISTS idx_scrapes_client_id ON scrapes(client_id);
CREATE INDEX IF NOT EXISTS idx_scrapes_status ON scrapes(status);
CREATE INDEX IF NOT EXISTS idx_candidates_scrape_id ON candidates(scrape_id);
CREATE INDEX IF NOT EXISTS idx_candidates_status ON candidates(status);
CREATE INDEX IF NOT EXISTS idx_usage_team_id_month ON usage(team_id, month);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE scrapes ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view their own user record"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own user record"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "CEOs can view users in their team"
  ON users FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  );

-- RLS Policies for teams table
CREATE POLICY "CEOs can view their own team"
  ON teams FOR SELECT
  TO authenticated
  USING (ceo_id = auth.uid());

CREATE POLICY "Team members can view their team"
  ON teams FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "CEOs can update their own team"
  ON teams FOR UPDATE
  TO authenticated
  USING (ceo_id = auth.uid())
  WITH CHECK (ceo_id = auth.uid());

CREATE POLICY "CEOs can insert their own team"
  ON teams FOR INSERT
  TO authenticated
  WITH CHECK (ceo_id = auth.uid());

-- RLS Policies for clients table
CREATE POLICY "Team members can view their team's clients"
  ON clients FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  );

CREATE POLICY "Team members can insert clients for their team"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  );

CREATE POLICY "Team members can update their team's clients"
  ON clients FOR UPDATE
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  )
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  );

CREATE POLICY "Team members can delete their team's clients"
  ON clients FOR DELETE
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  );

-- RLS Policies for scrapes table
CREATE POLICY "Team members can view their team's scrapes"
  ON scrapes FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  );

CREATE POLICY "Team members can insert scrapes for their team"
  ON scrapes FOR INSERT
  TO authenticated
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  );

CREATE POLICY "Team members can update their team's scrapes"
  ON scrapes FOR UPDATE
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  )
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  );

-- RLS Policies for candidates table
CREATE POLICY "Team members can view candidates from their team's scrapes"
  ON candidates FOR SELECT
  TO authenticated
  USING (
    scrape_id IN (
      SELECT id FROM scrapes WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()
        UNION
        SELECT id FROM teams WHERE ceo_id = auth.uid()
      )
    )
  );

CREATE POLICY "Team members can update candidates from their team's scrapes"
  ON candidates FOR UPDATE
  TO authenticated
  USING (
    scrape_id IN (
      SELECT id FROM scrapes WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()
        UNION
        SELECT id FROM teams WHERE ceo_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    scrape_id IN (
      SELECT id FROM scrapes WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()
        UNION
        SELECT id FROM teams WHERE ceo_id = auth.uid()
      )
    )
  );

-- RLS Policies for usage table
CREATE POLICY "Team members can view their team's usage"
  ON usage FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()
      UNION
      SELECT id FROM teams WHERE ceo_id = auth.uid()
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_teams_updated_at ON teams;
CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON teams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_clients_updated_at ON clients;
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_scrapes_updated_at ON scrapes;
CREATE TRIGGER update_scrapes_updated_at BEFORE UPDATE ON scrapes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_candidates_updated_at ON candidates;
CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_usage_updated_at ON usage;
CREATE TRIGGER update_usage_updated_at BEFORE UPDATE ON usage
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();