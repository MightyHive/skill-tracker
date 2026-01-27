-- ============================================================================
-- TEST: Manager Role Assignment System
-- ============================================================================
-- This script tests the automatic manager role assignment
-- ============================================================================

-- ============================================================================
-- PART 1: Show Current State
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  CURRENT ORGANIZATIONAL HIERARCHY  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- Show all users with their current role and direct report count
SELECT 
    '📊 CURRENT STATE' as section,
    up.email,
    up.name,
    up.role as current_role,
    up.title,
    up.manager_name,
    COUNT(reports.id) as direct_reports_count,
    CASE 
        WHEN up.role = 'admin' THEN '👑 Admin (preserved)'
        WHEN up.role = 'manager' AND COUNT(reports.id) > 0 THEN '✅ Correctly assigned'
        WHEN up.role = 'manager' AND COUNT(reports.id) = 0 THEN '⚠️  Should be team_member'
        WHEN up.role = 'team_member' AND COUNT(reports.id) > 0 THEN '⚠️  Should be manager'
        ELSE '✅ Correctly assigned'
    END as status
FROM public.user_profiles up
LEFT JOIN public.user_profiles reports ON reports.manager_id = up.id
GROUP BY up.id, up.email, up.name, up.role, up.title, up.manager_name
ORDER BY direct_reports_count DESC, up.name;

-- ============================================================================
-- PART 2: Run Manager Role Assignment
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  RUNNING MANAGER ROLE ASSIGNMENT  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- Run the manager role assignment function
SELECT 
    '🔄 ROLE UPDATES' as section,
    email,
    old_role || ' → ' || new_role as role_change,
    direct_reports_count,
    CASE 
        WHEN old_role = 'team_member' AND new_role = 'manager' THEN '⬆️  Promoted to Manager'
        WHEN old_role = 'manager' AND new_role = 'team_member' THEN '⬇️  Demoted to Team Member'
        ELSE '✅ No change needed'
    END as action
FROM public.update_all_manager_roles()
ORDER BY direct_reports_count DESC;

-- ============================================================================
-- PART 3: Show Updated State
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  UPDATED ORGANIZATIONAL HIERARCHY  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- Show all users after update
SELECT 
    '📊 AFTER UPDATE' as section,
    up.email,
    up.name,
    up.role as updated_role,
    up.title,
    up.manager_name,
    COUNT(reports.id) as direct_reports_count,
    CASE 
        WHEN up.role = 'admin' THEN '👑 Admin'
        WHEN up.role = 'manager' THEN '👔 Manager (' || COUNT(reports.id) || ' reports)'
        ELSE '👤 Team Member'
    END as role_description
FROM public.user_profiles up
LEFT JOIN public.user_profiles reports ON reports.manager_id = up.id
GROUP BY up.id, up.email, up.name, up.role, up.title, up.manager_name
ORDER BY direct_reports_count DESC, up.name;

-- ============================================================================
-- PART 4: Verification Summary
-- ============================================================================

DO $$
DECLARE
    v_total_users INTEGER;
    v_admins INTEGER;
    v_managers INTEGER;
    v_team_members INTEGER;
    v_managers_with_reports INTEGER;
    v_team_members_with_reports INTEGER;
BEGIN
    -- Get counts
    SELECT COUNT(*) INTO v_total_users FROM public.user_profiles;
    SELECT COUNT(*) INTO v_admins FROM public.user_profiles WHERE role = 'admin';
    SELECT COUNT(*) INTO v_managers FROM public.user_profiles WHERE role = 'manager';
    SELECT COUNT(*) INTO v_team_members FROM public.user_profiles WHERE role = 'team_member';
    
    -- Check for managers with reports
    SELECT COUNT(DISTINCT up.id) INTO v_managers_with_reports
    FROM public.user_profiles up
    INNER JOIN public.user_profiles reports ON reports.manager_id = up.id
    WHERE up.role = 'manager';
    
    -- Check for team members with reports (should be 0)
    SELECT COUNT(DISTINCT up.id) INTO v_team_members_with_reports
    FROM public.user_profiles up
    INNER JOIN public.user_profiles reports ON reports.manager_id = up.id
    WHERE up.role = 'team_member';
    
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  VERIFICATION SUMMARY  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Total Users: %', v_total_users;
    RAISE NOTICE '   👑 Admins: %', v_admins;
    RAISE NOTICE '   👔 Managers: %', v_managers;
    RAISE NOTICE '   👤 Team Members: %', v_team_members;
    RAISE NOTICE '';
    RAISE NOTICE '✅ Managers with reports: %', v_managers_with_reports;
    
    IF v_team_members_with_reports > 0 THEN
        RAISE NOTICE '❌ Team members with reports: % (SHOULD BE 0!)', v_team_members_with_reports;
        RAISE NOTICE '   This indicates the role assignment failed!';
    ELSE
        RAISE NOTICE '✅ Team members with reports: 0 (correct!)';
    END IF;
    
    RAISE NOTICE '';
    
    IF v_team_members_with_reports = 0 AND v_managers_with_reports = v_managers THEN
        RAISE NOTICE '✅ SUCCESS! All manager roles correctly assigned';
    ELSE
        RAISE NOTICE '⚠️  WARNING: Some roles may need manual review';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- ============================================================================
-- PART 5: Show Manager Hierarchy
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  MANAGER HIERARCHY  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- Show managers and their direct reports
WITH managers AS (
    SELECT DISTINCT manager_id
    FROM public.user_profiles
    WHERE manager_id IS NOT NULL
)
SELECT 
    '👔 MANAGER TEAMS' as section,
    m.name as manager_name,
    m.email as manager_email,
    m.role as manager_role,
    m.title as manager_title,
    COUNT(r.id) as team_size,
    STRING_AGG(r.name, ', ' ORDER BY r.name) as team_members
FROM public.user_profiles m
INNER JOIN managers mg ON m.id = mg.manager_id
LEFT JOIN public.user_profiles r ON r.manager_id = m.id
GROUP BY m.id, m.name, m.email, m.role, m.title
ORDER BY team_size DESC, m.name;

-- Final message
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  TEST COMPLETE  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Review the results above to verify:';
    RAISE NOTICE '   1. All users with direct reports have "manager" role';
    RAISE NOTICE '   2. All users without reports have "team_member" role';
    RAISE NOTICE '   3. Admins remain as "admin" regardless of reports';
    RAISE NOTICE '';
    RAISE NOTICE '🔄 This function will run automatically:';
    RAISE NOTICE '   - Every time a user logs in';
    RAISE NOTICE '   - Every time a new user signs up';
    RAISE NOTICE '   - Whenever manager_id is updated';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Manager roles will stay current automatically!';
    RAISE NOTICE '';
END $$;
