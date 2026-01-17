/*
  # Create Sermon Calendar Table

  1. New Tables
    - `sermon_calendar`
      - `id` (uuid, primary key) - Unique identifier
      - `user_id` (uuid, foreign key) - References profiles table
      - `sermon_id` (uuid, foreign key, nullable) - Optional link to existing sermon
      - `scheduled_date` (date) - Date when sermon is scheduled
      - `title` (text) - Sermon title
      - `bible_text` (text) - Main Bible passage
      - `service_type` (text) - Type of service (Domingo AM, Domingo PM, etc.)
      - `notes` (text) - Optional notes
      - `status` (text) - Status: 'scheduled', 'ready', 'completed'
      - `created_at` (timestamp) - Creation timestamp
      - `updated_at` (timestamp) - Last update timestamp

  2. Security
    - Enable RLS on `sermon_calendar` table
    - Add policies for SELECT, INSERT, UPDATE, DELETE operations
    - Users can only access their own calendar entries

  3. Indexes
    - Index on user_id for fast user queries
    - Index on scheduled_date for date-based queries
*/

CREATE TABLE IF NOT EXISTS sermon_calendar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sermon_id uuid REFERENCES sermons(id) ON DELETE SET NULL,
  scheduled_date date NOT NULL,
  title text NOT NULL DEFAULT '',
  bible_text text NOT NULL DEFAULT '',
  service_type text NOT NULL DEFAULT 'Domingo AM',
  notes text DEFAULT '',
  status text NOT NULL DEFAULT 'scheduled',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sermon_calendar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own calendar entries"
  ON sermon_calendar FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own calendar entries"
  ON sermon_calendar FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own calendar entries"
  ON sermon_calendar FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own calendar entries"
  ON sermon_calendar FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS sermon_calendar_user_id_idx ON sermon_calendar(user_id);
CREATE INDEX IF NOT EXISTS sermon_calendar_scheduled_date_idx ON sermon_calendar(scheduled_date);
CREATE INDEX IF NOT EXISTS sermon_calendar_sermon_id_idx ON sermon_calendar(sermon_id);
