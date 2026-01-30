-- ============================================================================
-- Migration 018: Fix get_all_reports RPC Bug
-- ============================================================================
-- Fixes a column name mismatch in the recursive hierarchy function that was
-- causing team views to appear empty for managers and admins.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_all_reports(manager_user_id UUID)
RETURNS TABLE(user_id UUID, level INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE reports AS (
        -- Base case: direct reports
        SELECT id as user_id, 1 as level
        FROM public.user_profiles
        WHERE manager_id = manager_user_id
        
        UNION ALL
        
        -- Recursive case: reports of reports
        SELECT up.id, r.level + 1
        FROM public.user_profiles up
        INNER JOIN reports r ON up.manager_id = r.user_id
    )
    SELECT r.user_id, r.level FROM reports r; -- Fixed: was selecting 'id' instead of 'user_id'
END;
$$;

-- Grant permissions again to be absolutely sure
GRANT EXECUTE ON FUNCTION public.get_all_reports(UUID) TO authenticated;

-- Success message
SELECT 'Migration 018 completed: get_all_reports bug fixed!' AS status;
