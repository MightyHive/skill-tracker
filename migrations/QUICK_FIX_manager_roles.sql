-- Quick fix: Update all users who have direct reports to have 'manager' role
-- Run this in Supabase SQL Editor

UPDATE user_profiles
SET role = 'manager'
WHERE role != 'admin'  -- Don't change admins
  AND id IN (
    SELECT DISTINCT manager_id
    FROM user_profiles
    WHERE manager_id IS NOT NULL
  );

-- Verify the changes
SELECT 
  up.name,
  up.email,
  up.role,
  COUNT(reports.id) as direct_reports
FROM user_profiles up
LEFT JOIN user_profiles reports ON reports.manager_id = up.id
WHERE up.id IN (
  SELECT DISTINCT manager_id
  FROM user_profiles
  WHERE manager_id IS NOT NULL
)
GROUP BY up.id, up.name, up.email, up.role
ORDER BY direct_reports DESC;
