-- ============================================================================
-- SIMPLIFIED FIX: Manager ID Data Integrity (No BigQuery in UPDATE)
-- ============================================================================
-- This version fixes broken manager relationships without querying BigQuery
-- in the UPDATE statement (which causes type errors)
-- ============================================================================

-- STEP 1: Find all broken manager relationships
SELECT 
    'STEP 1: Broken manager relationships' as step,
    COUNT(*) as broken_count
FROM user_profiles
WHERE manager_name IS NOT NULL 
  AND manager_id IS NULL;

-- Show details
SELECT 
    id,
    email,
    name,
    manager_name,
    'Has manager_name but manager_id is NULL' as issue
FROM user_profiles
WHERE manager_name IS NOT NULL 
  AND manager_id IS NULL
LIMIT 10;

-- STEP 2: Fix them by matching manager_name to existing profiles
-- Simple fuzzy match without BigQuery
UPDATE user_profiles reports
SET 
    manager_id = (
        SELECT managers.id
        FROM user_profiles managers
        WHERE (
            -- Exact name match
            managers.name = reports.manager_name
            -- Or fuzzy match
            OR reports.manager_name LIKE '%' || managers.name || '%'
            OR managers.name LIKE '%' || reports.manager_name || '%'
        )
        AND managers.id != reports.id
        LIMIT 1
    ),
    updated_at = NOW()
WHERE reports.manager_name IS NOT NULL
  AND reports.manager_id IS NULL
  AND EXISTS (
      SELECT 1
      FROM user_profiles managers
      WHERE (
          managers.name = reports.manager_name
          OR reports.manager_name LIKE '%' || managers.name || '%'
          OR managers.name LIKE '%' || reports.manager_name || '%'
      )
      AND managers.id != reports.id
  );

-- STEP 3: Show what was fixed
SELECT 
    'STEP 3: Recently fixed relationships' as step,
    reports.email as employee_email,
    reports.name as employee_name,
    reports.manager_name as manager_name_from_data,
    managers.name as actual_manager_name,
    managers.email as actual_manager_email
FROM user_profiles reports
JOIN user_profiles managers ON reports.manager_id = managers.id
WHERE reports.manager_name IS NOT NULL
  AND reports.updated_at > NOW() - INTERVAL '5 minutes'
ORDER BY reports.updated_at DESC;

-- STEP 4: Run the manager role update
SELECT 
    'STEP 4: Updating manager roles' as step;

SELECT 
    email,
    old_role,
    new_role,
    direct_reports_count
FROM update_all_manager_roles()
ORDER BY new_role DESC, email;

-- STEP 5: Verify Brianna specifically
SELECT 
    'STEP 5: Brianna verification' as step;

SELECT 
    brianna.name,
    brianna.email,
    brianna.role,
    COUNT(reports.id) as direct_reports_count,
    STRING_AGG(reports.name, ', ' ORDER BY reports.name) as report_names,
    CASE 
        WHEN brianna.role = 'manager' AND COUNT(reports.id) > 0 THEN '✅ SUCCESS - Correctly set as manager'
        WHEN brianna.role = 'team_member' AND COUNT(reports.id) > 0 THEN '❌ STILL BROKEN - Has reports but not manager'
        WHEN brianna.role = 'admin' THEN '✅ Admin'
        ELSE 'Team member (no reports)'
    END as status
FROM user_profiles brianna
LEFT JOIN user_profiles reports ON reports.manager_id = brianna.id
WHERE brianna.name LIKE '%Brianna%' OR brianna.email LIKE '%brianna%'
GROUP BY brianna.id, brianna.name, brianna.email, brianna.role;

-- STEP 6: Check Geoff specifically
SELECT 
    'STEP 6: Geoff verification' as step;

SELECT 
    geoff.name as employee_name,
    geoff.email as employee_email,
    geoff.manager_name,
    geoff.manager_id,
    mgr.name as actual_manager_name,
    mgr.email as actual_manager_email,
    CASE 
        WHEN geoff.manager_id IS NOT NULL AND mgr.name LIKE '%Brianna%' THEN '✅ Correctly reports to Brianna'
        WHEN geoff.manager_id IS NOT NULL THEN '⚠️ Reports to: ' || mgr.name
        ELSE '❌ manager_id is still NULL'
    END as status
FROM user_profiles geoff
LEFT JOIN user_profiles mgr ON geoff.manager_id = mgr.id
WHERE geoff.name LIKE '%Geoff%' OR geoff.email LIKE '%geoff%';

-- STEP 7: Show remaining broken relationships
SELECT 
    'STEP 7: Remaining issues' as step,
    COUNT(*) as still_broken_count
FROM user_profiles
WHERE manager_name IS NOT NULL 
  AND manager_id IS NULL;

-- Show details if any remain
SELECT 
    email,
    name,
    manager_name,
    'Could not find matching profile for this manager' as issue
FROM user_profiles
WHERE manager_name IS NOT NULL 
  AND manager_id IS NULL
LIMIT 5;
