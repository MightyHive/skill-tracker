-- ============================================================================
-- MIGRATION 004b: DATA MIGRATION FROM OLD TO NEW SCHEMA
-- ============================================================================
-- This script migrates existing data from TEXT-based IDs to UUID-based schema
-- Run AFTER migration 004_clean_auth_rebuild.sql
-- ============================================================================

-- ============================================================================
-- STEP 1: BACKUP OLD DATA (if tables still exist)
-- ============================================================================

-- Create temporary backup tables
DO $$
BEGIN
  -- Check if old user_profiles exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'id' AND data_type = 'text'
  ) THEN
    -- Backup exists, migrate data
    RAISE NOTICE 'Found old schema with TEXT IDs, proceeding with migration...';
    
    -- This scenario means you need to manually backup before running 004
    RAISE EXCEPTION 'Please backup your data first! Run: pg_dump or export from Supabase dashboard';
  ELSE
    RAISE NOTICE 'Clean install detected - no data migration needed';
  END IF;
END $$;

-- ============================================================================
-- STEP 2: IF YOU HAVE EXISTING DATA, USE THIS MANUAL MIGRATION
-- ============================================================================

-- Instructions for manual migration:
-- 1. Export existing data from Supabase dashboard
-- 2. Transform TEXT IDs to UUIDs in your export
-- 3. Import using the SQL below

-- Example: If you have existing users, insert them manually
-- IMPORTANT: Make sure the user exists in auth.users first!

/*
-- Template for migrating existing users:
INSERT INTO user_profiles (
  id,  -- This must match an existing UUID from auth.users
  email,
  name,
  image,
  role,
  title,
  team,
  department,
  country,
  region,
  manager_id,
  employee_id,
  email_verified,
  profile_completeness,
  last_login_at,
  created_at
) VALUES
  (
    'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'::UUID,  -- Real UUID from auth.users
    'user@monks.com',
    'User Name',
    'https://example.com/avatar.jpg',
    'team_member',  -- or 'manager', 'admin'
    'Software Engineer',
    'Engineering',
    'Technology',
    'United States',
    'NAMER',
    NULL,  -- manager_id as UUID or NULL
    'EMP001',
    TRUE,
    75,
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  name = EXCLUDED.name,
  image = EXCLUDED.image,
  role = EXCLUDED.role,
  title = EXCLUDED.title,
  team = EXCLUDED.team,
  department = EXCLUDED.department,
  country = EXCLUDED.country,
  region = EXCLUDED.region,
  manager_id = EXCLUDED.manager_id,
  employee_id = EXCLUDED.employee_id,
  updated_at = NOW();
*/

-- ============================================================================
-- STEP 3: CREATE FIRST ADMIN USER (CRITICAL!)
-- ============================================================================

-- After migration 004, you MUST create at least one admin user
-- Option 1: Update existing user to admin
-- Find your user ID from auth.users first:

-- SELECT id, email FROM auth.users WHERE email = 'your.email@monks.com';

-- Then update their role:
-- UPDATE user_profiles 
-- SET role = 'admin' 
-- WHERE id = 'your-uuid-from-above'::UUID;

-- Option 2: Create admin during first signup
-- Just sign up normally, then run the UPDATE above

-- Example for yoann.leny@monks.com (update with your actual UUID):
/*
UPDATE user_profiles 
SET role = 'admin' 
WHERE email = 'yoann.leny@monks.com';
*/

-- ============================================================================
-- STEP 4: VERIFY MIGRATION
-- ============================================================================

-- Check user count
SELECT COUNT(*) as total_users FROM user_profiles;

-- Check admin users
SELECT id, email, name, role 
FROM user_profiles 
WHERE role = 'admin';

-- Check data types are correct
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'user_profiles'
AND column_name IN ('id', 'manager_id')
ORDER BY ordinal_position;

-- Verify email domain constraint
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'user_profiles'::regclass
AND conname LIKE '%email%';

-- ============================================================================
-- STEP 5: TEST RLS POLICIES
-- ============================================================================

-- Test as regular user (replace with actual UUID)
-- SET ROLE authenticated;
-- SET request.jwt.claims.sub = 'your-user-uuid';
-- SELECT * FROM user_profiles WHERE id = 'your-user-uuid'::UUID;
-- RESET ROLE;

-- Test admin check function
SELECT auth.is_admin(id) as is_admin, email, role
FROM user_profiles
LIMIT 5;

-- Test manager check function
SELECT auth.is_manager(id) as is_manager, email, role
FROM user_profiles
LIMIT 5;

-- ============================================================================
-- STEP 6: CLEAN UP (OPTIONAL)
-- ============================================================================

-- Remove old migration files after confirming everything works
-- DROP FUNCTION IF EXISTS public.get_user_role(TEXT);

-- ============================================================================
-- MIGRATION CHECKLIST
-- ============================================================================

/*
Before running this migration:
□ Backup your database (Supabase dashboard → Database → Backups)
□ Export user data if migrating from old schema
□ Confirm you have at least one admin email ready

After running this migration:
□ At least one user has role = 'admin'
□ All user IDs are UUIDs
□ Email domain constraint is active
□ RLS policies are working (test with SELECT queries)
□ Update backend code to use UUID types
□ Remove old migration files (001, 002, 003)

Test checklist:
□ Can sign up with @monks.com email
□ Cannot sign up with non-@monks.com email  
□ Admin can see all users
□ Regular user can only see own profile
□ Manager can see their reports
□ Audit events are being logged
*/

SELECT 'Data migration guide completed!' AS status;
SELECT 'Remember to create at least one admin user!' AS reminder;
