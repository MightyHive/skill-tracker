-- ============================================================================
-- COMPREHENSIVE MANAGER DETECTION DIAGNOSTIC
-- ============================================================================
-- This script checks ALL aspects of the manager detection system
-- Run this in Supabase SQL Editor to diagnose issues
-- ============================================================================

\echo '════════════════════════════════════════════════════════════════════════'
\echo '🔍 COMPREHENSIVE MANAGER DETECTION DIAGNOSTIC'
\echo '════════════════════════════════════════════════════════════════════════'
\echo ''

-- ============================================================================
-- SECTION 1: Check Brianna's Profile
-- ============================================================================
\echo '📋 SECTION 1: Brianna''s Profile Details'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    id,
    email,
    name,
    role,
    title,
    department,
    team,
    manager_id,
    manager_name,
    profile_completeness,
    last_login_at,
    created_at,
    updated_at
FROM user_profiles
WHERE name ILIKE '%brianna%' OR email ILIKE '%brianna%';

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 2: Check Brianna's Direct Reports
-- ============================================================================
\echo '📋 SECTION 2: Brianna''s Direct Reports (Who Reports to Her?)'
\echo '────────────────────────────────────────────────────────────────────────'

WITH brianna AS (
    SELECT id, email, name, role
    FROM user_profiles
    WHERE name ILIKE '%brianna%' OR email ILIKE '%brianna%'
    LIMIT 1
)
SELECT 
    reports.id,
    reports.email,
    reports.name,
    reports.role,
    reports.title,
    reports.manager_id,
    reports.manager_name,
    CASE 
        WHEN reports.manager_id = brianna.id THEN '✅ Correctly linked'
        ELSE '❌ NOT linked to Brianna'
    END as link_status
FROM user_profiles reports
CROSS JOIN brianna
WHERE reports.manager_id = brianna.id
   OR reports.name ILIKE '%geoff%' 
   OR reports.email ILIKE '%geoff%';

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 3: Check Geoff's Profile
-- ============================================================================
\echo '📋 SECTION 3: Geoff''s Profile Details'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    id,
    email,
    name,
    role,
    title,
    manager_id,
    manager_name,
    CASE 
        WHEN manager_id IS NULL THEN '❌ No manager assigned'
        WHEN manager_id IN (SELECT id FROM user_profiles WHERE name ILIKE '%brianna%') THEN '✅ Reports to Brianna'
        ELSE '⚠️ Reports to someone else'
    END as manager_status
FROM user_profiles
WHERE name ILIKE '%geoff%' OR email ILIKE '%geoff%';

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 4: Manager Detection Logic Test
-- ============================================================================
\echo '📋 SECTION 4: Manager Detection Logic (What SHOULD Brianna''s role be?)'
\echo '────────────────────────────────────────────────────────────────────────'

WITH brianna AS (
    SELECT id, email, name, role
    FROM user_profiles
    WHERE name ILIKE '%brianna%' OR email ILIKE '%brianna%'
    LIMIT 1
),
report_count AS (
    SELECT 
        brianna.id,
        brianna.email,
        brianna.name,
        brianna.role as current_role,
        COUNT(reports.id) as direct_reports_count,
        STRING_AGG(reports.name, ', ') as direct_reports_names
    FROM brianna
    LEFT JOIN user_profiles reports ON reports.manager_id = brianna.id
    GROUP BY brianna.id, brianna.email, brianna.name, brianna.role
)
SELECT 
    email,
    name,
    current_role,
    direct_reports_count,
    direct_reports_names,
    CASE 
        WHEN current_role = 'admin' THEN 'admin'
        WHEN direct_reports_count > 0 THEN 'manager'
        ELSE 'team_member'
    END as should_be_role,
    CASE 
        WHEN current_role = 'admin' AND direct_reports_count > 0 THEN '✅ Correct (admin with reports)'
        WHEN current_role = 'admin' AND direct_reports_count = 0 THEN '✅ Correct (admin, no reports)'
        WHEN current_role = 'manager' AND direct_reports_count > 0 THEN '✅ Correct (manager with reports)'
        WHEN current_role = 'manager' AND direct_reports_count = 0 THEN '❌ WRONG (manager without reports)'
        WHEN current_role = 'team_member' AND direct_reports_count > 0 THEN '❌ WRONG (has reports but not manager)'
        WHEN current_role = 'team_member' AND direct_reports_count = 0 THEN '✅ Correct (team member, no reports)'
        ELSE '⚠️ Unknown state'
    END as status
FROM report_count;

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 5: Check Auth Records
-- ============================================================================
\echo '📋 SECTION 5: Authentication Records'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    au.id,
    au.email,
    au.created_at as auth_created,
    au.last_sign_in_at,
    au.email_confirmed_at,
    up.name,
    up.role,
    up.last_login_at as profile_last_login,
    CASE 
        WHEN au.last_sign_in_at IS NULL THEN '❌ Never signed in'
        WHEN au.last_sign_in_at < NOW() - INTERVAL '7 days' THEN '⚠️ Last sign in > 7 days ago'
        ELSE '✅ Recently signed in'
    END as sign_in_status
FROM auth.users au
LEFT JOIN user_profiles up ON au.id = up.id
WHERE au.email ILIKE '%brianna%' OR au.email ILIKE '%geoff%'
ORDER BY au.email;

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 6: Check BigQuery Data
-- ============================================================================
\echo '📋 SECTION 6: BigQuery Employee Data'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    email,
    name,
    title,
    department,
    team,
    manager_email,
    manager_name,
    CASE 
        WHEN manager_email IS NULL THEN '⚠️ No manager in BigQuery'
        WHEN manager_email IN (SELECT email FROM user_profiles WHERE name ILIKE '%brianna%') THEN '✅ Manager is Brianna'
        ELSE '❌ Manager is NOT Brianna: ' || manager_email
    END as manager_check
FROM remote_employee_data
WHERE email ILIKE '%geoff%' OR email ILIKE '%brianna%'
ORDER BY email;

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 7: Check Function Execution History
-- ============================================================================
\echo '📋 SECTION 7: Recent Manager Role Updates (from audit if available)'
\echo '────────────────────────────────────────────────────────────────────────'

-- Check if there are any audit events for Brianna
SELECT 
    event_type,
    user_id,
    actor_id,
    metadata,
    created_at
FROM audit_events
WHERE user_id IN (SELECT id FROM user_profiles WHERE name ILIKE '%brianna%')
   OR metadata::text ILIKE '%brianna%'
ORDER BY created_at DESC
LIMIT 10;

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 8: Test Manager Role Assignment Function
-- ============================================================================
\echo '📋 SECTION 8: Testing update_all_manager_roles() Function'
\echo '────────────────────────────────────────────────────────────────────────'
\echo 'Running update_all_manager_roles() to see what changes would be made...'
\echo ''

SELECT 
    user_id,
    email,
    old_role,
    new_role,
    direct_reports_count,
    CASE 
        WHEN old_role = 'team_member' AND new_role = 'manager' THEN '⬆️ PROMOTED to manager'
        WHEN old_role = 'manager' AND new_role = 'team_member' THEN '⬇️ DEMOTED to team_member'
        ELSE '➡️ No change'
    END as change_type
FROM update_all_manager_roles()
WHERE email ILIKE '%brianna%' OR email ILIKE '%geoff%';

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 9: Verify Current State After Function Run
-- ============================================================================
\echo '📋 SECTION 9: Brianna''s Profile AFTER Running update_all_manager_roles()'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    id,
    email,
    name,
    role,
    title,
    (SELECT COUNT(*) FROM user_profiles WHERE manager_id = up.id) as direct_reports_count,
    CASE 
        WHEN role = 'admin' THEN '✅ Admin (always correct)'
        WHEN role = 'manager' AND (SELECT COUNT(*) FROM user_profiles WHERE manager_id = up.id) > 0 THEN '✅ Manager with reports'
        WHEN role = 'manager' AND (SELECT COUNT(*) FROM user_profiles WHERE manager_id = up.id) = 0 THEN '❌ Manager WITHOUT reports (BUG!)'
        WHEN role = 'team_member' AND (SELECT COUNT(*) FROM user_profiles WHERE manager_id = up.id) > 0 THEN '❌ Team member WITH reports (BUG!)'
        WHEN role = 'team_member' AND (SELECT COUNT(*) FROM user_profiles WHERE manager_id = up.id) = 0 THEN '✅ Team member without reports'
        ELSE '⚠️ Unknown state'
    END as role_status
FROM user_profiles up
WHERE name ILIKE '%brianna%' OR email ILIKE '%brianna%';

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 10: Check for Common Issues
-- ============================================================================
\echo '📋 SECTION 10: Common Issues Check'
\echo '────────────────────────────────────────────────────────────────────────'

-- Check for circular manager relationships
\echo 'Checking for circular manager relationships...'
WITH RECURSIVE manager_chain AS (
    -- Start with Geoff
    SELECT 
        id,
        email,
        name,
        manager_id,
        1 as depth,
        ARRAY[id] as chain
    FROM user_profiles
    WHERE name ILIKE '%geoff%'
    
    UNION ALL
    
    -- Follow the chain up
    SELECT 
        up.id,
        up.email,
        up.name,
        up.manager_id,
        mc.depth + 1,
        mc.chain || up.id
    FROM user_profiles up
    INNER JOIN manager_chain mc ON up.id = mc.manager_id
    WHERE mc.depth < 10  -- Prevent infinite loops
      AND NOT (up.id = ANY(mc.chain))  -- Detect cycles
)
SELECT 
    depth,
    email,
    name,
    CASE 
        WHEN depth > 5 THEN '⚠️ Very deep hierarchy (possible issue)'
        ELSE '✅ Normal'
    END as status
FROM manager_chain
ORDER BY depth;

\echo ''

-- Check for orphaned manager_id references
\echo 'Checking for orphaned manager_id references...'
SELECT 
    up.email,
    up.name,
    up.manager_id,
    up.manager_name,
    CASE 
        WHEN up.manager_id IS NOT NULL AND mgr.id IS NULL THEN '❌ Manager ID points to non-existent user'
        WHEN up.manager_id IS NOT NULL AND mgr.id IS NOT NULL THEN '✅ Valid manager reference'
        ELSE '➖ No manager assigned'
    END as manager_ref_status
FROM user_profiles up
LEFT JOIN user_profiles mgr ON up.manager_id = mgr.id
WHERE up.name ILIKE '%geoff%' OR up.name ILIKE '%brianna%';

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SECTION 11: Summary and Recommendations
-- ============================================================================
\echo '📋 SECTION 11: Summary'
\echo '────────────────────────────────────────────────────────────────────────'

WITH brianna AS (
    SELECT id, email, name, role
    FROM user_profiles
    WHERE name ILIKE '%brianna%' OR email ILIKE '%brianna%'
    LIMIT 1
),
stats AS (
    SELECT 
        brianna.email,
        brianna.name,
        brianna.role as current_role,
        COUNT(reports.id) as direct_reports,
        STRING_AGG(reports.name, ', ') as report_names
    FROM brianna
    LEFT JOIN user_profiles reports ON reports.manager_id = brianna.id
    GROUP BY brianna.email, brianna.name, brianna.role
)
SELECT 
    '👤 User: ' || name as info,
    '📧 Email: ' || email as email_info,
    '🎭 Current Role: ' || current_role as role_info,
    '👥 Direct Reports: ' || direct_reports as reports_info,
    '📝 Report Names: ' || COALESCE(report_names, 'None') as names_info,
    CASE 
        WHEN current_role = 'manager' AND direct_reports > 0 THEN '✅ CORRECT - Manager with ' || direct_reports || ' report(s)'
        WHEN current_role = 'team_member' AND direct_reports > 0 THEN '❌ BUG FOUND - Should be manager but is team_member'
        WHEN current_role = 'manager' AND direct_reports = 0 THEN '❌ BUG FOUND - Is manager but has no reports'
        WHEN current_role = 'team_member' AND direct_reports = 0 THEN '✅ CORRECT - Team member with no reports'
        WHEN current_role = 'admin' THEN '✅ CORRECT - Admin role (preserved)'
        ELSE '⚠️ UNKNOWN STATE'
    END as diagnosis
FROM stats;

\echo ''
\echo '════════════════════════════════════════════════════════════════════════'
\echo '✅ DIAGNOSTIC COMPLETE'
\echo '════════════════════════════════════════════════════════════════════════'
\echo ''
\echo 'NEXT STEPS:'
\echo '1. Review the output above to identify the issue'
\echo '2. If Brianna should be a manager but isn''t, run: SELECT * FROM update_all_manager_roles();'
\echo '3. If the issue persists, check BigQuery data and manager_id relationships'
\echo '4. Verify that enrich_profile_on_login() is being called on login'
\echo ''
