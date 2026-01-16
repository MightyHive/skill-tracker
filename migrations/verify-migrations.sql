-- Verify if Migration 003 (RLS Circular Dependency Fix) has been applied
-- Run this in Supabase SQL Editor to check migration status

-- Check 1: Verify the helper function exists
SELECT 
    'get_user_role function' AS check_name,
    EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname = 'get_user_role' 
        AND pronamespace = 'public'::regnamespace
    ) as is_applied;

-- Check 2: Verify the function has correct signature
SELECT 
    'get_user_role signature' AS check_name,
    p.proname AS function_name,
    pg_get_function_arguments(p.oid) AS arguments,
    pg_get_function_result(p.oid) AS return_type,
    p.prosecdef AS is_security_definer
FROM pg_proc p
WHERE p.proname = 'get_user_role'
AND p.pronamespace = 'public'::regnamespace;

-- Check 3: Verify RLS policies reference the helper function
SELECT 
    schemaname,
    tablename,
    policyname,
    CASE 
        WHEN qual::text LIKE '%get_user_role%' THEN 'Uses helper function ✓'
        ELSE 'May have circular dependency ⚠'
    END as policy_status,
    qual::text as policy_definition
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('user_profiles', 'skill_catalog', 'user_skills', 'user_certifications')
ORDER BY tablename, policyname;

-- Check 4: Test the helper function works
SELECT 
    'Helper function test' AS check_name,
    public.get_user_role(auth.uid()::TEXT) AS current_user_role;

-- Summary
SELECT 
    'Migration 003 Status' AS summary,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_proc 
            WHERE proname = 'get_user_role' 
            AND pronamespace = 'public'::regnamespace
            AND prosecdef = true
        ) THEN '✓ APPLIED - RLS circular dependency fix is active'
        ELSE '✗ NOT APPLIED - Migration 003 needs to be run!'
    END as status;
