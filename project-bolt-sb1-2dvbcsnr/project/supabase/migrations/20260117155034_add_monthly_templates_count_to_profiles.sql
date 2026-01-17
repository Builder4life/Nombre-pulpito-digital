/*
  # Add monthly templates count to profiles

  1. Changes
    - Add `monthly_templates_count` column to `profiles` table
      - Tracks how many visual templates the user has generated this month
      - Defaults to 0
      - Used for enforcing monthly limits (1 for free users, unlimited for pastor users)
  
  2. Notes
    - This field should be reset monthly (can be done via a scheduled function or client-side logic)
    - Free users are limited to 1 template per month
    - Pastor plan users have unlimited templates
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'monthly_templates_count'
  ) THEN
    ALTER TABLE profiles ADD COLUMN monthly_templates_count integer DEFAULT 0 NOT NULL;
  END IF;
END $$;