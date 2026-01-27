-- ============================================================================
-- QUICK FIX: Enrich Prats's Profile NOW
-- ============================================================================
-- Purpose: Immediately enrich Prats without waiting for next login
-- Run this NOW in Supabase SQL Editor
-- ============================================================================

-- This will enrich Prats's profile immediately
DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'prats.kulkarni@monks.com';
BEGIN
    RAISE NOTICE '🔄 Enriching Prats profile...';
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
    
    RAISE NOTICE '✅ Found Prats:';
    RAISE NOTICE '   User ID: %', v_user_id;
    RAISE NOTICE '   Email: %', v_email;
    RAISE NOTICE '';
    
    -- Call enrichment function
    RAISE NOTICE '🔄 Calling enrichment function...';
    PERFORM public.enrich_profile_on_login(v_user_id, v_email);
    
    RAISE NOTICE '✅ Enrichment complete!';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Updated Profile:';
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

-- ============================================================================
-- Tell Prats to refresh his profile page!
-- ============================================================================
