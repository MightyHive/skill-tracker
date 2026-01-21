
-- Update get_all_reports to be SECURITY DEFINER to avoid infinite recursion with RLS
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
