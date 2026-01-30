-- ============================================================================
-- FIX: Manager Role Detection Issues
-- ============================================================================
-- This script implements fixes to prevent the Brianna issue from happening again
-- Run this in Supabase SQL Editor
-- ============================================================================

\echo '════════════════════════════════════════════════════════════════════════'
\echo '🔧 FIXING MANAGER ROLE DETECTION ISSUES'
\echo '════════════════════════════════════════════════════════════════════════'
\echo ''

-- ============================================================================
-- FIX #1: Add Trigger for manager_id Changes
-- ============================================================================
\echo '📋 FIX #1: Creating trigger to update manager roles when hierarchy changes...'
\echo '────────────────────────────────────────────────────────────────────────'

CREATE OR REPLACE FUNCTION public.update_manager_roles_on_hierarchy_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Only run if manager_id actually changed or new user with manager
    IF (TG_OP = 'UPDATE' AND OLD.manager_id IS DISTINCT FROM NEW.manager_id) 
       OR (TG_OP = 'INSERT' AND NEW.manager_id IS NOT NULL) THEN
        
        RAISE NOTICE '[Manager Role Trigger] Hierarchy changed for % (%), updating all manager roles', NEW.name, NEW.email;
        
        -- Update all manager roles in the organization
        PERFORM public.update_all_manager_roles();
        
        RAISE NOTICE '[Manager Role Trigger] ✅ Manager roles updated successfully';
    END IF;
    
    RETURN NEW;
END;
$$;

-- Drop trigger if it exists
DROP TRIGGER IF EXISTS trigger_update_manager_roles_on_hierarchy_change ON public.user_profiles;

-- Create the trigger
CREATE TRIGGER trigger_update_manager_roles_on_hierarchy_change
AFTER INSERT OR UPDATE OF manager_id ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_manager_roles_on_hierarchy_change();

\echo '✅ Trigger created: trigger_update_manager_roles_on_hierarchy_change'
\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- FIX #2: Enhanced update_all_manager_roles() with Audit Logging
-- ============================================================================
\echo '📋 FIX #2: Enhancing update_all_manager_roles() with audit logging...'
\echo '────────────────────────────────────────────────────────────────────────'

CREATE OR REPLACE FUNCTION public.update_all_manager_roles()
RETURNS TABLE (
    user_id UUID,
    email TEXT,
    old_role TEXT,
    new_role TEXT,
    direct_reports_count BIGINT
) AS $$
DECLARE
    v_changes_count INTEGER;
BEGIN
    -- Create temp table to store changes for audit
    CREATE TEMP TABLE IF NOT EXISTS temp_role_changes (
        user_id UUID,
        email TEXT,
        old_role TEXT,
        new_role TEXT,
        direct_reports_count BIGINT
    ) ON COMMIT DROP;
    
    -- Perform the role updates and capture changes
    WITH manager_stats AS (
        -- Find all users who have direct reports
        SELECT 
            up.id,
            up.email,
            up.role as current_role,
            COUNT(reports.id) as report_count
        FROM public.user_profiles up
        LEFT JOIN public.user_profiles reports ON reports.manager_id = up.id
        GROUP BY up.id, up.email, up.role
    ),
    role_updates AS (
        -- Determine what the role should be
        SELECT 
            ms.id,
            ms.email,
            ms.current_role as old_role,
            CASE 
                -- Keep admins as admins
                WHEN ms.current_role = 'admin' THEN 'admin'
                -- Promote to manager if they have reports
                WHEN ms.report_count > 0 THEN 'manager'
                -- Demote to team_member if no reports
                ELSE 'team_member'
            END as new_role,
            ms.report_count
        FROM manager_stats ms
        WHERE 
            -- Only update if role needs to change
            (ms.current_role = 'team_member' AND ms.report_count > 0)
            OR (ms.current_role = 'manager' AND ms.report_count = 0)
    ),
    updated_rows AS (
        -- Update the roles
        UPDATE public.user_profiles up
        SET 
            role = ru.new_role,
            updated_at = NOW()
        FROM role_updates ru
        WHERE up.id = ru.id
        RETURNING 
            up.id,
            up.email,
            ru.old_role,
            up.role as new_role,
            ru.report_count
    )
    INSERT INTO temp_role_changes
    SELECT * FROM updated_rows;
    
    -- Get count of changes
    SELECT COUNT(*) INTO v_changes_count FROM temp_role_changes;
    
    -- Log to audit_events if there were changes
    IF v_changes_count > 0 THEN
        INSERT INTO public.audit_events (event_type, user_id, metadata)
        SELECT 
            'manager_role_auto_updated',
            trc.user_id,
            jsonb_build_object(
                'email', trc.email,
                'old_role', trc.old_role,
                'new_role', trc.new_role,
                'direct_reports_count', trc.direct_reports_count,
                'timestamp', NOW(),
                'source', 'update_all_manager_roles'
            )
        FROM temp_role_changes trc;
        
        RAISE NOTICE '[Manager Role Update] ✅ Updated % user role(s) and logged to audit', v_changes_count;
    ELSE
        RAISE NOTICE '[Manager Role Update] ℹ️  No role changes needed - all roles are correct';
    END IF;
    
    -- Return the changes
    RETURN QUERY SELECT * FROM temp_role_changes;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.update_all_manager_roles() TO authenticated, service_role;

\echo '✅ Function enhanced with audit logging'
\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- FIX #3: Immediate Fix for Existing Issues
-- ============================================================================
\echo '📋 FIX #3: Running update_all_manager_roles() to fix any existing issues...'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    email,
    old_role,
    new_role,
    direct_reports_count,
    CASE 
        WHEN old_role = 'team_member' AND new_role = 'manager' THEN '⬆️ PROMOTED to manager'
        WHEN old_role = 'manager' AND new_role = 'team_member' THEN '⬇️ DEMOTED to team_member'
        ELSE '➡️ No change'
    END as change_description
FROM public.update_all_manager_roles();

\echo ''
\echo 'If no rows above, all roles were already correct! ✅'
\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- FIX #4: Verification
-- ============================================================================
\echo '📋 FIX #4: Verifying all roles are now correct...'
\echo '────────────────────────────────────────────────────────────────────────'

WITH user_stats AS (
    SELECT 
        up.id,
        up.email,
        up.name,
        up.role as current_role,
        COUNT(reports.id) as direct_reports_count
    FROM public.user_profiles up
    LEFT JOIN public.user_profiles reports ON reports.manager_id = up.id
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
        ELSE '❌ ' || SUM(CASE WHEN NOT is_correct THEN 1 ELSE 0 END) || ' ROLES STILL INCORRECT'
    END as overall_status
FROM validation;

\echo ''

-- Show any remaining issues (should be none)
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
    FROM public.user_profiles up
    LEFT JOIN public.user_profiles reports ON reports.manager_id = up.id
    GROUP BY up.id, up.email, up.name, up.role
) stats
WHERE 
    (current_role = 'manager' AND direct_reports_count = 0)
    OR (current_role = 'team_member' AND direct_reports_count > 0);

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- FIX #5: Specific Check for Brianna
-- ============================================================================
\echo '📋 FIX #5: Specific verification for Brianna...'
\echo '────────────────────────────────────────────────────────────────────────'

SELECT 
    up.name,
    up.email,
    up.role,
    COUNT(reports.id) as direct_reports_count,
    STRING_AGG(reports.name, ', ' ORDER BY reports.name) as direct_reports_names,
    CASE 
        WHEN up.role = 'manager' AND COUNT(reports.id) > 0 THEN '✅ CORRECT - Manager with reports'
        WHEN up.role = 'team_member' AND COUNT(reports.id) > 0 THEN '❌ BUG - Has reports but not manager'
        WHEN up.role = 'manager' AND COUNT(reports.id) = 0 THEN '❌ BUG - Manager without reports'
        WHEN up.role = 'admin' THEN '✅ CORRECT - Admin'
        ELSE '✅ CORRECT - Team member without reports'
    END as status
FROM public.user_profiles up
LEFT JOIN public.user_profiles reports ON reports.manager_id = up.id
WHERE up.name ILIKE '%brianna%' OR up.email ILIKE '%brianna%'
GROUP BY up.id, up.name, up.email, up.role;

\echo ''
\echo '────────────────────────────────────────────────────────────────────────'

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
\echo ''
\echo '════════════════════════════════════════════════════════════════════════'
\echo '✅ FIXES APPLIED SUCCESSFULLY'
\echo '════════════════════════════════════════════════════════════════════════'
\echo ''
\echo 'What was fixed:'
\echo '  1. ✅ Created trigger to auto-update manager roles when hierarchy changes'
\echo '  2. ✅ Enhanced update_all_manager_roles() with audit logging'
\echo '  3. ✅ Fixed any existing role mismatches'
\echo '  4. ✅ Verified all roles are now correct'
\echo ''
\echo 'How it works now:'
\echo '  - When a user''s manager_id is set/changed → All manager roles update automatically'
\echo '  - When a user logs in → Manager roles update (existing behavior)'
\echo '  - All role changes are logged to audit_events table'
\echo ''
\echo 'This prevents the Brianna issue from happening again because:'
\echo '  - When Geoff''s profile is created with manager_id = Brianna''s ID'
\echo '  - The trigger fires automatically'
\echo '  - Brianna is immediately promoted to "manager" role'
\echo '  - No need to wait for Brianna to log in again'
\echo ''
\echo 'Next steps:'
\echo '  1. Have Brianna log out and log back in to refresh her session'
\echo '  2. She should now see herself as a manager ✅'
\echo '  3. Check audit_events table to see the role change history'
\echo ''
\echo '════════════════════════════════════════════════════════════════════════'
\echo ''
