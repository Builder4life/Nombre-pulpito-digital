/*
  # Fix RLS Performance and Security Issues

  1. RLS Policy Optimization
    - Replace `auth.uid()` with `(select auth.uid())` in all policies
    - This prevents re-evaluation for each row, improving query performance at scale
    - Affects all policies on: profiles, sermons, generated_content tables

  2. Index Cleanup
    - Remove unused index `sermons_created_at_idx`
    - Keep only actively used indexes to reduce database overhead

  3. Changes Applied
    - Drop all existing RLS policies
    - Recreate policies with optimized auth.uid() calls
    - Drop unused created_at index on sermons table
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view own sermons" ON sermons;
DROP POLICY IF EXISTS "Users can insert own sermons" ON sermons;
DROP POLICY IF EXISTS "Users can update own sermons" ON sermons;
DROP POLICY IF EXISTS "Users can delete own sermons" ON sermons;
DROP POLICY IF EXISTS "Users can view own generated content" ON generated_content;
DROP POLICY IF EXISTS "Users can insert own generated content" ON generated_content;
DROP POLICY IF EXISTS "Users can delete own generated content" ON generated_content;

-- Recreate profiles policies with optimized auth.uid()
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- Recreate sermons policies with optimized auth.uid()
CREATE POLICY "Users can view own sermons"
  ON sermons FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own sermons"
  ON sermons FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own sermons"
  ON sermons FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own sermons"
  ON sermons FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Recreate generated_content policies with optimized auth.uid()
CREATE POLICY "Users can view own generated content"
  ON generated_content FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own generated content"
  ON generated_content FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own generated content"
  ON generated_content FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Drop unused index
DROP INDEX IF EXISTS sermons_created_at_idx;