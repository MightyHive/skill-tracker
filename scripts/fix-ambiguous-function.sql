
-- Drop ambiguous functions with Cascade to remove dependent policies
DROP FUNCTION IF EXISTS get_all_reports(text) CASCADE;
DROP FUNCTION IF EXISTS get_all_reports(uuid) CASCADE;

-- Re-create the function cleanly with ID logic
CREATE OR REPLACE FUNCTION get_all_reports(manager_user_id TEXT)
RETURNS TABLE (user_id TEXT, level INTEGER) AS $$
  WITH RECURSIVE reports AS (
    -- Base case: direct reports
    SELECT id::text as user_id, 1 as level
    FROM user_profiles
    WHERE manager_id = manager_user_id::uuid
    
    UNION ALL
    
    -- Recursive case: reports of reports
    SELECT up.id::text, r.level + 1
    FROM user_profiles up
    INNER JOIN reports r ON up.manager_id = r.user_id::uuid
  )
  SELECT * FROM reports;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Ensure get_user_role exists as well
CREATE OR REPLACE FUNCTION public.get_user_role(user_id TEXT) 
RETURNS TEXT AS $$
  SELECT role FROM public.user_profiles WHERE id = user_id::uuid;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;


-- Re-create the dropped policies
-- 1. user_profiles policy
DROP POLICY IF EXISTS "Profiles readable by self or admins" ON user_profiles;
CREATE POLICY "Profiles readable by self or admins" ON user_profiles
FOR SELECT USING (
  -- Cast column to text to safely handle both UUID and TEXT column types
  id::text = auth.uid()::text
  OR public.get_user_role(auth.uid()::text) = 'admin'
  OR EXISTS (
    -- Managers can see their downline
    -- Compare strict TEXT to TEXT to avoid type mismatch
    SELECT 1 FROM get_all_reports(auth.uid()::text) r WHERE r.user_id = user_profiles.id::text
  )
);

-- 2. user_skills policy
DROP POLICY IF EXISTS "User skills readable by owner or admins" ON user_skills;
CREATE POLICY "User skills readable by owner or admins" ON user_skills
FOR SELECT USING (
  -- Cast column to text to safely handle both UUID and TEXT column types
  user_id::text = auth.uid()::text
  OR public.get_user_role(auth.uid()::text) = 'admin'
  OR EXISTS (
    -- Managers can see skills of their downline
    SELECT 1 FROM get_all_reports(auth.uid()::text) r WHERE r.user_id = user_skills.user_id::text
  )
);
