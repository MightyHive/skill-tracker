-- ============================================================================
-- DIRECT FIX: Enrich Prats Without Function (BigQuery Compatible)
-- ============================================================================
-- This bypasses the function entirely and enriches directly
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
    RAISE NOTICE '█  DIRECT ENRICHMENT (BIGQUERY FIXED)  █';
    RAISE NOTICE '████████████████████████████████████████████';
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
    
    RAISE NOTICE '✅ Found Prats';
    RAISE NOTICE '   User ID: %', v_user_id;
    RAISE NOTICE '   Email: %', v_email;
    RAISE NOTICE '';
    
    -- Look up in BigQuery (FIXED: no LOWER())
    RAISE NOTICE '🔍 Looking up in BigQuery...';
    BEGIN
        SELECT * INTO v_bq_data
        FROM public.remote_employee_data
        WHERE email = v_email  -- FIXED: Direct comparison
        LIMIT 1;
        
        IF FOUND THEN
            RAISE NOTICE '✅ Found Prats in BigQuery!';
            RAISE NOTICE '   Title: %', v_bq_data.title;
            RAISE NOTICE '   Department: %', v_bq_data.department;
            RAISE NOTICE '   Team: %', v_bq_data.team;
            RAISE NOTICE '   Region: %', v_bq_data.region;
            RAISE NOTICE '   Country: %', v_bq_data.country;
            RAISE NOTICE '';
            
            -- Look up manager (FIXED: no LOWER())
            IF v_bq_data.manager_email IS NOT NULL THEN
                RAISE NOTICE '🔍 Looking up manager: %', v_bq_data.manager_email;
                SELECT id INTO v_manager_id
                FROM public.user_profiles
                WHERE email = v_bq_data.manager_email  -- FIXED: Direct comparison
                LIMIT 1;
                
                IF v_manager_id IS NOT NULL THEN
                    RAISE NOTICE '✅ Manager found in system';
                ELSE
                    RAISE NOTICE '⚠️  Manager not in system yet: %', v_bq_data.manager_name;
                END IF;
            END IF;
            
            RAISE NOTICE '';
            RAISE NOTICE '🔄 Updating profile...';
            
            -- Update profile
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
            
            RAISE NOTICE '✅ SUCCESS! Profile updated';
            RAISE NOTICE '   Rows updated: %', v_rows_updated;
            
        ELSE
            RAISE NOTICE '❌ ERROR: Prats not found in BigQuery';
            RAISE NOTICE '   Email searched: %', v_email;
            RAISE NOTICE '   This should not happen if Query #1 worked!';
            RETURN;
        END IF;
        
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ ERROR during enrichment: %', SQLERRM;
        RETURN;
    END;
    
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████';
    RAISE NOTICE '█  ENRICHMENT COMPLETE  █';
    RAISE NOTICE '████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- Show enriched profile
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
    END IF;
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
END $$;
