-- ============================================================================
-- COMPREHENSIVE PROFILE ENRICHMENT TEST & FIX
-- ============================================================================
-- Purpose: Test and fix profile enrichment for Prats and all users
-- Run this in Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- PART 1: DIAGNOSE PRATS'S PROFILE
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '============================================';
    RAISE NOTICE 'PART 1: PRATS PROFILE DIAGNOSIS';
    RAISE NOTICE '============================================';
    RAISE NOTICE '';
END $$;

-- Check Prats in user_profiles
SELECT 
    '1. USER PROFILES TABLE' as check_name,
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ Prats NOT found in user_profiles'
        ELSE '✅ Prats found in user_profiles'
    END as status,
    COUNT(*) as count
FROM public.user_profiles
WHERE email = 'prats.kulkarni@monks.com';

-- Check Prats's current profile data
SELECT 
    '2. CURRENT PROFILE DATA' as section,
    id,
    email,
    name,
    title,
    department,
    team,
    region,
    country,
    employee_id,
    manager_name,
    profile_completeness,
    last_login_at
FROM public.user_profiles
WHERE email = 'prats.kulkarni@monks.com';

-- Check BigQuery data for Prats
SELECT 
    '3. BIGQUERY DATA' as section,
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
WHERE email = 'prats.kulkarni@monks.com';

-- Check auth.users for Prats
SELECT 
    '4. AUTH.USERS TABLE' as section,
    id,
    email,
    created_at,
    last_sign_in_at,
    raw_user_meta_data->>'name' as name,
    raw_user_meta_data->>'avatar_url' as avatar
FROM auth.users
WHERE email = 'prats.kulkarni@monks.com';

-- ============================================================================
-- PART 2: VERIFY ENRICHMENT FUNCTION EXISTS
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'PART 2: ENRICHMENT FUNCTION VERIFICATION';
    RAISE NOTICE '============================================';
    RAISE NOTICE '';
END $$;

SELECT 
    'enrich_profile_on_login' as function_name,
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ Function NOT found'
        ELSE '✅ Function exists'
    END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'enrich_profile_on_login';

-- ============================================================================
-- PART 3: TEST ENRICHMENT FUNCTION FOR PRATS
-- ============================================================================

DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'prats.kulkarni@monks.com';
    v_completeness_before INTEGER;
    v_completeness_after INTEGER;
    v_title_before TEXT;
    v_title_after TEXT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'PART 3: TESTING ENRICHMENT FOR PRATS';
    RAISE NOTICE '============================================';
    RAISE NOTICE '';
    
    -- Get current state
    SELECT id, profile_completeness, title 
    INTO v_user_id, v_completeness_before, v_title_before
    FROM public.user_profiles
    WHERE email = v_email;
    
    IF v_user_id IS NULL THEN
        RAISE NOTICE '❌ FAILED: Prats not found in user_profiles';
        RAISE NOTICE '   Email: %', v_email;
        RETURN;
    END IF;
    
    RAISE NOTICE '📊 BEFORE ENRICHMENT:';
    RAISE NOTICE '   User ID: %', v_user_id;
    RAISE NOTICE '   Email: %', v_email;
    RAISE NOTICE '   Title: %', COALESCE(v_title_before, 'NULL');
    RAISE NOTICE '   Profile Completeness: %', v_completeness_before;
    RAISE NOTICE '';
    
    -- Call enrichment function
    RAISE NOTICE '🔄 Calling enrich_profile_on_login()...';
    BEGIN
        PERFORM public.enrich_profile_on_login(v_user_id, v_email);
        RAISE NOTICE '✅ Enrichment function executed successfully';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ Enrichment function failed: %', SQLERRM;
        RETURN;
    END;
    
    RAISE NOTICE '';
    
    -- Get updated state
    SELECT profile_completeness, title 
    INTO v_completeness_after, v_title_after
    FROM public.user_profiles
    WHERE id = v_user_id;
    
    RAISE NOTICE '📊 AFTER ENRICHMENT:';
    RAISE NOTICE '   Title: %', COALESCE(v_title_after, 'NULL');
    RAISE NOTICE '   Profile Completeness: %', v_completeness_after;
    RAISE NOTICE '';
    
    -- Evaluate results
    IF v_completeness_after > v_completeness_before THEN
        RAISE NOTICE '✅ SUCCESS: Profile was enriched!';
        RAISE NOTICE '   Completeness increased from % to %', v_completeness_before, v_completeness_after;
    ELSIF v_completeness_after = v_completeness_before AND v_completeness_after >= 50 THEN
        RAISE NOTICE '✅ Profile already enriched (completeness: %)', v_completeness_after;
    ELSE
        RAISE NOTICE '⚠️  WARNING: Profile was NOT enriched';
        RAISE NOTICE '   Completeness: % → %', v_completeness_before, v_completeness_after;
        RAISE NOTICE '   This may indicate Prats is not in BigQuery data';
    END IF;
    
END $$;

-- ============================================================================
-- PART 4: VERIFY FINAL STATE
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'PART 4: FINAL PROFILE STATE';
    RAISE NOTICE '============================================';
    RAISE NOTICE '';
END $$;

SELECT 
    email,
    name,
    title,
    department,
    team,
    region,
    country,
    employee_id,
    manager_name,
    profile_completeness as completeness,
    last_login_at
FROM public.user_profiles
WHERE email = 'prats.kulkarni@monks.com';

-- ============================================================================
-- PART 5: CHECK ALL USERS WITH LOW COMPLETENESS
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'PART 5: ALL USERS NEEDING ENRICHMENT';
    RAISE NOTICE '============================================';
    RAISE NOTICE '';
END $$;

SELECT 
    COUNT(*) as total_users_needing_enrichment,
    COUNT(*) FILTER (WHERE last_login_at IS NOT NULL) as users_who_logged_in,
    COUNT(*) FILTER (WHERE last_login_at IS NULL) as users_never_logged_in
FROM public.user_profiles
WHERE profile_completeness < 50;

SELECT 
    email,
    name,
    profile_completeness,
    last_login_at,
    created_at
FROM public.user_profiles
WHERE profile_completeness < 50
ORDER BY last_login_at DESC NULLS LAST
LIMIT 10;

-- ============================================================================
-- PART 6: VERIFY TRIGGER IS ACTIVE
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'PART 6: TRIGGER VERIFICATION';
    RAISE NOTICE '============================================';
    RAISE NOTICE '';
END $$;

SELECT 
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement,
    action_timing
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created'
  AND event_object_schema = 'auth';

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE '✅ DIAGNOSTIC & TEST COMPLETE';
    RAISE NOTICE '============================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Next Steps:';
    RAISE NOTICE '1. Review the output above';
    RAISE NOTICE '2. If Prats was enriched successfully, have him refresh his profile page';
    RAISE NOTICE '3. If enrichment failed, check if Prats exists in BigQuery';
    RAISE NOTICE '4. For the code fix to work automatically, deploy the updated auth callback';
    RAISE NOTICE '';
END $$;
