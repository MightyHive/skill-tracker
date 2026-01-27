-- ============================================================================
-- FIXED: Enrich Prats Profile (Works with BigQuery)
-- ============================================================================
-- This version uses direct email matching (no LOWER())
-- ============================================================================

DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'prats.kulkarni@monks.com';
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '🔄 ENRICHING PRATS PROFILE (FIXED VERSION)';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
    
    -- Get Prats's user ID
    SELECT id INTO v_user_id
    FROM public.user_profiles
    WHERE email = v_email;
    
    IF v_user_id IS NULL THEN
        RAISE NOTICE '❌ ERROR: Prats not found in user_profiles';
        RAISE NOTICE '   Email searched: %', v_email;
        RETURN;
    END IF;
    
    RAISE NOTICE '✅ Found Prats in database';
    RAISE NOTICE '   User ID: %', v_user_id;
    RAISE NOTICE '   Email: %', v_email;
    RAISE NOTICE '';
    
    -- Call FIXED enrichment function
    RAISE NOTICE '🔄 Calling FIXED enrichment function...';
    RAISE NOTICE '   (This version works with BigQuery)';
    RAISE NOTICE '';
    PERFORM public.enrich_profile_on_login(v_user_id, v_email);
    
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '✅ ENRICHMENT COMPLETE';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Profile data after enrichment:';
END $$;

-- Show Prats's enriched profile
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
    updated_at
FROM public.user_profiles
WHERE email = 'prats.kulkarni@monks.com';

-- Final instructions
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '📢 NEXT STEP';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Tell Prats to:';
    RAISE NOTICE '1. Go to his profile page';
    RAISE NOTICE '2. Hard refresh (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)';
    RAISE NOTICE '3. His profile data should now be visible!';
    RAISE NOTICE '';
END $$;
