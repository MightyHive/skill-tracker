-- ============================================================================
-- MIGRATION 006: Allow all authenticated users to view all profiles
-- ============================================================================
-- Fix for Find People page - everyone should be able to see all users
-- Previous policy was too restrictive (only self, admins, and managers)
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Drop the old restrictive SELECT policy
DROP POLICY IF EXISTS "user_profiles_select" ON user_profiles;

-- Create new policy: All authenticated users can SELECT all profiles
CREATE POLICY "user_profiles_select" ON user_profiles
FOR SELECT USING (
  auth.role() = 'authenticated'
);

-- Note: UPDATE/DELETE policies remain restrictive (only self or admin)
-- This ensures anyone can VIEW profiles, but only authorized users can modify them

-- Verify
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd,
  pg_get_expr(qual, 'user_profiles'::regclass) as using_clause
FROM pg_policies
WHERE tablename = 'user_profiles'
AND policyname = 'user_profiles_select';

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ user_profiles SELECT policy updated';
  RAISE NOTICE 'All authenticated users can now view all profiles';
  RAISE NOTICE 'Find People page will now show everyone';
END $$;
