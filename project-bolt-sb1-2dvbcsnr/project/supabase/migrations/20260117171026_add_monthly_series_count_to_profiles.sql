/*
  # Add Monthly Series Count to Profiles

  1. Changes
    - Add `monthly_series_count` column to `profiles` table
      - Tracks the number of series generated per month
      - Resets monthly along with other counters
      - Enforces usage limits for free plan users
  
  2. Security
    - No RLS changes needed (uses existing policies)
*/

-- Add monthly_series_count column to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'monthly_series_count'
  ) THEN
    ALTER TABLE profiles ADD COLUMN monthly_series_count integer DEFAULT 0 NOT NULL;
  END IF;
END $$;