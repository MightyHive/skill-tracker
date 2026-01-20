-- ============================================================================
-- VERIFICATION SCRIPT FOR MIGRATION 004 (SUPABASE SQL EDITOR VERSION)
-- ============================================================================
-- Run this after migration 004 to verify everything is set up correctly
-- All checks should return TRUE or expected results
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '==========================================';
  RAISE NOTICE 'Authentication System Verification';
  RAISE NOTICE '==========================================';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- CHECK 1: Tables Exist
-- ============================================================================

DO $$
DECLARE
  table_count INTEGER;
BEGIN
  RAISE NOTICE 'CHECK 1: Verifying all tables exist...';
  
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

DO $$
DECLARE
  text_id_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 2: Verifying UUID data types...';
  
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

DO $$
DECLARE
  rls_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 3: Verifying RLS is enabled...';
  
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

DO $$
DECLARE
  func_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 4: Verifying helper functions exist...';
  
  SELECT COUNT(*) INTO func_count
  FROM information_schema.routines
  WHERE routine_schema = 'public'
  AND routine_name IN (
    'is_admin',
    'is_manager',
    'get_all_reports',
    'auto_assign_manager_role',
    'update_updated_at_column'
  );
  
  IF func_count >= 5 THEN
    RAISE NOTICE '✅ All helper functions exist';
  ELSE
    RAISE WARNING '❌ Only % of 5 functions exist!', func_count;
  END IF;
END $$;

-- List actual functions
SELECT 
  routine_schema,
  routine_name,
  data_type AS return_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name IN (
  'is_admin',
  'is_manager', 
  'get_all_reports',
  'auto_assign_manager_role',
  'update_updated_at_column'
)
ORDER BY routine_schema, routine_name;

-- ============================================================================
-- CHECK 5: RLS Policies Count
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 5: Verifying RLS policies...';
END $$;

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

DO $$
DECLARE
  constraint_exists BOOLEAN;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 6: Verifying email domain constraint...';
  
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

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 7: Verifying triggers...';
END $$;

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
-- user_profiles: update_user_profiles_updated_at, update_manager_role_on_profile_update
-- user_skills: update_user_skills_updated_at
-- user_certifications: update_user_certifications_updated_at

-- ============================================================================
-- CHECK 8: Default Skills
-- ============================================================================

DO $$
DECLARE
  skill_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 8: Verifying default skills...';
  
  SELECT COUNT(*) INTO skill_count FROM skill_catalog;
  
  RAISE NOTICE 'Found % skills in catalog', skill_count;
  
  IF skill_count >= 20 THEN
    RAISE NOTICE '✅ Default skills seeded';
  ELSE
    RAISE WARNING '⚠️  Only % skills found (expected 20+)', skill_count;
  END IF;
END $$;

-- ============================================================================
-- CHECK 9: Active Users
-- ============================================================================

DO $$
DECLARE
  total_users INTEGER;
  admin_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 9: Checking for users...';
  
  SELECT COUNT(*) INTO total_users FROM user_profiles;
  SELECT COUNT(*) INTO admin_count FROM user_profiles WHERE role = 'admin';
  
  RAISE NOTICE 'Total users: %', total_users;
  RAISE NOTICE 'Admin users: %', admin_count;
  
  IF admin_count = 0 THEN
    RAISE WARNING '⚠️  NO ADMIN USERS FOUND!';
    RAISE NOTICE 'Create an admin with:';
    RAISE NOTICE 'UPDATE user_profiles SET role = ''admin'' WHERE email = ''your.email@monks.com'';';
  ELSE
    RAISE NOTICE '✅ At least one admin user exists';
  END IF;
END $$;

SELECT 
  COUNT(*) as total_users,
  COUNT(*) FILTER (WHERE role = 'admin') as admin_count,
  COUNT(*) FILTER (WHERE role = 'manager') as manager_count,
  COUNT(*) FILTER (WHERE role = 'team_member') as team_member_count
FROM user_profiles;

-- ============================================================================
-- CHECK 10: Test Helper Functions
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 10: Testing helper functions...';
  
  BEGIN
    PERFORM public.is_admin(auth.uid());
    RAISE NOTICE '✅ public.is_admin() function works';
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '❌ public.is_admin() failed: %', SQLERRM;
  END;
  
  BEGIN
    PERFORM public.is_manager(auth.uid());
    RAISE NOTICE '✅ public.is_manager() function works';
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '❌ public.is_manager() failed: %', SQLERRM;
  END;
END $$;

-- ============================================================================
-- CHECK 11: Audit Events Schema
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 11: Verifying audit_events structure...';
END $$;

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

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE 'CHECK 12: Verifying indexes...';
END $$;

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

DO $$
DECLARE
  admin_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '==========================================';
  RAISE NOTICE 'Verification Complete!';
  RAISE NOTICE '==========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '1. Ensure at least one admin user exists';
  RAISE NOTICE '2. Test login with @monks.com email';
  RAISE NOTICE '3. Test login rejection with non-@monks.com email';
  RAISE NOTICE '4. Verify RLS (admin sees all, user sees own)';
  RAISE NOTICE '5. Check audit_events table after login';
  RAISE NOTICE '';
  
  SELECT COUNT(*) INTO admin_count FROM user_profiles WHERE role = 'admin';
  
  IF admin_count = 0 THEN
    RAISE WARNING '⚠️  NO ADMIN USERS FOUND!';
    RAISE NOTICE '';
    RAISE NOTICE 'Create an admin with:';
    RAISE NOTICE 'UPDATE user_profiles SET role = ''admin'' WHERE email = ''your.email@monks.com'';';
    RAISE NOTICE '';
  END IF;
END $$;

-- Show admin users
DO $$
BEGIN
  RAISE NOTICE 'Current Admin Users:';
END $$;

SELECT id, email, name, role, created_at
FROM user_profiles
WHERE role = 'admin'
ORDER BY created_at;
