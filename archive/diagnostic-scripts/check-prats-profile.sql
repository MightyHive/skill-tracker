-- ============================================================================
-- DIAGNOSE PRATS PROFILE ISSUE
-- ============================================================================
-- Purpose: Check Prats's profile and BigQuery data
-- ============================================================================

-- Step 1: Find Prats's profile in user_profiles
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
    role,
    last_login_at,
    created_at,
    updated_at
FROM public.user_profiles
WHERE email ILIKE '%prats%' OR name ILIKE '%prats%'
ORDER BY created_at DESC;

-- Step 2: Check if Prats exists in BigQuery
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
WHERE email ILIKE '%prats%'
LIMIT 10;

-- Step 3: Check auth.users for Prats
SELECT 
    id,
    email,
    created_at,
    last_sign_in_at,
    raw_user_meta_data->>'name' as metadata_name,
    raw_user_meta_data->>'avatar_url' as avatar
FROM auth.users
WHERE email ILIKE '%prats%'
ORDER BY created_at DESC;
