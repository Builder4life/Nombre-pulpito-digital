/*
  # Add Trial Tracking Columns for "Try Everything Once" Pricing Model

  1. Changes to profiles table
    - Add trial_exegesis_used (boolean) - Tracks if user has used their one-time Exegeta trial
    - Add trial_series_used (boolean) - Tracks if user has used their one-time Series trial
    - Add trial_phrases_used (boolean) - Tracks if user has used their one-time Frases trial
    - Add trial_plantillas_used (boolean) - Tracks if user has used their one-time Plantillas trial
    - Add last_monthly_reset (timestamp) - Tracks when monthly counters were last reset

  2. Purpose
    - Enable "Try Everything Once" free plan model
    - Free users get 3 monthly predicaciones and 3 monthly contenidos
    - Free users get one-time trials of: Exegeta, Series, Frases, Plantillas
    - Pastor plan ($14.99/month) gets unlimited access to everything

  3. Notes
    - Trial columns default to false (trial not yet used)
    - last_monthly_reset helps track when to reset monthly counters
    - Admin users (is_admin = true) bypass all limits
*/

-- Add trial tracking columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'trial_exegesis_used'
  ) THEN
    ALTER TABLE profiles ADD COLUMN trial_exegesis_used BOOLEAN DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'trial_series_used'
  ) THEN
    ALTER TABLE profiles ADD COLUMN trial_series_used BOOLEAN DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'trial_phrases_used'
  ) THEN
    ALTER TABLE profiles ADD COLUMN trial_phrases_used BOOLEAN DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'trial_plantillas_used'
  ) THEN
    ALTER TABLE profiles ADD COLUMN trial_plantillas_used BOOLEAN DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'last_monthly_reset'
  ) THEN
    ALTER TABLE profiles ADD COLUMN last_monthly_reset TIMESTAMP DEFAULT NOW();
  END IF;
END $$;