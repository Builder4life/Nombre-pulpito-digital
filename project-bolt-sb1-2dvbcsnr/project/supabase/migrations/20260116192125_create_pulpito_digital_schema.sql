/*
  # Púlpito Digital Database Schema

  1. New Tables
    - `profiles`
      - `id` (uuid, primary key, references auth.users)
      - `name` (text) - Nombre del pastor
      - `plan` (text) - Plan actual: 'free', 'pastor'
      - `sermons_this_month` (int) - Contador de sermones del mes
      - `created_at` (timestamp) - Fecha de creación
    
    - `sermons`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `title` (text) - Título del sermón
      - `theme` (text) - Tema o texto bíblico
      - `content` (jsonb) - Contenido estructurado del sermón
      - `created_at` (timestamp) - Fecha de creación
    
    - `generated_content`
      - `id` (uuid, primary key)
      - `sermon_id` (uuid, references sermons)
      - `user_id` (uuid, references profiles)
      - `content_type` (text) - Tipo: 'post', 'reel', 'carousel'
      - `content` (text) - Contenido generado
      - `created_at` (timestamp) - Fecha de creación

  2. Security
    - Enable RLS on all tables
    - Users can only access their own data
    - Policies for SELECT, INSERT, UPDATE, DELETE operations
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  plan text NOT NULL DEFAULT 'free',
  sermons_this_month int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create sermons table
CREATE TABLE IF NOT EXISTS sermons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  theme text NOT NULL DEFAULT '',
  content jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create generated_content table
CREATE TABLE IF NOT EXISTS generated_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sermon_id uuid REFERENCES sermons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content_type text NOT NULL,
  content text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE sermons ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_content ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Sermons policies
CREATE POLICY "Users can view own sermons"
  ON sermons FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sermons"
  ON sermons FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sermons"
  ON sermons FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own sermons"
  ON sermons FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Generated content policies
CREATE POLICY "Users can view own generated content"
  ON generated_content FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own generated content"
  ON generated_content FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own generated content"
  ON generated_content FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS sermons_user_id_idx ON sermons(user_id);
CREATE INDEX IF NOT EXISTS sermons_created_at_idx ON sermons(created_at DESC);
CREATE INDEX IF NOT EXISTS generated_content_sermon_id_idx ON generated_content(sermon_id);
CREATE INDEX IF NOT EXISTS generated_content_user_id_idx ON generated_content(user_id);