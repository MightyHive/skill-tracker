-- ============================================================================
-- DATA RECOVERY: Recreate User Profiles from auth.users
-- ============================================================================
-- Good news: auth.users table was NOT touched by the migration!
-- All user accounts still exist in Supabase Auth
-- This script recreates their profiles in user_profiles table
-- ============================================================================

-- ============================================================================
-- STEP 1: Check existing auth.users
-- ============================================================================

-- See all users that still exist in Supabase Auth
SELECT 
  id,
  email,
  raw_user_meta_data->>'name' as name,
  raw_user_meta_data->>'avatar_url' as avatar,
  raw_user_meta_data->>'picture' as picture,
  created_at,
  last_sign_in_at
FROM auth.users
WHERE email LIKE '%@monks.com'
ORDER BY created_at;

-- How many users do we have?
SELECT COUNT(*) as total_auth_users FROM auth.users WHERE email LIKE '%@monks.com';

-- ============================================================================
-- STEP 2: Recreate user profiles from auth.users
-- ============================================================================

-- This will create a profile for every user in auth.users
INSERT INTO user_profiles (
  id,
  email,
  name,
  image,
  role,
  email_verified,
  created_at
)
SELECT 
  id,
  email,
  COALESCE(raw_user_meta_data->>'name', SPLIT_PART(email, '@', 1)) as name,
  COALESCE(raw_user_meta_data->>'avatar_url', raw_user_meta_data->>'picture') as image,
  'team_member' as role,  -- Default role, you'll need to update admins manually
  TRUE as email_verified,
  created_at
FROM auth.users
WHERE email LIKE '%@monks.com'
ON CONFLICT (id) DO NOTHING;

-- Check how many profiles were created
SELECT COUNT(*) as recreated_profiles FROM user_profiles;

-- ============================================================================
-- STEP 3: Manually assign admin/manager roles
-- ============================================================================

-- You'll need to manually set admin users
-- Replace with actual admin emails:

UPDATE user_profiles 
SET role = 'admin' 
WHERE email IN (
  'yoann.leny@monks.com'
  -- Add other admin emails here
);

-- Set managers (if you know who they are)
-- UPDATE user_profiles 
-- SET role = 'manager' 
-- WHERE email IN (
--   'manager1@monks.com',
--   'manager2@monks.com'
-- );

-- ============================================================================
-- STEP 4: Verify recovered users
-- ============================================================================

SELECT 
  id,
  email,
  name,
  role,
  created_at
FROM user_profiles
ORDER BY created_at;

-- Show summary
SELECT 
  role,
  COUNT(*) as count
FROM user_profiles
GROUP BY role
ORDER BY role;

-- ============================================================================
-- IMPORTANT NOTES
-- ============================================================================

-- ✅ RECOVERED:
-- - User accounts (from auth.users)
-- - Email addresses
-- - Names
-- - Profile images

-- ❌ LOST (cannot recover without backup):
-- - User titles, teams, departments
-- - Manager relationships
-- - User skills and proficiency ratings
-- - Certifications
-- - Custom employee IDs
-- - Profile completeness scores

-- These will need to be re-entered by users or re-imported if you have the data elsewhere
