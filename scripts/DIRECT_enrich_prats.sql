-- ============================================================================
-- ALTERNATIVE: DIRECT ENRICHMENT (No function needed)
-- ============================================================================
-- Use this if you want to enrich Prats WITHOUT running the migration first
-- This does the enrichment directly without relying on the function
-- ============================================================================

DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'prats.kulkarni@monks.com';
    v_bq_data RECORD;
    v_manager_id UUID;
    v_completeness_before INTEGER;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '🔄 DIRECT ENRICHMENT FOR PRATS';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
    
    -- Get Prats's current profile
    SELECT id, profile_completeness 
    INTO v_user_id, v_completeness_before
    FROM public.user_profiles
    WHERE email = v_email;
    
    IF v_user_id IS NULL THEN
        RAISE NOTICE '❌ ERROR: Prats not found in user_profiles';
        RAISE NOTICE '   Email searched: %', v_email;
        RETURN;
    END IF;
    
    RAISE NOTICE '✅ Found Prats';
    RAISE NOTICE '   User ID: %', v_user_id;
    RAISE NOTICE '   Email: %', v_email;
    RAISE NOTICE '   Current completeness: %', v_completeness_before;
    RAISE NOTICE '';
    
    -- Look up in BigQuery
    RAISE NOTICE '🔍 Looking up Prats in BigQuery...';
    BEGIN
        SELECT * INTO v_bq_data
        FROM public.remote_employee_data
        WHERE LOWER(email) = LOWER(v_email)
        LIMIT 1;
        
        IF FOUND THEN
            RAISE NOTICE '✅ Found Prats in BigQuery!';
            RAISE NOTICE '   Title: %', v_bq_data.title;
            RAISE NOTICE '   Department: %', v_bq_data.department;
            RAISE NOTICE '   Team: %', v_bq_data.team;
            RAISE NOTICE '';
            
            -- Look up manager if exists
            IF v_bq_data.manager_email IS NOT NULL THEN
                RAISE NOTICE '🔍 Looking up manager: %', v_bq_data.manager_email;
                SELECT id INTO v_manager_id
                FROM public.user_profiles
                WHERE LOWER(email) = LOWER(v_bq_data.manager_email)
                LIMIT 1;
                
                IF v_manager_id IS NOT NULL THEN
                    RAISE NOTICE '✅ Manager found in system';
                ELSE
                    RAISE NOTICE '⚠️  Manager not in system yet (will show name only)';
                END IF;
            END IF;
            
            RAISE NOTICE '';
            RAISE NOTICE '🔄 Updating profile...';
            
            -- Update profile with BigQuery data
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
            
            RAISE NOTICE '✅ Profile updated successfully!';
            
        ELSE
            RAISE NOTICE '❌ ERROR: Prats not found in BigQuery';
            RAISE NOTICE '   Email searched: %', v_email;
            RAISE NOTICE '   Check if email is correct in remote_employee_data table';
            RETURN;
        END IF;
        
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ ERROR during BigQuery lookup: %', SQLERRM;
        RAISE NOTICE '   This might indicate a BigQuery connection issue';
        RETURN;
    END;
    
    RAISE NOTICE '';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '✅ ENRICHMENT COMPLETE';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '';
END $$;

-- Show Prats's enriched profile
SELECT 
    '📋 ENRICHED PROFILE' as section,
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
    RAISE NOTICE 'If you want auto-enrichment for future logins:';
    RAISE NOTICE '- Run STEP1_create_enrichment_function.sql';
    RAISE NOTICE '- Deploy the updated auth callback code';
    RAISE NOTICE '';
END $$;
