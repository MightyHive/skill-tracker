-- ============================================================================
-- MANUAL ENRICHMENT FOR PRATS
-- ============================================================================
-- Purpose: Immediately enrich Prats's profile from BigQuery
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Step 1: First, let's see Prats's current profile state
DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT;
    v_completeness INTEGER;
BEGIN
    -- Find Prats's profile
    SELECT id, email, profile_completeness 
    INTO v_user_id, v_email, v_completeness
    FROM public.user_profiles
    WHERE email = 'prats.kulkarni@monks.com';
    
    IF v_user_id IS NULL THEN
        RAISE NOTICE '❌ Prats profile not found in user_profiles';
        RAISE NOTICE '   Email searched: prats.kulkarni@monks.com';
    ELSE
        RAISE NOTICE '✅ Found Prats profile:';
        RAISE NOTICE '   User ID: %', v_user_id;
        RAISE NOTICE '   Email: %', v_email;
        RAISE NOTICE '   Profile Completeness: %', v_completeness;
        RAISE NOTICE '';
        RAISE NOTICE '🔄 Attempting enrichment...';
        
        -- Enrich the profile
        PERFORM public.enrich_profile_on_login(v_user_id, v_email);
        
        RAISE NOTICE '';
        RAISE NOTICE '✅ Enrichment function called';
        RAISE NOTICE '';
        RAISE NOTICE '📋 Verification - Profile after enrichment:';
    END IF;
END $$;

-- Step 2: Verify the enrichment worked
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
    profile_completeness,
    last_login_at
FROM public.user_profiles
WHERE email = 'prats.kulkarni@monks.com';

-- Step 3: Check what's in BigQuery for Prats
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
WHERE email = 'prats.kulkarni@monks.com';
