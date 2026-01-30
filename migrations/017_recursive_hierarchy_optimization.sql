-- ============================================================================
-- Migration 017: Recursive Hierarchy Functions/Views
-- ============================================================================
-- These functions provide efficient ways to query the organizational hierarchy
-- without multiple N+1 roundtrips from the application.
-- ============================================================================

-- OR REPLACE to allow updates
-- 1. get_manager_chain: Returns the upward path of managers for a user
DROP FUNCTION IF EXISTS public.get_manager_chain(UUID);
CREATE FUNCTION public.get_manager_chain(target_user_id UUID)
RETURNS TABLE (
    id UUID,
    name TEXT,
    email TEXT,
    title TEXT,
    role TEXT,
    manager_id UUID,
    depth INTEGER
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE manager_chain AS (
        -- Base case: the direct manager of the user
        SELECT up.id, up.name, up.email, up.title, up.role, up.manager_id, 1 as depth
        FROM public.user_profiles up
        JOIN public.user_profiles target ON target.manager_id = up.id
        WHERE target.id = target_user_id
        
        UNION ALL
        
        -- Recursive case: the manager of the current manager
        SELECT up.id, up.name, up.email, up.title, up.role, up.manager_id, mc.depth + 1
        FROM public.user_profiles up
        INNER JOIN manager_chain mc ON up.id = mc.manager_id
        WHERE mc.depth < 20 -- Prevent infinite loops
    )
    SELECT * FROM manager_chain
    ORDER BY depth ASC;
END;
$$;

-- 2. get_downline_with_depth: Returns all reports with their distance from manager
DROP FUNCTION IF EXISTS public.get_downline_with_depth(UUID);
CREATE FUNCTION public.get_downline_with_depth(manager_user_id UUID)
RETURNS TABLE (
    user_id UUID,
    depth INTEGER
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE reports AS (
        -- Base case: direct reports
        SELECT id as user_id, 1 as depth
        FROM public.user_profiles
        WHERE manager_id = manager_user_id
        
        UNION ALL
        
        -- Recursive case: reports of reports
        SELECT up.id, r.depth + 1
        FROM public.user_profiles up
        INNER JOIN reports r ON up.manager_id = r.user_id
    )
    SELECT * FROM reports;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.get_manager_chain(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_downline_with_depth(UUID) TO authenticated;

-- Success message
SELECT 'Migration 017 completed: Hierarchical query performance optimized!' AS status;
