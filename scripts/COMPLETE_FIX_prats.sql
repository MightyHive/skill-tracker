-- ============================================================================
-- COMPLETE FIX FOR PRATS - WITH FULL DIAGNOSTICS
-- ============================================================================
-- This script will:
-- 1. Diagnose the issue
-- 2. Show what data exists
-- 3. Manually enrich Prats's profile
-- ============================================================================

-- ============================================================================
-- PART 1: DIAGNOSTIC
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████';
    RAISE NOTICE '█  PRATS ENRICHMENT - FULL DIAGNOSTIC  █';
    RAISE NOTICE '████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- Check 1: Does Prats exist in user_profiles?
DO $$
DECLARE
    v_user_id UUID;
    v_completeness INTEGER;
BEGIN
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '1️⃣  CHECKING USER_PROFILES TABLE';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    
    SELECT id, profile_completeness 
    INTO v_user_id, v_completeness
    FROM public.user_profiles
    WHERE email = 'prats.kulkarni@monks.com';
    
    IF v_user_id IS NULL THEN
        RAISE NOTICE '❌ Prats NOT found in user_profiles';
        RAISE NOTICE '   This is a critical error - user should exist';
    ELSE
        RAISE NOTICE '✅ Prats found in user_profiles';
        RAISE NOTICE '   User ID: %', v_user_id;
        RAISE NOTICE '   Profile Completeness: %', v_completeness;
    END IF;
    RAISE NOTICE '';
END $$;

-- Check 2: Does BigQuery table exist and have data?
DO $$
DECLARE
    v_total_count INTEGER;
    v_table_exists BOOLEAN;
BEGIN
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '2️⃣  CHECKING BIGQUERY CONNECTION';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    
    -- Check if table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'remote_employee_data'
    ) INTO v_table_exists;
    
    IF NOT v_table_exists THEN
        RAISE NOTICE '❌ Table remote_employee_data does NOT exist';
        RAISE NOTICE '   Migration 008 needs to be run';
        RAISE NOTICE '   Cannot proceed with enrichment';
        RETURN;
    END IF;
    
    RAISE NOTICE '✅ Table remote_employee_data exists';
    
    -- Try to count rows
    BEGIN
        SELECT COUNT(*) INTO v_total_count FROM public.remote_employee_data;
        RAISE NOTICE '   Total employees in BigQuery: %', v_total_count;
        
        IF v_total_count = 0 THEN
            RAISE NOTICE '❌ WARNING: BigQuery table is EMPTY';
            RAISE NOTICE '   BigQuery connection may not be configured';
        END IF;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ ERROR querying BigQuery: %', SQLERRM;
        RAISE NOTICE '   BigQuery connection is broken';
    END;
    RAISE NOTICE '';
END $$;

-- Check 3: Does Prats exist in BigQuery?
DO $$
DECLARE
    v_bq_data RECORD;
    v_found BOOLEAN := FALSE;
BEGIN
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '3️⃣  SEARCHING FOR PRATS IN BIGQUERY';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    
    BEGIN
        -- Try exact match
        SELECT * INTO v_bq_data
        FROM public.remote_employee_data
        WHERE LOWER(email) = LOWER('prats.kulkarni@monks.com')
        LIMIT 1;
        
        IF FOUND THEN
            v_found := TRUE;
            RAISE NOTICE '✅ Prats FOUND in BigQuery (exact match)';
            RAISE NOTICE '   Email: %', v_bq_data.email;
            RAISE NOTICE '   Employee ID: %', v_bq_data.employee_id;
            RAISE NOTICE '   Title: %', v_bq_data.title;
            RAISE NOTICE '   Department: %', v_bq_data.department;
            RAISE NOTICE '   Team: %', v_bq_data.team;
            RAISE NOTICE '   Region: %', v_bq_data.region;
            RAISE NOTICE '   Country: %', v_bq_data.country;
            RAISE NOTICE '   Manager: %', v_bq_data.manager_name;
        ELSE
            RAISE NOTICE '❌ Prats NOT found with exact email match';
            RAISE NOTICE '   Trying fuzzy search...';
            
            -- Try fuzzy match
            SELECT * INTO v_bq_data
            FROM public.remote_employee_data
            WHERE email ILIKE '%prats%' OR email ILIKE '%kulkarni%'
            LIMIT 1;
            
            IF FOUND THEN
                v_found := TRUE;
                RAISE NOTICE '⚠️  Found similar email: %', v_bq_data.email;
                RAISE NOTICE '   This might be a case sensitivity or formatting issue';
            ELSE
                RAISE NOTICE '❌ Prats NOT found in BigQuery at all';
                RAISE NOTICE '   Email may not be synced from Workday';
            END IF;
        END IF;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ ERROR searching BigQuery: %', SQLERRM;
    END;
    RAISE NOTICE '';
    
    -- Store result for later use
    IF NOT v_found THEN
        RAISE NOTICE '⚠️  CANNOT ENRICH: Prats not in BigQuery';
        RAISE NOTICE '   Possible reasons:';
        RAISE NOTICE '   - Email not synced from Workday';
        RAISE NOTICE '   - Email format mismatch';
        RAISE NOTICE '   - BigQuery data not up to date';
        RAISE NOTICE '';
    END IF;
END $$;

-- ============================================================================
-- PART 2: MANUAL ENRICHMENT (if data exists)
-- ============================================================================

DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'prats.kulkarni@monks.com';
    v_bq_data RECORD;
    v_manager_id UUID;
    v_rows_updated INTEGER;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████';
    RAISE NOTICE '█  ATTEMPTING MANUAL ENRICHMENT  █';
    RAISE NOTICE '████████████████████████████████████████████';
    RAISE NOTICE '';
    
    -- Get user ID
    SELECT id INTO v_user_id
    FROM public.user_profiles
    WHERE email = v_email;
    
    IF v_user_id IS NULL THEN
        RAISE NOTICE '❌ FAILED: User not found';
        RETURN;
    END IF;
    
    -- Get BigQuery data
    BEGIN
        SELECT * INTO v_bq_data
        FROM public.remote_employee_data
        WHERE LOWER(email) = LOWER(v_email)
        LIMIT 1;
        
        IF NOT FOUND THEN
            RAISE NOTICE '❌ FAILED: No BigQuery data for Prats';
            RAISE NOTICE '   Cannot enrich without source data';
            RAISE NOTICE '';
            RAISE NOTICE '🔍 Showing all emails with "prats" or "kulkarni":';
            RETURN;
        END IF;
        
        RAISE NOTICE '✅ BigQuery data retrieved';
        RAISE NOTICE '';
        
        -- Look up manager
        IF v_bq_data.manager_email IS NOT NULL THEN
            SELECT id INTO v_manager_id
            FROM public.user_profiles
            WHERE LOWER(email) = LOWER(v_bq_data.manager_email)
            LIMIT 1;
            
            IF v_manager_id IS NOT NULL THEN
                RAISE NOTICE '✅ Manager found: % (ID: %)', v_bq_data.manager_name, v_manager_id;
            ELSE
                RAISE NOTICE '⚠️  Manager not in system: %', v_bq_data.manager_name;
            END IF;
        END IF;
        
        RAISE NOTICE '';
        RAISE NOTICE '🔄 Updating profile...';
        
        -- Update the profile
        UPDATE public.user_profiles
        SET
            title = v_bq_data.title,
            department = v_bq_data.department,
            team = v_bq_data.team,
            region = v_bq_data.region,
            country = v_bq_data.country,
            employee_id = v_bq_data.employee_id,
            manager_id = v_manager_id,
            manager_name = v_bq_data.manager_name,
            profile_completeness = 50,
            updated_at = NOW()
        WHERE id = v_user_id;
        
        GET DIAGNOSTICS v_rows_updated = ROW_COUNT;
        
        IF v_rows_updated > 0 THEN
            RAISE NOTICE '✅ SUCCESS! Profile updated';
            RAISE NOTICE '   Rows updated: %', v_rows_updated;
        ELSE
            RAISE NOTICE '❌ FAILED: No rows updated';
        END IF;
        
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ ERROR during enrichment: %', SQLERRM;
    END;
    
    RAISE NOTICE '';
END $$;

-- ============================================================================
-- PART 3: VERIFICATION
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████';
    RAISE NOTICE '█  FINAL VERIFICATION  █';
    RAISE NOTICE '████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- Show final profile state
SELECT 
    '📋 FINAL PROFILE STATE' as section,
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

-- Show similar emails in BigQuery if exact match not found
SELECT 
    '🔍 SIMILAR EMAILS IN BIGQUERY' as section,
    email,
    title,
    department
FROM public.remote_employee_data
WHERE email ILIKE '%prats%' OR email ILIKE '%kulkarni%'
LIMIT 5;

-- Final message
DO $$
DECLARE
    v_completeness INTEGER;
BEGIN
    SELECT profile_completeness INTO v_completeness
    FROM public.user_profiles
    WHERE email = 'prats.kulkarni@monks.com';
    
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    IF v_completeness >= 50 THEN
        RAISE NOTICE '✅ SUCCESS! Prats profile enriched';
        RAISE NOTICE '   Profile completeness: %', v_completeness;
        RAISE NOTICE '';
        RAISE NOTICE '📢 NEXT STEP:';
        RAISE NOTICE '   Tell Prats to hard refresh his profile page';
        RAISE NOTICE '   (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)';
    ELSE
        RAISE NOTICE '❌ ENRICHMENT FAILED';
        RAISE NOTICE '   Profile completeness: %', v_completeness;
        RAISE NOTICE '';
        RAISE NOTICE '🔍 Review the diagnostic output above';
        RAISE NOTICE '   Most likely cause: Prats not in BigQuery';
    END IF;
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
END $$;
