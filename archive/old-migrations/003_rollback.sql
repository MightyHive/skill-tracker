-- Rollback for Migration 003: Fix RLS Circular Dependency
-- WARNING: Only run this if you need to revert migration 003
-- This will restore the original RLS policies that had circular dependency issues

-- Step 1: Drop the helper function
DROP FUNCTION IF EXISTS public.get_user_role(TEXT);

-- Step 2: Recreate original RLS policies with circular dependency
-- (These are the BROKEN policies that caused login issues)

-- user_profiles policies
DROP POLICY IF EXISTS "Profiles readable by self or admins" ON user_profiles;
CREATE POLICY "Profiles readable by self or admins" ON user_profiles
FOR SELECT USING (
  id = auth.uid()::TEXT 
  OR EXISTS (
    -- CIRCULAR DEPENDENCY: This queries user_profiles while checking user_profiles policy
    SELECT 1 FROM user_profiles up WHERE up.id = auth.uid()::TEXT AND up.role = 'admin'
  )
  OR EXISTS (
    SELECT 1 FROM get_all_reports(auth.uid()::TEXT) r WHERE r.user_id = user_profiles.id
  )
);

DROP POLICY IF EXISTS "Profiles updatable by self or admins" ON user_profiles;
CREATE POLICY "Profiles updatable by self or admins" ON user_profiles
FOR UPDATE USING (
  id = auth.uid()::TEXT 
  OR EXISTS (
    SELECT 1 FROM user_profiles up WHERE up.id = auth.uid()::TEXT AND up.role = 'admin'
  )
);

-- skill_catalog policies
DROP POLICY IF EXISTS "Skills writable by admins" ON skill_catalog;
CREATE POLICY "Skills writable by admins" ON skill_catalog
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_profiles WHERE id = auth.uid()::TEXT AND role = 'admin'
  )
);

-- user_skills policies
DROP POLICY IF EXISTS "User skills readable by owner or admins" ON user_skills;
CREATE POLICY "User skills readable by owner or admins" ON user_skills
FOR SELECT USING (
  user_id = auth.uid()::TEXT 
  OR EXISTS (
    SELECT 1 FROM user_profiles WHERE id = auth.uid()::TEXT AND role = 'admin'
  )
  OR EXISTS (
    SELECT 1 FROM get_all_reports(auth.uid()::TEXT) r WHERE r.user_id = user_skills.user_id
  )
);

-- user_certifications policies
DROP POLICY IF EXISTS "Certs readable by owner or admins" ON user_certifications;
CREATE POLICY "Certs readable by owner or admins" ON user_certifications
FOR SELECT USING (
  user_id = auth.uid()::TEXT 
  OR EXISTS (
    SELECT 1 FROM user_profiles WHERE id = auth.uid()::TEXT AND role IN ('admin', 'manager')
  )
);

-- Note: After running this rollback, you will experience:
-- - Login redirect loops
-- - 500 errors when loading profiles
-- - Database query failures due to RLS circular dependency
-- 
-- To fix: Re-run migration 003_fix_rls_circular_dependency.sql
