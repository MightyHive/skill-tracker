-- ============================================================================
-- IMMEDIATE CHECK: Why isn't Brianna showing as a manager?
-- ============================================================================

-- 1. Find Brianna's profile
SELECT 
    '1. BRIANNA''S PROFILE' as check_section,
    id,
    email,
    name,
    role,
    title,
    manager_id,
    manager_name
FROM user_profiles
WHERE name ILIKE '%brianna%' OR email ILIKE '%brianna%';

-- 2. Find who reports to Brianna
SELECT 
    '2. WHO REPORTS TO BRIANNA?' as check_section,
    id,
    email,
    name,
    role,
    title,
    manager_id,
    manager_name
FROM user_profiles
WHERE manager_id IN (
    SELECT id FROM user_profiles WHERE name ILIKE '%brianna%' OR email ILIKE '%brianna%'
);

-- 3. Check Geoff specifically
SELECT 
    '3. GEOFF''S PROFILE' as check_section,
    id,
    email,
    name,
    role,
    title,
    manager_id,
    manager_name,
    CASE 
        WHEN manager_id IN (SELECT id FROM user_profiles WHERE name ILIKE '%brianna%') 
        THEN '✅ Reports to Brianna'
        ELSE '❌ Does NOT report to Brianna'
    END as reports_to_brianna
FROM user_profiles
WHERE name ILIKE '%geoff%' OR email ILIKE '%geoff%';

-- 4. Count Brianna's direct reports
SELECT 
    '4. BRIANNA''S DIRECT REPORT COUNT' as check_section,
    brianna.name,
    brianna.email,
    brianna.role as current_role,
    COUNT(reports.id) as direct_reports_count,
    STRING_AGG(reports.name, ', ') as report_names,
    CASE 
        WHEN COUNT(reports.id) > 0 THEN '✅ Has reports - SHOULD be manager'
        ELSE '❌ No reports - Should be team_member'
    END as expected_status
FROM user_profiles brianna
LEFT JOIN user_profiles reports ON reports.manager_id = brianna.id
WHERE brianna.name ILIKE '%brianna%' OR brianna.email ILIKE '%brianna%'
GROUP BY brianna.id, brianna.name, brianna.email, brianna.role;

-- 5. Check if the trigger exists
SELECT 
    '5. TRIGGER STATUS' as check_section,
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE trigger_name = 'trigger_update_manager_roles_on_hierarchy_change';

-- 6. Check recent audit events
SELECT 
    '6. RECENT ROLE CHANGES (from audit_events)' as check_section,
    event_type,
    user_id,
    metadata->>'email' as email,
    metadata->>'old_role' as old_role,
    metadata->>'new_role' as new_role,
    metadata->>'direct_reports_count' as reports_count,
    created_at
FROM audit_events
WHERE event_type = 'manager_role_auto_updated'
ORDER BY created_at DESC
LIMIT 10;

-- 7. Manual role update for Brianna if needed
DO $$
DECLARE
    v_brianna_id UUID;
    v_report_count INTEGER;
BEGIN
    -- Get Brianna's ID and report count
    SELECT 
        brianna.id,
        COUNT(reports.id)
    INTO v_brianna_id, v_report_count
    FROM user_profiles brianna
    LEFT JOIN user_profiles reports ON reports.manager_id = brianna.id
    WHERE brianna.name ILIKE '%brianna%' OR brianna.email ILIKE '%brianna%'
    GROUP BY brianna.id
    LIMIT 1;
    
    IF v_brianna_id IS NOT NULL THEN
        RAISE NOTICE '7. MANUAL FIX FOR BRIANNA';
        RAISE NOTICE 'Brianna ID: %', v_brianna_id;
        RAISE NOTICE 'Direct reports count: %', v_report_count;
        
        IF v_report_count > 0 THEN
            -- Update Brianna to manager
            UPDATE user_profiles
            SET role = 'manager', updated_at = NOW()
            WHERE id = v_brianna_id AND role != 'admin';
            
            RAISE NOTICE '✅ Updated Brianna to manager role';
            
            -- Log to audit
            INSERT INTO audit_events (event_type, user_id, metadata)
            VALUES (
                'manager_role_manual_fix',
                v_brianna_id,
                jsonb_build_object(
                    'reason', 'Manual fix - had reports but was not manager',
                    'direct_reports_count', v_report_count,
                    'timestamp', NOW()
                )
            );
            
            RAISE NOTICE '✅ Logged to audit_events';
        ELSE
            RAISE NOTICE '⚠️  Brianna has no direct reports - role should be team_member';
        END IF;
    ELSE
        RAISE NOTICE '❌ Could not find Brianna in database';
    END IF;
END $$;

-- 8. Verify Brianna's role after manual fix
SELECT 
    '8. BRIANNA''S ROLE AFTER FIX' as check_section,
    brianna.name,
    brianna.email,
    brianna.role,
    COUNT(reports.id) as direct_reports_count,
    STRING_AGG(reports.name, ', ') as report_names,
    CASE 
        WHEN brianna.role = 'manager' AND COUNT(reports.id) > 0 THEN '✅ CORRECT - Manager with reports'
        WHEN brianna.role = 'team_member' AND COUNT(reports.id) > 0 THEN '❌ STILL WRONG - Has reports but not manager'
        WHEN brianna.role = 'manager' AND COUNT(reports.id) = 0 THEN '❌ WRONG - Manager without reports'
        WHEN brianna.role = 'admin' THEN '✅ CORRECT - Admin'
        ELSE '✅ CORRECT - Team member without reports'
    END as status
FROM user_profiles brianna
LEFT JOIN user_profiles reports ON reports.manager_id = brianna.id
WHERE brianna.name ILIKE '%brianna%' OR brianna.email ILIKE '%brianna%'
GROUP BY brianna.id, brianna.name, brianna.email, brianna.role;
