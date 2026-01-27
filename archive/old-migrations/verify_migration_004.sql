-- ============================================================================
-- VERIFICATION SCRIPT FOR MIGRATION 004
-- ============================================================================
-- Run this after migration 004 to verify everything is set up correctly
-- All checks should return TRUE or expected results
-- ============================================================================

\echo ''
\echo '=========================================='
\echo 'Authentication System Verification'
\echo '=========================================='
\echo ''

-- ============================================================================
-- CHECK 1: Tables Exist
-- ============================================================================
\echo 'CHECK 1: Verifying all tables exist...'

DO $$
DECLARE
  table_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name IN (
    'user_profiles', 
    'skill_catalog', 
    'user_skills',
    'user_certifications', 
    'audit_events', 
    'admin_impersonation_sessions'
  );
  
  IF table_count = 6 THEN
    RAISE NOTICE '✅ All 6 tables exist';
  ELSE
    RAISE WARNING '❌ Only % of 6 tables exist!', table_count;
  END IF;
END $$;

-- ============================================================================
-- CHECK 2: Correct Data Types (UUID not TEXT)
-- ============================================================================
\echo ''
\echo 'CHECK 2: Verifying UUID data types...'

DO $$
DECLARE
  text_id_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO text_id_count
  FROM information_schema.columns
  WHERE table_schema = 'public'
  AND table_name = 'user_profiles'
  AND column_name IN ('id', 'manager_id')
  AND data_type = 'text';
  
  IF text_id_count = 0 THEN
    RAISE NOTICE '✅ All ID columns are UUID (not TEXT)';
  ELSE
    RAISE WARNING '❌ Found % TEXT ID columns (should be 0)!', text_id_count;
  END IF;
END $$;

-- Show actual data types
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name IN ('user_profiles', 'user_skills', 'user_certifications', 'audit_events', 'admin_impersonation_sessions')
AND column_name LIKE '%id%'
ORDER BY table_name, ordinal_position;

-- ============================================================================
-- CHECK 3: RLS Enabled
-- ============================================================================
\echo ''
\echo 'CHECK 3: Verifying RLS is enabled...'

DO $$
DECLARE
  rls_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO rls_count
  FROM pg_tables
  WHERE schemaname = 'public'
  AND rowsecurity = TRUE
  AND tablename IN (
    'user_profiles', 
    'skill_catalog', 
    'user_skills',
    'user_certifications', 
    'audit_events', 
    'admin_impersonation_sessions'
  );
  
  IF rls_count = 6 THEN
    RAISE NOTICE '✅ RLS enabled on all 6 tables';
  ELSE
    RAISE WARNING '❌ RLS only enabled on % of 6 tables!', rls_count;
  END IF;
END $$;

-- ============================================================================
-- CHECK 4: Helper Functions Exist
-- ============================================================================
\echo ''
\echo 'CHECK 4: Verifying helper functions exist...'

DO $$
DECLARE
  func_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO func_count
  FROM information_schema.routines
  WHERE routine_schema IN ('auth', 'public')
  AND routine_name IN (
    'is_admin',
    'is_manager',
    'handle_new_user',
    'get_all_reports',
    'auto_assign_manager_role',
    'update_updated_at_column'
  );
  
  IF func_count >= 6 THEN
    RAISE NOTICE '✅ All helper functions exist';
  ELSE
    RAISE WARNING '❌ Only % of 6 functions exist!', func_count;
  END IF;
END $$;

-- List actual functions
SELECT 
  routine_schema,
  routine_name,
  data_type AS return_type
FROM information_schema.routines
WHERE routine_schema IN ('auth', 'public')
AND routine_name IN (
  'is_admin',
  'is_manager', 
  'handle_new_user',
  'get_all_reports',
  'auto_assign_manager_role',
  'update_updated_at_column'
)
ORDER BY routine_schema, routine_name;

-- ============================================================================
-- CHECK 5: RLS Policies Count
-- ============================================================================
\echo ''
\echo 'CHECK 5: Verifying RLS policies...'

SELECT 
  schemaname,
  tablename,
  COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY schemaname, tablename
ORDER BY tablename;

-- Expected counts:
-- user_profiles: 4 policies (select, insert, update, delete)
-- skill_catalog: 2 policies (select, write)
-- user_skills: 4 policies (select, insert, update, delete)
-- user_certifications: 4 policies (select, insert, update, delete)
-- audit_events: 2 policies (select, insert)
-- admin_impersonation_sessions: 2 policies (select, write)

-- ============================================================================
-- CHECK 6: Email Domain Constraint
-- ============================================================================
\echo ''
\echo 'CHECK 6: Verifying email domain constraint...'

DO $$
DECLARE
  constraint_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'user_profiles'::regclass
    AND conname LIKE '%email%'
  ) INTO constraint_exists;
  
  IF constraint_exists THEN
    RAISE NOTICE '✅ Email domain constraint exists';
  ELSE
    RAISE WARNING '❌ Email domain constraint missing!';
  END IF;
END $$;

-- Show constraint definition
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'user_profiles'::regclass
AND conname LIKE '%email%';

-- ============================================================================
-- CHECK 7: Triggers
-- ============================================================================
\echo ''
\echo 'CHECK 7: Verifying triggers...'

SELECT 
  trigger_name,
  event_object_table,
  action_timing,
  event_manipulation
FROM information_schema.triggers
WHERE event_object_schema = 'public'
AND event_object_table IN (
  'user_profiles',
  'user_skills', 
  'user_certifications'
)
ORDER BY event_object_table, trigger_name;

-- Expected triggers:
-- auth.users: on_auth_user_created
-- user_profiles: update_user_profiles_updated_at, update_manager_role_on_profile_update
-- user_skills: update_user_skills_updated_at
-- user_certifications: update_user_certifications_updated_at

-- ============================================================================
-- CHECK 8: Default Skills
-- ============================================================================
\echo ''
\echo 'CHECK 8: Verifying default skills...'

SELECT COUNT(*) as skill_count FROM skill_catalog;

-- Should have at least 20 default skills

-- ============================================================================
-- CHECK 9: Active Users
-- ============================================================================
\echo ''
\echo 'CHECK 9: Checking for users...'

SELECT 
  COUNT(*) as total_users,
  COUNT(*) FILTER (WHERE role = 'admin') as admin_count,
  COUNT(*) FILTER (WHERE role = 'manager') as manager_count,
  COUNT(*) FILTER (WHERE role = 'team_member') as team_member_count
FROM user_profiles;

-- ============================================================================
-- CHECK 10: Test Helper Functions
-- ============================================================================
\echo ''
\echo 'CHECK 10: Testing helper functions...'

-- Test is_admin (should not error)
DO $$
BEGIN
  PERFORM auth.is_admin(auth.uid());
  RAISE NOTICE '✅ auth.is_admin() function works';
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING '❌ auth.is_admin() failed: %', SQLERRM;
END $$;

-- Test is_manager (should not error)
DO $$
BEGIN
  PERFORM auth.is_manager(auth.uid());
  RAISE NOTICE '✅ auth.is_manager() function works';
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING '❌ auth.is_manager() failed: %', SQLERRM;
END $$;

-- ============================================================================
-- CHECK 11: Audit Events Schema
-- ============================================================================
\echo ''
\echo 'CHECK 11: Verifying audit_events structure...'

SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'audit_events'
ORDER BY ordinal_position;

-- ============================================================================
-- CHECK 12: Indexes
-- ============================================================================
\echo ''
\echo 'CHECK 12: Verifying indexes...'

SELECT 
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
AND tablename IN (
  'user_profiles',
  'skill_catalog',
  'user_skills',
  'user_certifications',
  'audit_events',
  'admin_impersonation_sessions'
)
ORDER BY tablename, indexname;

-- ============================================================================
-- FINAL SUMMARY
-- ============================================================================
\echo ''
\echo '=========================================='
\echo 'Verification Complete!'
\echo '=========================================='
\echo ''
\echo 'Next Steps:'
\echo '1. Ensure at least one admin user exists'
\echo '2. Test login with @monks.com email'
\echo '3. Test login rejection with non-@monks.com email'
\echo '4. Verify RLS (admin sees all, user sees own)'
\echo '5. Check audit_events table after login'
\echo ''

-- Show admin users
\echo 'Current Admin Users:'
SELECT id, email, name, role, created_at
FROM user_profiles
WHERE role = 'admin'
ORDER BY created_at;

-- If no admins, show how to create one
DO $$
DECLARE
  admin_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO admin_count FROM user_profiles WHERE role = 'admin';
  
  IF admin_count = 0 THEN
    RAISE WARNING '⚠️  NO ADMIN USERS FOUND!';
    RAISE NOTICE 'Create an admin with:';
    RAISE NOTICE 'UPDATE user_profiles SET role = ''admin'' WHERE email = ''your.email@monks.com'';';
  END IF;
END $$;
