-- ============================================================================
-- Migration 015: Fix Find People Access and Restore RLS Policies
-- ============================================================================
-- This migration ensures that all authenticated users can view all profiles
-- and skills, which is required for the "Find People" page to function.
--
-- It also restores any policies that might have been accidentally dropped
-- during recent function refactoring (due to CASCADE).
-- ============================================================================

-- 1. Restore/Fix user_profiles policies
DROP POLICY IF EXISTS "user_profiles_select" ON user_profiles;
CREATE POLICY "user_profiles_select" ON user_profiles
FOR SELECT USING (
  auth.role() = 'authenticated'
);

-- Ensure users can still update their own profile and admins can update all
DROP POLICY IF EXISTS "user_profiles_update" ON user_profiles;
CREATE POLICY "user_profiles_update" ON user_profiles
FOR UPDATE USING (
  auth.uid() = id  -- Own profile
  OR public.is_admin(auth.uid())  -- Admins update all
);

-- 2. Restore/Fix user_skills policies
-- Everyone should be able to see everyone's skills for "Find People" to work
DROP POLICY IF EXISTS "user_skills_select" ON user_skills;
CREATE POLICY "user_skills_select" ON user_skills
FOR SELECT USING (
  auth.role() = 'authenticated'
);

-- Standard update policies
DROP POLICY IF EXISTS "user_skills_update" ON user_skills;
CREATE POLICY "user_skills_update" ON user_skills
FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_skills_delete" ON user_skills;
CREATE POLICY "user_skills_delete" ON user_skills
FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_skills_insert" ON user_skills;
CREATE POLICY "user_skills_insert" ON user_skills
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 3. Restore skill_catalog policies
DROP POLICY IF EXISTS "skill_catalog_select" ON skill_catalog;
CREATE POLICY "skill_catalog_select" ON skill_catalog
FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "skill_catalog_write" ON skill_catalog;
CREATE POLICY "skill_catalog_write" ON skill_catalog
FOR ALL USING (public.is_admin(auth.uid()));

-- 4. Restore user_certifications policies
DROP POLICY IF EXISTS "user_certifications_select" ON user_certifications;
CREATE POLICY "user_certifications_select" ON user_certifications
FOR SELECT USING (
  auth.role() = 'authenticated'
);

DROP POLICY IF EXISTS "user_certifications_insert" ON user_certifications;
CREATE POLICY "user_certifications_insert" ON user_certifications
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 5. Grant necessary permissions again to be sure
GRANT SELECT ON public.user_profiles TO authenticated;
GRANT SELECT ON public.user_skills TO authenticated;
GRANT SELECT ON public.skill_catalog TO authenticated;
GRANT SELECT ON public.user_certifications TO authenticated;

-- Success message
SELECT 'Migration 015 completed: Find People access restored and RLS policies secured!' AS status;
