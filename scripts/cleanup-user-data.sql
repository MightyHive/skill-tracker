-- ============================================================================
-- USER DATA CLEANUP SCRIPT
-- ============================================================================
-- Purpose: Remove all user-related data while preserving skill_catalog
-- Author: Antigravity AI
-- Date: 2026-01-26
-- ============================================================================
-- IMPORTANT: Run this in Supabase SQL Editor
-- ============================================================================

-- Enable output
\set ECHO all

-- Phase 1: Pre-Cleanup Statistics
DO $$
DECLARE
    v_users_count INTEGER;
    v_skills_count INTEGER;
    v_certs_count INTEGER;
    v_catalog_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_users_count FROM user_profiles;
    SELECT COUNT(*) INTO v_skills_count FROM user_skills;
    SELECT COUNT(*) INTO v_certs_count FROM user_certifications;
    SELECT COUNT(*) INTO v_catalog_count FROM skill_catalog;
    
    RAISE NOTICE '📊 Phase 1: Pre-Cleanup Statistics';
    RAISE NOTICE '   Users: %', v_users_count;
    RAISE NOTICE '   User Skills: %', v_skills_count;
    RAISE NOTICE '   Certifications: %', v_certs_count;
    RAISE NOTICE '   Skill Catalog: %', v_catalog_count;
    RAISE NOTICE '';
END $$;

-- Phase 2: Create Backups (Optional - comment out if not needed)
DO $$
BEGIN
    RAISE NOTICE '💾 Phase 2: Creating Backups';
    
    -- Drop existing backups if they exist
    DROP TABLE IF EXISTS user_profiles_backup CASCADE;
    DROP TABLE IF EXISTS user_skills_backup CASCADE;
    DROP TABLE IF EXISTS user_certifications_backup CASCADE;
    
    -- Create new backups
    CREATE TABLE user_profiles_backup AS SELECT * FROM user_profiles;
    CREATE TABLE user_skills_backup AS SELECT * FROM user_skills;
    CREATE TABLE user_certifications_backup AS SELECT * FROM user_certifications;
    
    RAISE NOTICE '   ✓ Backups created';
    RAISE NOTICE '';
END $$;

-- Phase 3: Disable RLS
DO $$
BEGIN
    RAISE NOTICE '🔓 Phase 3: Disabling RLS';
    
    ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
    ALTER TABLE user_skills DISABLE ROW LEVEL SECURITY;
    ALTER TABLE user_certifications DISABLE ROW LEVEL SECURITY;
    
    RAISE NOTICE '   ✓ RLS disabled';
    RAISE NOTICE '';
END $$;

-- Phase 4: Delete User Data
DO $$
DECLARE
    v_deleted_certs INTEGER;
    v_deleted_skills INTEGER;
    v_deleted_profiles INTEGER;
    v_deleted_audits INTEGER := 0;
BEGIN
    RAISE NOTICE '🗑️  Phase 4: Deleting User Data';
    
    -- Delete certifications
    DELETE FROM user_certifications;
    GET DIAGNOSTICS v_deleted_certs = ROW_COUNT;
    RAISE NOTICE '   ✓ Certifications deleted: %', v_deleted_certs;
    
    -- Delete user skills
    DELETE FROM user_skills;
    GET DIAGNOSTICS v_deleted_skills = ROW_COUNT;
    RAISE NOTICE '   ✓ User skills deleted: %', v_deleted_skills;
    
    -- Delete user profiles
    DELETE FROM user_profiles;
    GET DIAGNOSTICS v_deleted_profiles = ROW_COUNT;
    RAISE NOTICE '   ✓ User profiles deleted: %', v_deleted_profiles;
    
    -- Delete audit events (if table exists)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'audit_events') THEN
        DELETE FROM audit_events;
        GET DIAGNOSTICS v_deleted_audits = ROW_COUNT;
        RAISE NOTICE '   ✓ Audit events deleted: %', v_deleted_audits;
    ELSE
        RAISE NOTICE '   ⊘ audit_events table does not exist';
    END IF;
    
    RAISE NOTICE '';
END $$;

-- Phase 5: Re-enable RLS
DO $$
BEGIN
    RAISE NOTICE '🔒 Phase 5: Re-enabling RLS';
    
    ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
    ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
    ALTER TABLE user_certifications ENABLE ROW LEVEL SECURITY;
    
    RAISE NOTICE '   ✓ RLS re-enabled';
    RAISE NOTICE '';
END $$;

-- Phase 6: Post-Cleanup Verification
DO $$
DECLARE
    v_users_count INTEGER;
    v_skills_count INTEGER;
    v_certs_count INTEGER;
    v_catalog_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_users_count FROM user_profiles;
    SELECT COUNT(*) INTO v_skills_count FROM user_skills;
    SELECT COUNT(*) INTO v_certs_count FROM user_certifications;
    SELECT COUNT(*) INTO v_catalog_count FROM skill_catalog;
    
    RAISE NOTICE '✅ Phase 6: Post-Cleanup Verification';
    RAISE NOTICE '   Users remaining: %', v_users_count;
    RAISE NOTICE '   User Skills remaining: %', v_skills_count;
    RAISE NOTICE '   Certifications remaining: %', v_certs_count;
    RAISE NOTICE '   Skill Catalog preserved: %', v_catalog_count;
    RAISE NOTICE '';
    
    IF v_users_count = 0 AND v_skills_count = 0 AND v_certs_count = 0 THEN
        RAISE NOTICE '🎉 Cleanup Complete!';
    ELSE
        RAISE WARNING '⚠️  Some records remain. Manual verification needed.';
    END IF;
END $$;

-- Final Instructions
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '⚠️  NEXT STEPS:';
    RAISE NOTICE '1. Clean up auth.users via Supabase Dashboard or use cleanup-user-data.ts script';
    RAISE NOTICE '2. Verify skill_catalog is intact (run: SELECT COUNT(*) FROM skill_catalog;)';
    RAISE NOTICE '3. Drop backup tables if no longer needed:';
    RAISE NOTICE '   DROP TABLE user_profiles_backup CASCADE;';
    RAISE NOTICE '   DROP TABLE user_skills_backup CASCADE;';
    RAISE NOTICE '   DROP TABLE user_certifications_backup CASCADE;';
    RAISE NOTICE '';
END $$;
