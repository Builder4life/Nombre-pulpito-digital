/*
  # Add Admin Role to Profiles

  1. Changes
    - Add `is_admin` boolean column to profiles table
    - Default value: false
    - This allows testing and development access to all features
  
  2. Security
    - Only authenticated users can view their own is_admin status
    - Only service role can update is_admin status (manual database operation)
  
  3. Usage
    - To set an account as admin, run:
      UPDATE profiles SET is_admin = true WHERE email = 'your-email@example.com';
*/

-- Add is_admin column to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_admin boolean DEFAULT false NOT NULL;
  END IF;
END $$;

-- Create index for faster admin checks
CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON profiles(is_admin) WHERE is_admin = true;

-- Update RLS policies to allow users to read their own is_admin status
-- (Users can already read their own profiles, so this is already covered by existing policies)