-- ============================================================================
-- PATCH: Enrich All Incomplete Profiles
-- ============================================================================
-- This script finds all users with incomplete profiles and enriches them
-- from BigQuery data
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  ENRICHING ALL INCOMPLETE PROFILES  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- ============================================================================
-- PART 1: Find users needing enrichment
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '1️⃣  USERS NEEDING ENRICHMENT';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
END $$;

-- Show users with incomplete profiles
SELECT 
    '📋 INCOMPLETE PROFILES' as section,
    email,
    name,
    title,
    department,
    team,
    manager_name,
    profile_completeness,
    CASE 
        WHEN profile_completeness < 50 THEN '⚠️  Needs enrichment'
        ELSE '✅ Already enriched'
    END as status
FROM public.user_profiles
WHERE profile_completeness < 50
ORDER BY email;

-- ============================================================================
-- PART 2: Enrich each user
-- ============================================================================

DO $$
DECLARE
    v_user RECORD;
    v_bq_data RECORD;
    v_manager_id UUID;
    v_enriched_count INTEGER := 0;
    v_failed_count INTEGER := 0;
    v_not_found_count INTEGER := 0;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '2️⃣  ENRICHING PROFILES';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
    
    -- Loop through all users with incomplete profiles
    FOR v_user IN 
        SELECT id, email, name, profile_completeness
        FROM public.user_profiles
        WHERE profile_completeness < 50
        ORDER BY email
    LOOP
        RAISE NOTICE '🔄 Processing: % (completeness: %)', v_user.email, v_user.profile_completeness;
        
        BEGIN
            -- Look up in BigQuery (no LOWER() for compatibility)
            SELECT * INTO v_bq_data
            FROM public.remote_employee_data
            WHERE email = v_user.email
            LIMIT 1;
            
            IF FOUND THEN
                RAISE NOTICE '   ✅ Found in BigQuery';
                RAISE NOTICE '      Title: %', v_bq_data.title;
                RAISE NOTICE '      Department: %', v_bq_data.department;
                RAISE NOTICE '      Team: %', v_bq_data.team;
                
                -- Look up manager
                v_manager_id := NULL;
                IF v_bq_data.manager_email IS NOT NULL THEN
                    SELECT id INTO v_manager_id
                    FROM public.user_profiles
                    WHERE email = v_bq_data.manager_email
                    LIMIT 1;
                    
                    IF v_manager_id IS NOT NULL THEN
                        RAISE NOTICE '      Manager: % (ID found)', v_bq_data.manager_name;
                    ELSE
                        RAISE NOTICE '      Manager: % (not in system yet)', v_bq_data.manager_name;
                    END IF;
                END IF;
                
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
                WHERE id = v_user.id;
                
                v_enriched_count := v_enriched_count + 1;
                RAISE NOTICE '   ✅ Profile enriched successfully';
                
            ELSE
                v_not_found_count := v_not_found_count + 1;
                RAISE NOTICE '   ⚠️  NOT found in BigQuery';
            END IF;
            
        EXCEPTION WHEN OTHERS THEN
            v_failed_count := v_failed_count + 1;
            RAISE NOTICE '   ❌ ERROR: %', SQLERRM;
        END;
        
        RAISE NOTICE '';
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '📊 ENRICHMENT SUMMARY';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '   ✅ Successfully enriched: %', v_enriched_count;
    RAISE NOTICE '   ⚠️  Not found in BigQuery: %', v_not_found_count;
    RAISE NOTICE '   ❌ Failed with errors: %', v_failed_count;
    RAISE NOTICE '';
END $$;

-- ============================================================================
-- PART 3: Update manager roles
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '3️⃣  UPDATING MANAGER ROLES';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
END $$;

-- Update all manager roles based on hierarchy
SELECT 
    '🔄 ROLE UPDATES' as section,
    email,
    old_role || ' → ' || new_role as role_change,
    direct_reports_count,
    CASE 
        WHEN old_role = 'team_member' AND new_role = 'manager' THEN '⬆️  Promoted to Manager'
        WHEN old_role = 'manager' AND new_role = 'team_member' THEN '⬇️  Demoted to Team Member'
        ELSE '✅ No change'
    END as action
FROM public.update_all_manager_roles()
ORDER BY direct_reports_count DESC;

-- ============================================================================
-- PART 4: Show final results
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '4️⃣  FINAL RESULTS';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
END $$;

-- Show all users after enrichment
SELECT 
    '📊 ALL PROFILES' as section,
    email,
    name,
    title,
    department,
    team,
    manager_name,
    role,
    profile_completeness,
    CASE 
        WHEN profile_completeness >= 50 THEN '✅ Enriched'
        ELSE '⚠️  Incomplete'
    END as status
FROM public.user_profiles
ORDER BY profile_completeness DESC, email;

-- Show manager relationships
SELECT 
    '👔 MANAGER HIERARCHY' as section,
    m.name as manager_name,
    m.email as manager_email,
    m.role as manager_role,
    COUNT(r.id) as team_size,
    STRING_AGG(r.name, ', ' ORDER BY r.name) as team_members
FROM public.user_profiles m
LEFT JOIN public.user_profiles r ON r.manager_id = m.id
WHERE EXISTS (
    SELECT 1 FROM public.user_profiles reports 
    WHERE reports.manager_id = m.id
)
GROUP BY m.id, m.name, m.email, m.role
ORDER BY team_size DESC, m.name;

-- Final message
DO $$
DECLARE
    v_total INTEGER;
    v_enriched INTEGER;
    v_incomplete INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_total FROM public.user_profiles;
    SELECT COUNT(*) INTO v_enriched FROM public.user_profiles WHERE profile_completeness >= 50;
    SELECT COUNT(*) INTO v_incomplete FROM public.user_profiles WHERE profile_completeness < 50;
    
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  PATCH COMPLETE  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Final Statistics:';
    RAISE NOTICE '   Total users: %', v_total;
    RAISE NOTICE '   Enriched profiles: % (%.0f%%)', v_enriched, (v_enriched::FLOAT / v_total * 100);
    RAISE NOTICE '   Incomplete profiles: % (%.0f%%)', v_incomplete, (v_incomplete::FLOAT / v_total * 100);
    RAISE NOTICE '';
    
    IF v_incomplete > 0 THEN
        RAISE NOTICE '⚠️  % users still have incomplete profiles', v_incomplete;
        RAISE NOTICE '   These users may not be in BigQuery';
        RAISE NOTICE '   Check the output above for details';
    ELSE
        RAISE NOTICE '✅ All users have been enriched successfully!';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '📢 Next steps:';
    RAISE NOTICE '   1. Review the results above';
    RAISE NOTICE '   2. Have users refresh their profile pages';
    RAISE NOTICE '   3. Verify manager relationships are correct';
    RAISE NOTICE '';
END $$;
