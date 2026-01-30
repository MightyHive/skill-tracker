-- ============================================================================
-- Migration: Fix Function Search Path Security Warnings
-- ============================================================================
-- This migration adds SET search_path to all functions to prevent
-- search_path injection attacks.
--
-- Security Issue: Functions without explicit search_path can be vulnerable
-- to search_path injection attacks where malicious schemas are prepended.
--
-- Solution: Add "SET search_path = public, pg_temp" to all function definitions
-- This ensures functions only look in the public schema and temporary objects.
-- ============================================================================

-- ============================================================================
-- 1. handle_manager_id_change
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_manager_id_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- Call the function to update manager roles when hierarchy changes
    PERFORM public.update_all_manager_roles();
    RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. update_updated_at_column
-- ============================================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. is_admin
-- ============================================================================
-- We keep the user_id parameter to match original signature and prevent RLS breakages
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE id = user_id
        AND role = 'admin'
    );
END;
$$;

-- ============================================================================
-- 4. is_manager
-- ============================================================================
-- We keep the user_id parameter to match original signature and prevent RLS breakages
CREATE OR REPLACE FUNCTION public.is_manager(user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE id = user_id
        AND role IN ('manager', 'admin')
    );
END;
$$;

-- ============================================================================
-- 5. update_manager_roles_on_hierarchy_change
-- ============================================================================
CREATE OR REPLACE FUNCTION public.update_manager_roles_on_hierarchy_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM public.update_all_manager_roles();
    RETURN NEW;
END;
$$;

-- ============================================================================
-- 6. email_to_uuid
-- ============================================================================
-- Safe to DROP as it's a utility function with no schema dependencies
DROP FUNCTION IF EXISTS public.email_to_uuid(TEXT) CASCADE;
CREATE FUNCTION public.email_to_uuid(email TEXT)
RETURNS UUID
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
    namespace UUID := '6ba7b810-9dad-11d1-80b4-00c04fd430c8'; -- DNS namespace UUID
BEGIN
    RETURN uuid_generate_v5(namespace, LOWER(email));
END;
$$;

-- ============================================================================
-- 7. name_from_email
-- ============================================================================
-- Safe to DROP as it's a utility function with no schema dependencies
DROP FUNCTION IF EXISTS public.name_from_email(TEXT) CASCADE;
CREATE FUNCTION public.name_from_email(email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
    local_part TEXT;
    name_parts TEXT[];
    formatted_name TEXT;
BEGIN
    local_part := SPLIT_PART(email, '@', 1);
    name_parts := STRING_TO_ARRAY(local_part, '.');
    
    formatted_name := ARRAY_TO_STRING(
        ARRAY(
            SELECT INITCAP(part)
            FROM UNNEST(name_parts) AS part
        ),
        ' '
    );
    
    RETURN formatted_name;
END;
$$;

-- ============================================================================
-- 8. fix_broken_manager_relationships
-- ============================================================================
-- Safe to DROP as it's a utility function
DROP FUNCTION IF EXISTS public.fix_broken_manager_relationships() CASCADE;
CREATE FUNCTION public.fix_broken_manager_relationships()
RETURNS TABLE(fixed_count INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_fixed_count INTEGER := 0;
BEGIN
    UPDATE public.user_profiles up
    SET manager_id = (
        SELECT id 
        FROM public.user_profiles mp
        WHERE LOWER(mp.email) = LOWER(up.manager_name)
        OR LOWER(mp.name) = LOWER(up.manager_name)
        LIMIT 1
    )
    WHERE up.manager_name IS NOT NULL
    AND up.manager_id IS NULL;
    
    GET DIAGNOSTICS v_fixed_count = ROW_COUNT;
    RETURN QUERY SELECT v_fixed_count;
END;
$$;

-- ============================================================================
-- 9. handle_new_user
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.user_profiles (id, email, name, role, profile_completeness)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'name', public.name_from_email(NEW.email)),
        'team_member',
        0
    )
    ON CONFLICT (id) DO NOTHING;
    
    RETURN NEW;
END;
$$;

-- ============================================================================
-- 10. update_manager_roles
-- ============================================================================
CREATE OR REPLACE FUNCTION public.update_manager_roles()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM public.update_all_manager_roles();
END;
$$;

-- ============================================================================
-- 14. get_all_reports
-- ============================================================================
-- We MUST match the returns type exactly to avoid breaking RLS policies
-- Signature: RETURNS TABLE (user_id UUID, level INTEGER)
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
    SELECT id, level FROM reports;
END;
$$;

-- ============================================================================
-- 15. get_user_role
-- ============================================================================
-- We keep TEXT for user_id to maintain compatibility with existing RLS policies
-- that cast auth.uid() to TEXT. 
-- Using CREATE OR REPLACE to avoid dependency issues.
CREATE OR REPLACE FUNCTION public.get_user_role(user_id TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    user_role TEXT;
BEGIN
    SELECT role INTO user_role
    FROM public.user_profiles
    WHERE id::TEXT = user_id;
    
    RETURN COALESCE(user_role, 'team_member');
END;
$$;

-- ============================================================================
-- 16. Grant Permissions
-- ============================================================================
GRANT EXECUTE ON FUNCTION public.email_to_uuid(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.name_from_email(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_manager(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_reports(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fix_broken_manager_relationships() TO authenticated;
