/*
  # Remove 'Iglesia' Plan from System

  1. Changes
    - Update any existing 'iglesia' plan users to 'pastor' plan
    - Add CHECK constraint to plan column to only allow 'free' or 'pastor'
    - Remove 'iglesia' as a valid plan option
  
  2. Notes
    - This simplifies the pricing model to only 2 tiers
    - Existing Iglesia plan users are upgraded to Pastor plan
*/

-- Update any existing 'iglesia' plan users to 'pastor'
UPDATE profiles 
SET plan = 'pastor' 
WHERE plan = 'iglesia';

-- Add CHECK constraint to ensure only 'free' or 'pastor' plans are allowed
DO $$
BEGIN
  -- Drop the constraint if it exists
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_plan_check'
  ) THEN
    ALTER TABLE profiles DROP CONSTRAINT profiles_plan_check;
  END IF;
  
  -- Add the new constraint
  ALTER TABLE profiles ADD CONSTRAINT profiles_plan_check 
    CHECK (plan IN ('free', 'pastor'));
END $$;