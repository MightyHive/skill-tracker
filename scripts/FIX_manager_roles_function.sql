-- ============================================================================
-- FIX: Update manager roles function with correct return types
-- ============================================================================
-- This fixes the type mismatch error (BIGINT vs INTEGER)
-- ============================================================================

-- Drop and recreate with correct types
DROP FUNCTION IF EXISTS public.update_all_manager_roles();

CREATE OR REPLACE FUNCTION public.update_all_manager_roles()
RETURNS TABLE (
    user_id UUID,
    email TEXT,
    old_role TEXT,
    new_role TEXT,
    direct_reports_count BIGINT  -- FIXED: Changed from INTEGER to BIGINT
) AS $$
BEGIN
    RETURN QUERY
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
    )
    -- Update the roles
    UPDATE public.user_profiles up
    SET 
        role = ru.new_role,
        updated_at = NOW()
    FROM role_updates ru
    WHERE up.id = ru.id
    RETURNING 
        up.id as user_id,
        up.email,
        ru.old_role,
        up.role as new_role,
        ru.report_count as direct_reports_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.update_all_manager_roles() TO authenticated, service_role;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ FIXED: update_all_manager_roles() function';
  RAISE NOTICE '';
  RAISE NOTICE '🔧 Change made:';
  RAISE NOTICE '   - direct_reports_count: INTEGER → BIGINT';
  RAISE NOTICE '   - This matches the return type of COUNT()';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Function is now ready to use';
  RAISE NOTICE '';
END $$;
