-- ============================================================================
-- MANAGER DETECTION SYSTEM TEST
-- ============================================================================
-- This script tests the manager detection system end-to-end
-- Run this in Supabase SQL Editor
-- ============================================================================

\echo '════════════════════════════════════════════════════════════════════════'
\echo '🧪 MANAGER DETECTION SYSTEM TEST'
\echo '════════════════════════════════════════════════════════════════════════'
\echo ''

-- ============================================================================
-- TEST 1: Verify update_all_manager_roles() Function Exists
-- ============================================================================
\echo '📋 TEST 1: Checking if update_all_manager_roles() function exists...'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    routine_name,
    routine_type,
    data_type as return_type,
    CASE 
        WHEN routine_name = 'update_all_manager_roles' THEN '✅ Function exists'
        ELSE '❌ Function missing'
    END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'update_all_manager_roles';

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- TEST 2: Check All Users and Their Manager Status
-- ============================================================================
\echo '📋 TEST 2: Current State of All Users'
\echo '────────────────────────────────────────────────────────────────────────'

WITH user_stats AS (
    SELECT 
        up.id,
        up.email,
        up.name,
        up.role as current_role,
        COUNT(reports.id) as direct_reports_count,
        STRING_AGG(reports.name, ', ' ORDER BY reports.name) as direct_reports_names
    FROM user_profiles up
    LEFT JOIN user_profiles reports ON reports.manager_id = up.id
    GROUP BY up.id, up.email, up.name, up.role
)
SELECT 
    email,
    name,
    current_role,
    direct_reports_count,
    CASE 
        WHEN direct_reports_count > 0 THEN direct_reports_names
        ELSE '(none)'
    END as direct_reports,
    CASE 
        WHEN current_role = 'admin' THEN '✅ Admin'
        WHEN current_role = 'manager' AND direct_reports_count > 0 THEN '✅ Manager (correct)'
        WHEN current_role = 'manager' AND direct_reports_count = 0 THEN '❌ Manager but NO reports (BUG!)'
        WHEN current_role = 'team_member' AND direct_reports_count > 0 THEN '❌ Team member but HAS reports (BUG!)'
        WHEN current_role = 'team_member' AND direct_reports_count = 0 THEN '✅ Team member (correct)'
        ELSE '⚠️ Unknown'
    END as status
FROM user_stats
ORDER BY 
    CASE current_role 
        WHEN 'admin' THEN 1 
        WHEN 'manager' THEN 2 
        ELSE 3 
    END,
    email;

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- TEST 3: Run update_all_manager_roles() and Show Changes
-- ============================================================================
\echo '📋 TEST 3: Running update_all_manager_roles() to fix any issues...'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    email,
    old_role,
    new_role,
    direct_reports_count,
    CASE 
        WHEN old_role = 'team_member' AND new_role = 'manager' THEN '⬆️ PROMOTED to manager'
        WHEN old_role = 'manager' AND new_role = 'team_member' THEN '⬇️ DEMOTED to team_member'
        ELSE '➡️ No change needed'
    END as change_description
FROM update_all_manager_roles()
ORDER BY 
    CASE 
        WHEN old_role != new_role THEN 1 
        ELSE 2 
    END,
    email;

\echo ''
\echo 'If no rows returned above, it means all roles are already correct! ✅'
\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- TEST 4: Verify State After Update
-- ============================================================================
\echo '📋 TEST 4: Verifying All Roles Are Now Correct...'
\echo '────────────────────────────────────────────────────────────────────────'

WITH user_stats AS (
    SELECT 
        up.id,
        up.email,
        up.name,
        up.role as current_role,
        COUNT(reports.id) as direct_reports_count
    FROM user_profiles up
    LEFT JOIN user_profiles reports ON reports.manager_id = up.id
    GROUP BY up.id, up.email, up.name, up.role
),
validation AS (
    SELECT 
        email,
        name,
        current_role,
        direct_reports_count,
        CASE 
            WHEN current_role = 'admin' THEN true
            WHEN current_role = 'manager' AND direct_reports_count > 0 THEN true
            WHEN current_role = 'team_member' AND direct_reports_count = 0 THEN true
            ELSE false
        END as is_correct
    FROM user_stats
)
SELECT 
    COUNT(*) as total_users,
    SUM(CASE WHEN is_correct THEN 1 ELSE 0 END) as correct_roles,
    SUM(CASE WHEN NOT is_correct THEN 1 ELSE 0 END) as incorrect_roles,
    CASE 
        WHEN SUM(CASE WHEN NOT is_correct THEN 1 ELSE 0 END) = 0 THEN '✅ ALL ROLES CORRECT!'
        ELSE '❌ SOME ROLES STILL INCORRECT'
    END as overall_status
FROM validation;

\echo ''

-- Show any remaining issues
SELECT 
    email,
    name,
    current_role,
    direct_reports_count,
    '❌ ISSUE: ' || 
    CASE 
        WHEN current_role = 'manager' AND direct_reports_count = 0 THEN 'Manager with no reports'
        WHEN current_role = 'team_member' AND direct_reports_count > 0 THEN 'Team member with ' || direct_reports_count || ' report(s)'
        ELSE 'Unknown issue'
    END as problem
FROM (
    SELECT 
        up.email,
        up.name,
        up.role as current_role,
        COUNT(reports.id) as direct_reports_count
    FROM user_profiles up
    LEFT JOIN user_profiles reports ON reports.manager_id = up.id
    GROUP BY up.id, up.email, up.name, up.role
) stats
WHERE 
    (current_role = 'manager' AND direct_reports_count = 0)
    OR (current_role = 'team_member' AND direct_reports_count > 0);

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- TEST 5: Check Login Enrichment Function
-- ============================================================================
\echo '📋 TEST 5: Checking if enrich_profile_on_login() calls manager role update...'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    routine_name,
    routine_definition,
    CASE 
        WHEN routine_definition LIKE '%update_all_manager_roles%' THEN '✅ Calls update_all_manager_roles()'
        ELSE '❌ Does NOT call update_all_manager_roles() - BUG!'
    END as manager_update_check
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'enrich_profile_on_login';

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- TEST 6: Check Trigger Function
-- ============================================================================
\echo '📋 TEST 6: Checking if enrich_user_profile() trigger calls manager role update...'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    routine_name,
    CASE 
        WHEN routine_definition LIKE '%update_all_manager_roles%' THEN '✅ Calls update_all_manager_roles()'
        ELSE '❌ Does NOT call update_all_manager_roles() - BUG!'
    END as manager_update_check
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'enrich_user_profile';

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- TEST 7: Specific Test for Brianna and Geoff
-- ============================================================================
\echo '📋 TEST 7: Specific Check for Brianna and Geoff'
\echo '────────────────────────────────────────────────────────────────────────'

-- Check Geoff's manager assignment
SELECT 
    'Geoff''s Profile' as check_type,
    name,
    email,
    role,
    manager_name,
    CASE 
        WHEN manager_name ILIKE '%brianna%' THEN '✅ Reports to Brianna'
        WHEN manager_name IS NULL THEN '❌ No manager assigned'
        ELSE '⚠️ Reports to: ' || manager_name
    END as manager_check
FROM user_profiles
WHERE name ILIKE '%geoff%' OR email ILIKE '%geoff%';

\echo ''

-- Check Brianna's manager status
SELECT 
    'Brianna''s Profile' as check_type,
    up.name,
    up.email,
    up.role,
    COUNT(reports.id) as direct_reports_count,
    STRING_AGG(reports.name, ', ') as direct_reports_names,
    CASE 
        WHEN up.role = 'manager' AND COUNT(reports.id) > 0 THEN '✅ Correctly assigned as manager'
        WHEN up.role = 'team_member' AND COUNT(reports.id) > 0 THEN '❌ BUG: Has reports but not manager'
        WHEN up.role = 'manager' AND COUNT(reports.id) = 0 THEN '❌ BUG: Is manager but no reports'
        WHEN up.role = 'admin' THEN '✅ Admin (always correct)'
        ELSE '✅ Team member with no reports'
    END as status
FROM user_profiles up
LEFT JOIN user_profiles reports ON reports.manager_id = up.id
WHERE up.name ILIKE '%brianna%' OR up.email ILIKE '%brianna%'
GROUP BY up.id, up.name, up.email, up.role;

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SUMMARY
-- ============================================================================
\echo '════════════════════════════════════════════════════════════════════════'
\echo '📊 TEST SUMMARY'
\echo '════════════════════════════════════════════════════════════════════════'

WITH summary AS (
    SELECT 
        COUNT(*) as total_users,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admins,
        SUM(CASE WHEN role = 'manager' THEN 1 ELSE 0 END) as managers,
        SUM(CASE WHEN role = 'team_member' THEN 1 ELSE 0 END) as team_members
    FROM user_profiles
),
issues AS (
    SELECT 
        COUNT(*) as issue_count
    FROM (
        SELECT up.id
        FROM user_profiles up
        LEFT JOIN user_profiles reports ON reports.manager_id = up.id
        GROUP BY up.id, up.role
        HAVING 
            (up.role = 'manager' AND COUNT(reports.id) = 0)
            OR (up.role = 'team_member' AND COUNT(reports.id) > 0)
    ) problems
)
SELECT 
    '👥 Total Users: ' || total_users as stat1,
    '👑 Admins: ' || admins as stat2,
    '👔 Managers: ' || managers as stat3,
    '👤 Team Members: ' || team_members as stat4,
    CASE 
        WHEN issues.issue_count = 0 THEN '✅ No issues found - all roles correct!'
        ELSE '❌ Found ' || issues.issue_count || ' role assignment issue(s)'
    END as overall_status
FROM summary, issues;

\echo ''
\echo '════════════════════════════════════════════════════════════════════════'
\echo '✅ TEST COMPLETE'
\echo '════════════════════════════════════════════════════════════════════════'
\echo ''
\echo 'INTERPRETATION:'
\echo '- If you see "ALL ROLES CORRECT", the system is working perfectly ✅'
\echo '- If you see issues, the update_all_manager_roles() function should have fixed them'
\echo '- If issues persist after running this script, there may be a deeper problem'
\echo ''
\echo 'NEXT STEPS:'
\echo '1. Review the output above'
\echo '2. If Brianna is now correctly marked as manager, the system is working'
\echo '3. If not, check the BigQuery data and manager_id relationships'
\echo '4. Ensure enrich_profile_on_login() is being called on every login'
\echo ''
