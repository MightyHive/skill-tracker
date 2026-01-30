-- ============================================================================
-- DIRECT FIX: Make Brianna a Manager RIGHT NOW
-- ============================================================================
-- This script will:
-- 1. Check if Brianna has direct reports
-- 2. If yes, update her role to 'manager'
-- 3. Show the result
-- ============================================================================

-- Step 1: Show current state
SELECT 
    'BEFORE FIX' as status,
    up.name,
    up.email,
    up.role as current_role,
    COUNT(reports.id) as direct_reports,
    STRING_AGG(reports.name, ', ') as report_names
FROM user_profiles up
LEFT JOIN user_profiles reports ON reports.manager_id = up.id
WHERE up.name ILIKE '%brianna%' OR up.email ILIKE '%brianna%'
GROUP BY up.id, up.name, up.email, up.role;

-- Step 2: Update Brianna to manager if she has reports
UPDATE user_profiles
SET 
    role = 'manager',
    updated_at = NOW()
WHERE id IN (
    SELECT up.id
    FROM user_profiles up
    WHERE (up.name ILIKE '%brianna%' OR up.email ILIKE '%brianna%')
      AND up.role != 'admin'  -- Don't change admins
      AND EXISTS (
          SELECT 1 
          FROM user_profiles reports 
          WHERE reports.manager_id = up.id
      )
);

-- Step 3: Show result
SELECT 
    'AFTER FIX' as status,
    up.name,
    up.email,
    up.role as current_role,
    COUNT(reports.id) as direct_reports,
    STRING_AGG(reports.name, ', ') as report_names,
    CASE 
        WHEN up.role = 'manager' AND COUNT(reports.id) > 0 THEN '✅ SUCCESS - Now a manager!'
        WHEN up.role = 'team_member' AND COUNT(reports.id) > 0 THEN '❌ FAILED - Still not manager'
        WHEN up.role = 'team_member' AND COUNT(reports.id) = 0 THEN 'ℹ️  No reports found - should be team_member'
        ELSE '✅ ' || up.role
    END as result
FROM user_profiles up
LEFT JOIN user_profiles reports ON reports.manager_id = up.id
WHERE up.name ILIKE '%brianna%' OR up.email ILIKE '%brianna%'
GROUP BY up.id, up.name, up.email, up.role;

-- Step 4: Also check Geoff to make sure he reports to Brianna
SELECT 
    'GEOFF CHECK' as status,
    geoff.name,
    geoff.email,
    geoff.manager_name,
    brianna.name as actual_manager_name,
    CASE 
        WHEN geoff.manager_id = brianna.id THEN '✅ Reports to Brianna'
        WHEN geoff.manager_id IS NULL THEN '❌ No manager assigned'
        ELSE '⚠️  Reports to someone else: ' || geoff.manager_name
    END as manager_status
FROM user_profiles geoff
CROSS JOIN (
    SELECT id, name 
    FROM user_profiles 
    WHERE name ILIKE '%brianna%' OR email ILIKE '%brianna%'
    LIMIT 1
) brianna
WHERE geoff.name ILIKE '%geoff%' OR geoff.email ILIKE '%geoff%';
