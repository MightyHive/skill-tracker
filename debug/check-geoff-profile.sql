-- Check Geoff's profile and authentication status
-- Run this in Supabase SQL Editor

-- 1. Find Geoff's profile
SELECT 
    id,
    email,
    name,
    role,
    title,
    team,
    department,
    manager_id,
    profile_completeness,
    created_at
FROM user_profiles
WHERE name ILIKE '%geoff%' OR email ILIKE '%geoff%';

-- 2. Check if Geoff has direct reports (confirming manager status)
SELECT 
    up.name as manager_name,
    up.email as manager_email,
    up.role as manager_role,
    COUNT(reports.id) as direct_reports_count,
    STRING_AGG(reports.name, ', ') as direct_reports
FROM user_profiles up
LEFT JOIN user_profiles reports ON reports.manager_id = up.id
WHERE up.name ILIKE '%geoff%' OR up.email ILIKE '%geoff%'
GROUP BY up.id, up.name, up.email, up.role;

-- 3. Check auth.users table to see if Geoff's auth record exists
SELECT 
    id,
    email,
    created_at,
    last_sign_in_at,
    email_confirmed_at,
    banned_until,
    deleted_at
FROM auth.users
WHERE email ILIKE '%geoff%';

-- 4. Check for any RLS policy issues
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'user_profiles';
