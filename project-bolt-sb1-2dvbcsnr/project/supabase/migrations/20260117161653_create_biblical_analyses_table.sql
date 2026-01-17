/*
  # Biblical Analyses System

  ## Overview
  This migration creates the biblical analyses system for the Exegeta Biblico feature,
  allowing pastors to generate and store deep theological analyses of Bible passages
  from a New Covenant perspective.

  ## New Tables
  
  ### biblical_analyses
  Stores complete biblical exegesis analyses generated for users
  - id (uuid, primary key) - Unique identifier for each analysis
  - user_id (uuid, foreign key) - References auth.users, owner of the analysis
  - bible_reference (text) - The scripture reference analyzed (e.g., Efesios 2:8-9)
  - full_analysis (jsonb) - Complete structured analysis with all 9 sections
  - is_favorite (boolean) - Whether user has marked this as favorite
  - created_at (timestamptz) - When the analysis was generated
  
  ## Changes to Existing Tables
  
  ### profiles
  - Add monthly_exegesis_count (integer) - Tracks exegesis generations this month

  ## Security
  - Enable RLS on biblical_analyses table
  - Add policy for authenticated users to read their own analyses
  - Add policy for authenticated users to insert their own analyses
  - Add policy for authenticated users to update their own analyses (for favorites)
  - Add policy for authenticated users to delete their own analyses

  ## Indexes
  - Index on (user_id, created_at DESC) for efficient history queries
  - Index on (user_id, is_favorite) for filtering favorites
*/

-- Create biblical_analyses table
CREATE TABLE IF NOT EXISTS biblical_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bible_reference text NOT NULL,
  full_analysis jsonb NOT NULL,
  is_favorite boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Add monthly_exegesis_count to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'monthly_exegesis_count'
  ) THEN
    ALTER TABLE profiles ADD COLUMN monthly_exegesis_count integer DEFAULT 0;
  END IF;
END $$;

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_biblical_analyses_user_created 
  ON biblical_analyses(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_biblical_analyses_favorites 
  ON biblical_analyses(user_id, is_favorite) 
  WHERE is_favorite = true;

-- Enable RLS
ALTER TABLE biblical_analyses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for biblical_analyses

-- Users can read their own analyses
CREATE POLICY "Users can read own analyses"
  ON biblical_analyses
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert their own analyses
CREATE POLICY "Users can insert own analyses"
  ON biblical_analyses
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own analyses (for favoriting)
CREATE POLICY "Users can update own analyses"
  ON biblical_analyses
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own analyses
CREATE POLICY "Users can delete own analyses"
  ON biblical_analyses
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);