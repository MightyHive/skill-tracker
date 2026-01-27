-- ============================================================================
-- QUICK CHECK: Is Prats in BigQuery?
-- ============================================================================
-- Run this first to quickly see if the data exists
-- ============================================================================

-- Check 1: Exact email match
SELECT 
    '1. EXACT MATCH' as test,
    COUNT(*) as found,
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ FOUND'
        ELSE '❌ NOT FOUND'
    END as status
FROM public.remote_employee_data
WHERE LOWER(email) = LOWER('prats.kulkarni@monks.com');

-- Check 2: Show the actual data if it exists
SELECT 
    '2. PRATS DATA IN BIGQUERY' as section,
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

-- Check 3: Fuzzy search for similar emails
SELECT 
    '3. SIMILAR EMAILS (FUZZY SEARCH)' as section,
    email,
    title,
    department,
    team
FROM public.remote_employee_data
WHERE email ILIKE '%prats%' OR email ILIKE '%kulkarni%'
LIMIT 10;

-- Check 4: Total count in BigQuery
SELECT 
    '4. BIGQUERY TABLE STATUS' as section,
    COUNT(*) as total_employees,
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ TABLE IS EMPTY - Connection issue'
        WHEN COUNT(*) > 0 THEN '✅ Connection working'
    END as status
FROM public.remote_employee_data;

-- Check 5: Sample of what's in BigQuery
SELECT 
    '5. SAMPLE DATA FROM BIGQUERY' as section,
    email,
    title,
    department
FROM public.remote_employee_data
LIMIT 5;

-- ============================================================================
-- INTERPRETATION
-- ============================================================================
-- If Check 1 shows "✅ FOUND":
--   → Prats IS in BigQuery, enrichment should work
--   → Run COMPLETE_FIX_prats.sql to enrich
--
-- If Check 1 shows "❌ NOT FOUND" but Check 3 shows similar emails:
--   → Email format mismatch (case or spelling)
--   → Check the actual email in Check 3 output
--
-- If Check 3 also shows nothing:
--   → Prats is NOT in BigQuery at all
--   → Cannot auto-enrich, need manual data entry
--
-- If Check 4 shows "❌ TABLE IS EMPTY":
--   → BigQuery connection is broken
--   → Need to fix connection first
-- ============================================================================
