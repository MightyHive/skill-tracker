-- ============================================================================
-- PATCH: Fix Manager Relationships
-- ============================================================================
-- This script updates manager_id for all users based on manager_email
-- from BigQuery, ensuring manager relationships are correctly linked
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  FIXING MANAGER RELATIONSHIPS  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
END $$;

-- ============================================================================
-- PART 1: Show current state
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '1️⃣  CURRENT MANAGER RELATIONSHIPS';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
END $$;

-- Show current manager relationships
SELECT 
    '📋 CURRENT STATE' as section,
    up.email,
    up.name,
    up.manager_name as manager_name_text,
    CASE 
        WHEN up.manager_id IS NOT NULL THEN '✅ Linked'
        WHEN up.manager_name IS NOT NULL THEN '⚠️  Name only (not linked)'
        ELSE '❌ No manager'
    END as manager_status,
    m.email as manager_email_linked
FROM public.user_profiles up
LEFT JOIN public.user_profiles m ON m.id = up.manager_id
ORDER BY 
    CASE 
        WHEN up.manager_name IS NOT NULL AND up.manager_id IS NULL THEN 1
        ELSE 2
    END,
    up.email;

-- ============================================================================
-- PART 2: Fix manager relationships from BigQuery
-- ============================================================================

DO $$
DECLARE
    v_user RECORD;
    v_bq_data RECORD;
    v_manager_id UUID;
    v_fixed_count INTEGER := 0;
    v_not_found_count INTEGER := 0;
    v_no_manager_count INTEGER := 0;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '2️⃣  UPDATING MANAGER RELATIONSHIPS';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
    
    -- Loop through all users
    FOR v_user IN 
        SELECT id, email, name, manager_id, manager_name
        FROM public.user_profiles
        ORDER BY email
    LOOP
        RAISE NOTICE '🔄 Processing: %', v_user.email;
        
        BEGIN
            -- Look up in BigQuery to get manager_email
            SELECT * INTO v_bq_data
            FROM public.remote_employee_data
            WHERE email = v_user.email
            LIMIT 1;
            
            IF FOUND THEN
                IF v_bq_data.manager_email IS NOT NULL THEN
                    RAISE NOTICE '   Manager in BigQuery: %', v_bq_data.manager_email;
                    
                    -- Look up manager in user_profiles
                    SELECT id INTO v_manager_id
                    FROM public.user_profiles
                    WHERE email = v_bq_data.manager_email
                    LIMIT 1;
                    
                    IF v_manager_id IS NOT NULL THEN
                        -- Update manager_id and manager_name
                        UPDATE public.user_profiles
                        SET
                            manager_id = v_manager_id,
                            manager_name = v_bq_data.manager_name,
                            updated_at = NOW()
                        WHERE id = v_user.id
                        AND (manager_id IS DISTINCT FROM v_manager_id 
                             OR manager_name IS DISTINCT FROM v_bq_data.manager_name);
                        
                        IF FOUND THEN
                            v_fixed_count := v_fixed_count + 1;
                            RAISE NOTICE '   ✅ Manager linked: % (ID: %)', v_bq_data.manager_name, v_manager_id;
                        ELSE
                            RAISE NOTICE '   ℹ️  Already correct';
                        END IF;
                    ELSE
                        -- Manager not in system yet, just update name
                        UPDATE public.user_profiles
                        SET
                            manager_name = v_bq_data.manager_name,
                            updated_at = NOW()
                        WHERE id = v_user.id
                        AND manager_name IS DISTINCT FROM v_bq_data.manager_name;
                        
                        v_not_found_count := v_not_found_count + 1;
                        RAISE NOTICE '   ⚠️  Manager not in system: % (%)', v_bq_data.manager_name, v_bq_data.manager_email;
                    END IF;
                ELSE
                    v_no_manager_count := v_no_manager_count + 1;
                    RAISE NOTICE '   ℹ️  No manager in BigQuery';
                END IF;
            ELSE
                RAISE NOTICE '   ⚠️  User not found in BigQuery';
            END IF;
            
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '   ❌ ERROR: %', SQLERRM;
        END;
        
        RAISE NOTICE '';
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '📊 UPDATE SUMMARY';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '   ✅ Manager relationships fixed: %', v_fixed_count;
    RAISE NOTICE '   ⚠️  Managers not in system yet: %', v_not_found_count;
    RAISE NOTICE '   ℹ️  Users with no manager: %', v_no_manager_count;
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

-- Update manager roles based on new relationships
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
    RAISE NOTICE '4️⃣  FINAL MANAGER RELATIONSHIPS';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
END $$;

-- Show updated manager relationships
SELECT 
    '📊 UPDATED STATE' as section,
    up.email as employee_email,
    up.name as employee_name,
    up.role as employee_role,
    up.manager_name as manager_name_text,
    m.email as manager_email_linked,
    m.role as manager_role,
    CASE 
        WHEN up.manager_id IS NOT NULL THEN '✅ Linked'
        WHEN up.manager_name IS NOT NULL THEN '⚠️  Name only (manager not in system)'
        ELSE '❌ No manager'
    END as status
FROM public.user_profiles up
LEFT JOIN public.user_profiles m ON m.id = up.manager_id
ORDER BY up.email;

-- Show manager hierarchy
SELECT 
    '👔 MANAGER TEAMS' as section,
    m.name as manager_name,
    m.email as manager_email,
    m.role as manager_role,
    COUNT(r.id) as team_size,
    STRING_AGG(r.name, ', ' ORDER BY r.name) as team_members
FROM public.user_profiles m
INNER JOIN public.user_profiles r ON r.manager_id = m.id
GROUP BY m.id, m.name, m.email, m.role
ORDER BY team_size DESC, m.name;

-- Specific check for Prats
DO $$
DECLARE
    v_prats RECORD;
    v_matt RECORD;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '5️⃣  SPECIFIC CHECK: PRATS → MATT';
    RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    RAISE NOTICE '';
    
    -- Get Prats's info
    SELECT * INTO v_prats
    FROM public.user_profiles
    WHERE email ILIKE '%prats%'
    LIMIT 1;
    
    IF v_prats.id IS NOT NULL THEN
        RAISE NOTICE '👤 Prats Kulkarni:';
        RAISE NOTICE '   Email: %', v_prats.email;
        RAISE NOTICE '   Manager Name: %', v_prats.manager_name;
        
        IF v_prats.manager_id IS NOT NULL THEN
            -- Get Matt's info
            SELECT * INTO v_matt
            FROM public.user_profiles
            WHERE id = v_prats.manager_id;
            
            RAISE NOTICE '   Manager ID: % ✅', v_prats.manager_id;
            RAISE NOTICE '   Manager Email: %', v_matt.email;
            RAISE NOTICE '   Manager Role: %', v_matt.role;
            RAISE NOTICE '';
            RAISE NOTICE '✅ Prats → Matt relationship is CORRECT!';
        ELSE
            RAISE NOTICE '   Manager ID: NULL ❌';
            RAISE NOTICE '';
            RAISE NOTICE '❌ Prats → Matt relationship is BROKEN!';
            RAISE NOTICE '   Manager name is set but ID is not linked';
        END IF;
    ELSE
        RAISE NOTICE '❌ Prats not found in database';
    END IF;
    
    RAISE NOTICE '';
END $$;

-- Final message
DO $$
DECLARE
    v_total INTEGER;
    v_linked INTEGER;
    v_unlinked INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_total 
    FROM public.user_profiles 
    WHERE manager_name IS NOT NULL;
    
    SELECT COUNT(*) INTO v_linked 
    FROM public.user_profiles 
    WHERE manager_id IS NOT NULL;
    
    SELECT COUNT(*) INTO v_unlinked 
    FROM public.user_profiles 
    WHERE manager_name IS NOT NULL AND manager_id IS NULL;
    
    RAISE NOTICE '';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '█  PATCH COMPLETE  █';
    RAISE NOTICE '████████████████████████████████████████████████████████████';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Manager Relationship Statistics:';
    RAISE NOTICE '   Users with manager assigned: %', v_total;
    RAISE NOTICE '   Managers linked (ID set): %', v_linked;
    RAISE NOTICE '   Managers unlinked (name only): %', v_unlinked;
    RAISE NOTICE '';
    
    IF v_unlinked > 0 THEN
        RAISE NOTICE '⚠️  % managers are not linked (not in system yet)', v_unlinked;
        RAISE NOTICE '   These managers need to log in to create their profiles';
    ELSE
        RAISE NOTICE '✅ All manager relationships are properly linked!';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '📢 Next steps:';
    RAISE NOTICE '   1. Review the manager hierarchy above';
    RAISE NOTICE '   2. Have users refresh their profile pages';
    RAISE NOTICE '   3. Verify Prats shows Matt as his manager';
    RAISE NOTICE '';
END $$;
