/*
  # Add Phrases Generation Feature

  1. New Column
    - Add `monthly_phrases_count` to profiles table
      - Tracks how many phrase sets generated per month
      - Default: 0
      - Resets monthly for free users

  2. New Table: `generated_phrases`
    - `id` (uuid, primary key)
    - `user_id` (uuid, foreign key to auth.users)
    - `sermon_id` (uuid, foreign key to sermons)
    - `sermon_title` (text)
    - `phrases` (jsonb array)
    - `phrase_count` (integer)
    - `created_at` (timestamp)

  3. Security
    - Enable RLS on `generated_phrases` table
    - Add policy for users to read their own phrases
    - Add policy for users to insert their own phrases
*/

-- Add monthly_phrases_count to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'monthly_phrases_count'
  ) THEN
    ALTER TABLE profiles ADD COLUMN monthly_phrases_count integer DEFAULT 0;
  END IF;
END $$;

-- Create generated_phrases table
CREATE TABLE IF NOT EXISTS generated_phrases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sermon_id uuid REFERENCES sermons(id) ON DELETE CASCADE,
  sermon_title text DEFAULT '',
  phrases jsonb DEFAULT '[]'::jsonb,
  phrase_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE generated_phrases ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own phrases
CREATE POLICY "Users can view own phrases"
  ON generated_phrases
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own phrases
CREATE POLICY "Users can insert own phrases"
  ON generated_phrases
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete their own phrases
CREATE POLICY "Users can delete own phrases"
  ON generated_phrases
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS generated_phrases_user_id_idx ON generated_phrases(user_id);
CREATE INDEX IF NOT EXISTS generated_phrases_sermon_id_idx ON generated_phrases(sermon_id);