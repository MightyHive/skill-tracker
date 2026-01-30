-- ============================================================================
-- ROOT CAUSE INVESTIGATION: Manager ID vs Manager Name Mismatch
-- ============================================================================
-- The problem: We have BOTH manager_id (foreign key) AND manager_name (text)
-- If they're out of sync, the role detection fails because it only looks at manager_id
-- ============================================================================

-- CRITICAL CHECK: Users with manager_name but NO manager_id
-- This is the likely root cause of the issue
SELECT 
    'CRITICAL: manager_name set but manager_id is NULL' as issue,
    id,
    email,
    name,
    manager_name,
    manager_id,
    '❌ This person has a manager name but the foreign key is not set!' as problem
FROM user_profiles
WHERE manager_name IS NOT NULL 
  AND manager_id IS NULL;

-- Show what this means for role detection
SELECT 
    'IMPACT: Managers who appear to have reports but don''t' as issue,
    potential_manager.name as manager_name,
    potential_manager.email as manager_email,
    potential_manager.role as current_role,
    COUNT(DISTINCT broken_reports.id) as people_with_manager_name,
    COUNT(DISTINCT actual_reports.id) as people_with_manager_id,
    (COUNT(DISTINCT broken_reports.id) - COUNT(DISTINCT actual_reports.id)) as missing_foreign_keys
FROM user_profiles potential_manager
LEFT JOIN user_profiles broken_reports 
    ON broken_reports.manager_name ILIKE '%' || potential_manager.name || '%'
    OR broken_reports.manager_name ILIKE '%' || potential_manager.email || '%'
LEFT JOIN user_profiles actual_reports 
    ON actual_reports.manager_id = potential_manager.id
GROUP BY potential_manager.id, potential_manager.name, potential_manager.email, potential_manager.role
HAVING COUNT(DISTINCT broken_reports.id) > COUNT(DISTINCT actual_reports.id);

-- Show the specific data for Geoff and Brianna
SELECT 
    'GEOFF''S DATA' as record_type,
    id,
    email,
    name,
    manager_id,
    manager_name,
    CASE 
        WHEN manager_id IS NOT NULL THEN '✅ manager_id is set'
        WHEN manager_name IS NOT NULL THEN '❌ manager_name is set but manager_id is NULL - THIS IS THE BUG'
        ELSE 'No manager assigned'
    END as diagnosis
FROM user_profiles
WHERE email LIKE '%geoff%' OR name LIKE '%Geoff%';

-- Find Brianna's actual UUID
SELECT 
    'BRIANNA''S UUID' as record_type,
    id,
    email,
    name,
    role
FROM user_profiles
WHERE email LIKE '%brianna%' OR name LIKE '%Brianna%';
