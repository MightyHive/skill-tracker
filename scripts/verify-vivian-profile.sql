-- ============================================================================
-- VERIFY PROFILE ENRICHMENT FIX
-- ============================================================================
-- Purpose: Check if Vivian's profile exists and will be enriched on next login
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Step 1: Check if Vivian's profile exists
SELECT 
    id,
    email,
    name,
    title,
    department,
    team,
    region,
    country,
    employee_id,
    manager_id,
    manager_name,
    profile_completeness,
    last_login_at,
    created_at
FROM public.user_profiles
WHERE email ILIKE '%vivian%'
ORDER BY created_at DESC;

-- Step 2: Check if Vivian exists in BigQuery data
SELECT 
    employee_id,
    email,
    title,
    department,
    team,
    manager_name,
    manager_email,
    region,
    country
FROM public.remote_employee_data
WHERE email ILIKE '%vivian%'
LIMIT 5;

-- Step 3: Verify the enrichment function exists
SELECT 
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'enrich_profile_on_login';

-- Step 4: Check enrichment trigger exists
SELECT 
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created'
  AND event_object_schema = 'auth';

-- ============================================================================
-- MANUAL TEST: Simulate enrichment for Vivian
-- ============================================================================
-- If you want to test enrichment NOW without waiting for login:
-- 
-- 1. Get Vivian's user ID from the first query above
-- 2. Replace 'USER_ID_HERE' and 'vivian.email@monks.com' below
-- 3. Uncomment and run:
--
-- SELECT enrich_profile_on_login(
--     'USER_ID_HERE'::UUID,
--     'vivian.email@monks.com'
-- );
--
-- 4. Re-run Step 1 to verify enrichment worked
-- ============================================================================

-- Step 5: Check all users with low profile completeness
SELECT 
    email,
    name,
    profile_completeness,
    title,
    department,
    last_login_at,
    created_at
FROM public.user_profiles
WHERE profile_completeness < 50
ORDER BY last_login_at DESC NULLS LAST;
