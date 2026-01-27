-- ============================================================================
-- DIAGNOSE WHY ENRICHMENT FAILED
-- ============================================================================
-- This will check each step to find where the problem is
-- ============================================================================

-- Step 1: Check if Prats exists in BigQuery
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'STEP 1: CHECK BIGQUERY DATA';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
END $$;

SELECT 
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Prats FOUND in BigQuery'
        ELSE '❌ Prats NOT FOUND in BigQuery'
    END as status,
    COUNT(*) as count
FROM public.remote_employee_data
WHERE LOWER(email) = LOWER('prats.kulkarni@monks.com');

-- Show the actual data if it exists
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
WHERE LOWER(email) = LOWER('prats.kulkarni@monks.com');

-- Step 2: Check if BigQuery table is accessible
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'STEP 2: CHECK BIGQUERY CONNECTION';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
END $$;

SELECT 
    'Total employees in BigQuery' as check_name,
    COUNT(*) as count
FROM public.remote_employee_data;

-- Step 3: Check if the function exists
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'STEP 3: CHECK FUNCTION EXISTS';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
END $$;

SELECT 
    routine_name,
    routine_type,
    CASE 
        WHEN routine_name IS NOT NULL THEN '✅ Function exists'
        ELSE '❌ Function missing'
    END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'enrich_profile_on_login';

-- Step 4: Check Prats's current profile
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'STEP 4: CURRENT PROFILE STATE';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
END $$;

SELECT 
    id,
    email,
    name,
    title,
    profile_completeness,
    last_login_at,
    created_at
FROM public.user_profiles
WHERE email = 'prats.kulkarni@monks.com';

-- Step 5: Try to manually query BigQuery with different email formats
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'STEP 5: TEST DIFFERENT EMAIL FORMATS';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
END $$;

-- Try exact match
SELECT 'Exact match' as test, COUNT(*) as found
FROM public.remote_employee_data
WHERE email = 'prats.kulkarni@monks.com'
UNION ALL
-- Try lowercase
SELECT 'Lowercase match' as test, COUNT(*) as found
FROM public.remote_employee_data
WHERE LOWER(email) = 'prats.kulkarni@monks.com'
UNION ALL
-- Try with LIKE
SELECT 'LIKE match' as test, COUNT(*) as found
FROM public.remote_employee_data
WHERE email LIKE '%prats%'
UNION ALL
-- Try with ILIKE
SELECT 'ILIKE match' as test, COUNT(*) as found
FROM public.remote_employee_data
WHERE email ILIKE '%prats%';

-- Step 6: Show all emails that contain 'prats' or 'kulkarni'
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'STEP 6: SEARCH FOR PRATS IN BIGQUERY';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
END $$;

SELECT 
    employee_id,
    email,
    title,
    department,
    team
FROM public.remote_employee_data
WHERE email ILIKE '%prats%' OR email ILIKE '%kulkarni%'
LIMIT 10;

-- Step 7: Check if remote_employee_data table exists and has data
DO $$
DECLARE
    v_table_exists BOOLEAN;
    v_row_count INTEGER;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'STEP 7: VERIFY BIGQUERY TABLE';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
    
    -- Check if table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'remote_employee_data'
    ) INTO v_table_exists;
    
    IF v_table_exists THEN
        RAISE NOTICE '✅ Table remote_employee_data exists';
        
        -- Get row count
        SELECT COUNT(*) INTO v_row_count FROM public.remote_employee_data;
        RAISE NOTICE '   Total rows: %', v_row_count;
        
        IF v_row_count = 0 THEN
            RAISE NOTICE '❌ WARNING: Table is EMPTY!';
            RAISE NOTICE '   This means BigQuery connection may not be working';
        END IF;
    ELSE
        RAISE NOTICE '❌ Table remote_employee_data does NOT exist';
        RAISE NOTICE '   Migration 008 may not have been run';
    END IF;
    
    RAISE NOTICE '';
END $$;

-- Final summary
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'DIAGNOSTIC COMPLETE';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Review the results above to identify the issue:';
    RAISE NOTICE '';
    RAISE NOTICE '1. If Prats NOT in BigQuery → Email mismatch or data not synced';
    RAISE NOTICE '2. If BigQuery table empty → Connection issue';
    RAISE NOTICE '3. If function missing → Run STEP1 migration';
    RAISE NOTICE '4. If all checks pass but enrichment failed → Check function logic';
    RAISE NOTICE '';
END $$;
