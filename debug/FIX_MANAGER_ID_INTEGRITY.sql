-- ============================================================================
-- COMPREHENSIVE FIX: Manager ID Data Integrity
-- ============================================================================
-- Root Cause: manager_name is set from BigQuery, but manager_id lookup fails
-- This happens when:
-- 1. The manager's email in BigQuery doesn't exactly match their profile email
-- 2. The manager hasn't logged in yet (profile doesn't exist)
-- 3. There are case sensitivity issues
--
-- Result: Geoff has manager_name = "Brianna..." but manager_id = NULL
-- So the role detection sees Brianna has 0 reports (looks at manager_id only)
-- ============================================================================

-- STEP 1: Find all broken manager relationships
-- (manager_name is set but manager_id is NULL)
WITH broken_relationships AS (
    SELECT 
        id,
        email,
        name,
        manager_name,
        manager_id
    FROM user_profiles
    WHERE manager_name IS NOT NULL 
      AND manager_id IS NULL
)
SELECT 
    'STEP 1: Found broken manager relationships' as step,
    COUNT(*) as broken_count,
    STRING_AGG(email, ', ') as affected_users
FROM broken_relationships;

-- STEP 2: Try to fix them by looking up manager by name
-- This is a fuzzy match - will find managers even if email doesn't match exactly
UPDATE user_profiles reports
SET 
    manager_id = managers.id,
    updated_at = NOW()
FROM user_profiles managers
WHERE reports.manager_name IS NOT NULL
  AND reports.manager_id IS NULL
  AND (
      -- Try exact name match first
      managers.name = reports.manager_name
      -- Or try if manager name contains the profile name
      OR reports.manager_name LIKE '%' || managers.name || '%'
      OR managers.name LIKE '%' || reports.manager_name || '%'
      -- Or try email match from BigQuery
      OR EXISTS (
          SELECT 1 FROM remote_employee_data bq
          WHERE bq.email = reports.email
          AND (
              managers.email = bq.manager_email
              OR LOWER(managers.email) = LOWER(bq.manager_email)
          )
      )
  )
  AND managers.id != reports.id;  -- Don't make someone their own manager

-- STEP 3: Show what was fixed
SELECT 
    'STEP 3: Fixed relationships' as step,
    reports.email as employee_email,
    reports.name as employee_name,
    reports.manager_name as manager_name_from_bigquery,
    managers.name as actual_manager_name,
    managers.email as actual_manager_email,
    '✅ manager_id now set correctly' as status
FROM user_profiles reports
JOIN user_profiles managers ON reports.manager_id = managers.id
WHERE reports.manager_name IS NOT NULL
  AND reports.updated_at > NOW() - INTERVAL '1 minute';

-- STEP 4: Run the manager role update
SELECT 
    'STEP 4: Updating manager roles' as step,
    email,
    old_role,
    new_role,
    direct_reports_count
FROM update_all_manager_roles();

-- STEP 5: Verify Brianna specifically
SELECT 
    'STEP 5: Brianna verification' as step,
    brianna.name,
    brianna.email,
    brianna.role,
    COUNT(reports.id) as direct_reports_count,
    STRING_AGG(reports.name, ', ' ORDER BY reports.name) as report_names,
    CASE 
        WHEN brianna.role = 'manager' AND COUNT(reports.id) > 0 THEN '✅ SUCCESS - Correctly set as manager'
        WHEN brianna.role = 'team_member' AND COUNT(reports.id) > 0 THEN '❌ FAILED - Still not manager'
        ELSE brianna.role
    END as status
FROM user_profiles brianna
LEFT JOIN user_profiles reports ON reports.manager_id = brianna.id
WHERE brianna.name LIKE '%Brianna%' OR brianna.email LIKE '%brianna%'
GROUP BY brianna.id, brianna.name, brianna.email, brianna.role;

-- STEP 6: Show any remaining broken relationships
SELECT 
    'STEP 6: Remaining issues (if any)' as step,
    COUNT(*) as still_broken,
    STRING_AGG(email || ' (manager: ' || manager_name || ')', ', ') as details
FROM user_profiles
WHERE manager_name IS NOT NULL 
  AND manager_id IS NULL;
