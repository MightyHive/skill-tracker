-- Fix for RLS circular dependency issue
-- This migration creates a helper function to check user roles without RLS
-- and updates all RLS policies to use it

-- Step 1: Create a helper function to get user role (bypasses RLS)
-- NOTE: Using public schema instead of auth schema due to SQL Editor permissions
CREATE OR REPLACE FUNCTION public.get_user_role(user_id TEXT) 
RETURNS TEXT AS $$
  SELECT role FROM public.user_profiles WHERE id = user_id;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Step 2: Update user_profiles RLS policies to use the helper function

-- Drop existing policies
DROP POLICY IF EXISTS "Profiles readable by self or admins" ON user_profiles;
DROP POLICY IF EXISTS "Profiles updatable by self or admins" ON user_profiles;
DROP POLICY IF EXISTS "Profiles insert self" ON user_profiles;

-- Recreate with fixed logic
CREATE POLICY "Profiles readable by self or admins" ON user_profiles
FOR SELECT USING (
  id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) = 'admin'
  OR EXISTS (
    -- Managers can see their downline
    SELECT 1 FROM get_all_reports(auth.uid()::TEXT) r WHERE r.user_id = user_profiles.id
  )
);

CREATE POLICY "Profiles updatable by self or admins" ON user_profiles
FOR UPDATE USING (
  id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) = 'admin'
);

CREATE POLICY "Profiles insert self" ON user_profiles
FOR INSERT WITH CHECK (id = auth.uid()::TEXT);

-- Step 3: Update skill_catalog policies
DROP POLICY IF EXISTS "Skills writable by admins" ON skill_catalog;
CREATE POLICY "Skills writable by admins" ON skill_catalog
FOR ALL USING (public.get_user_role(auth.uid()::TEXT) = 'admin');

-- Step 4: Update user_skills policies
DROP POLICY IF EXISTS "User skills readable by owner or admins" ON user_skills;
CREATE POLICY "User skills readable by owner or admins" ON user_skills
FOR SELECT USING (
  user_id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) = 'admin'
  OR EXISTS (
    -- Managers can see skills of their downline
    SELECT 1 FROM get_all_reports(auth.uid()::TEXT) r WHERE r.user_id = user_skills.user_id
  )
);

-- Step 5: Update user_certifications policies
DROP POLICY IF EXISTS "Certs readable by owner or admins" ON user_certifications;
CREATE POLICY "Certs readable by owner or admins" ON user_certifications
FOR SELECT USING (
  user_id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) IN ('admin', 'manager')
);

-- Verify the function works
SELECT public.get_user_role(auth.uid()::TEXT);
