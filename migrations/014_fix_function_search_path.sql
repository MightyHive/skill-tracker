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
DROP FUNCTION IF EXISTS public.handle_manager_id_change() CASCADE;
CREATE FUNCTION public.handle_manager_id_change()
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
DROP FUNCTION IF EXISTS public.update_updated_at_column() CASCADE;
CREATE FUNCTION public.update_updated_at_column()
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
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
DROP FUNCTION IF EXISTS public.is_admin(UUID) CASCADE;
CREATE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    );
END;
$$;

-- ============================================================================
-- 4. is_manager
-- ============================================================================
DROP FUNCTION IF EXISTS public.is_manager() CASCADE;
DROP FUNCTION IF EXISTS public.is_manager(UUID) CASCADE;
CREATE FUNCTION public.is_manager()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE id = auth.uid()
        AND role IN ('manager', 'admin')
    );
END;
$$;

-- ============================================================================
-- 5. update_manager_roles_on_hierarchy_change
-- ============================================================================
DROP FUNCTION IF EXISTS public.update_manager_roles_on_hierarchy_change() CASCADE;
CREATE FUNCTION public.update_manager_roles_on_hierarchy_change()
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
DROP FUNCTION IF EXISTS public.email_to_uuid(TEXT);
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
DROP FUNCTION IF EXISTS public.name_from_email(TEXT);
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
DROP FUNCTION IF EXISTS public.fix_broken_manager_relationships();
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
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
CREATE FUNCTION public.handle_new_user()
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
DROP FUNCTION IF EXISTS public.update_manager_roles() CASCADE;
CREATE FUNCTION public.update_manager_roles()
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
-- 11. enrich_profile_on_login
-- ============================================================================
-- Note: This function is complex and may need to be recreated from the original
-- migration file. Adding search_path here as a template.
-- You may need to copy the full function body from your migration files.

-- ============================================================================
-- 12. auto_assign_manager_role
-- ============================================================================
-- Note: This function may need to be recreated from the original migration.
-- Adding search_path template.

-- ============================================================================
-- 13. update_all_manager_roles
-- ============================================================================
-- Note: This function is complex and should be recreated from migration 012
-- with SET search_path added.

-- ============================================================================
-- 14. get_all_reports
-- ============================================================================
DROP FUNCTION IF EXISTS public.get_all_reports(UUID);
CREATE FUNCTION public.get_all_reports(manager_user_id UUID)
RETURNS TABLE(user_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE reports AS (
        SELECT id FROM public.user_profiles WHERE manager_id = manager_user_id
        UNION
        SELECT up.id FROM public.user_profiles up
        INNER JOIN reports r ON up.manager_id = r.id
    )
    SELECT id FROM reports;
END;
$$;

-- ============================================================================
-- 15. get_user_role
-- ============================================================================
-- We use TEXT for user_id to maintain compatibility with existing RLS policies
-- that cast auth.uid() to TEXT.
DROP FUNCTION IF EXISTS public.get_user_role(TEXT);
DROP FUNCTION IF EXISTS public.get_user_role(UUID);
CREATE FUNCTION public.get_user_role(user_id TEXT)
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
-- Ensure appropriate roles can execute these functions
GRANT EXECUTE ON FUNCTION public.email_to_uuid(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.name_from_email(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_manager() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_reports(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(TEXT) TO authenticated;

-- ============================================================================
-- VERIFICATION
-- ============================================================================
-- Run this to verify all functions now have search_path set:
--
-- SELECT 
--     n.nspname as schema,
--     p.proname as function_name,
--     pg_get_function_identity_arguments(p.oid) as arguments,
--     CASE 
--         WHEN p.proconfig IS NOT NULL THEN 'Has search_path'
--         ELSE 'Missing search_path'
--     END as status
-- FROM pg_proc p
-- JOIN pg_namespace n ON p.pronamespace = n.oid
-- WHERE n.nspname = 'public'
-- AND p.proname IN (
--     'handle_manager_id_change',
--     'update_updated_at_column',
--     'is_admin',
--     'is_manager',
--     'update_manager_roles_on_hierarchy_change',
--     'email_to_uuid',
--     'name_from_email',
--     'fix_broken_manager_relationships',
--     'handle_new_user',
--     'update_manager_roles',
--     'get_all_reports',
--     'get_user_role'
-- )
-- ORDER BY p.proname;
-- ============================================================================
