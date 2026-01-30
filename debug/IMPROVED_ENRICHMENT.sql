-- ============================================================================
-- IMPROVED ENRICHMENT FUNCTION
-- ============================================================================
-- This fixes the root cause: better manager_id lookup with fallbacks
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enrich_profile_on_login(p_user_id UUID, p_email TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_completeness INTEGER;
  v_bq_data RECORD;
  v_manager_id UUID;
BEGIN
  -- Check current profile completeness
  SELECT profile_completeness INTO v_current_completeness
  FROM public.user_profiles
  WHERE id = p_user_id;
  
  -- Only enrich if completeness is below 50%
  IF v_current_completeness < 50 THEN
    RAISE NOTICE '[Login Enrichment] Profile completeness is %, attempting BigQuery lookup for %', v_current_completeness, p_email;
    
    BEGIN
      -- Look up in BigQuery (case-insensitive)
      SELECT * INTO v_bq_data
      FROM public.remote_employee_data
      WHERE LOWER(email) = LOWER(p_email)
      LIMIT 1;
      
      IF FOUND THEN
        RAISE NOTICE '[Login Enrichment] ✅ Found BigQuery data, enriching profile';
        
        -- IMPROVED: Look up manager with multiple fallback strategies
        IF v_bq_data.manager_email IS NOT NULL THEN
          -- Strategy 1: Exact email match (case-insensitive)
          SELECT id INTO v_manager_id
          FROM public.user_profiles
          WHERE LOWER(email) = LOWER(v_bq_data.manager_email)
          LIMIT 1;
          
          -- Strategy 2: If not found, try matching by name from manager_name
          IF v_manager_id IS NULL AND v_bq_data.manager_name IS NOT NULL THEN
            SELECT id INTO v_manager_id
            FROM public.user_profiles
            WHERE name = v_bq_data.manager_name
               OR name LIKE '%' || v_bq_data.manager_name || '%'
               OR v_bq_data.manager_name LIKE '%' || name || '%'
            LIMIT 1;
            
            IF v_manager_id IS NOT NULL THEN
              RAISE NOTICE '[Login Enrichment] ⚠️  Manager found by name fallback: %', v_bq_data.manager_name;
            END IF;
          END IF;
          
          -- Log if manager lookup failed
          IF v_manager_id IS NULL THEN
            RAISE WARNING '[Login Enrichment] ⚠️  Manager not found: email=%, name=%', 
              v_bq_data.manager_email, v_bq_data.manager_name;
            RAISE WARNING '[Login Enrichment] The manager may not have logged in yet. manager_name will be set but manager_id will be NULL';
          ELSE
            RAISE NOTICE '[Login Enrichment] ✅ Manager found: %', v_manager_id;
          END IF;
        END IF;
        
        -- Update profile with BigQuery data
        UPDATE public.user_profiles
        SET
          title = v_bq_data.title,
          department = v_bq_data.department,
          team = v_bq_data.team,
          region = v_bq_data.region,
          country = v_bq_data.country,
          employee_id = v_bq_data.employee_id,
          manager_id = v_manager_id,  -- May be NULL if manager not found
          manager_name = v_bq_data.manager_name,  -- Always set for reference
          profile_completeness = 50,
          updated_at = NOW()
        WHERE id = p_user_id;
        
        RAISE NOTICE '[Login Enrichment] ✅ Profile enriched successfully';
        
        -- NEW: Update manager roles for the entire organization
        RAISE NOTICE '[Login Enrichment] 🔄 Updating manager roles...';
        PERFORM public.update_all_manager_roles();
        RAISE NOTICE '[Login Enrichment] ✅ Manager roles updated';
        
        -- NEW: Try to fix any broken manager relationships
        RAISE NOTICE '[Login Enrichment] 🔄 Checking for broken manager relationships...';
        PERFORM public.fix_broken_manager_relationships();
        
      ELSE
        RAISE NOTICE '[Login Enrichment] ⚠️  No BigQuery data found for %', p_email;
      END IF;
      
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING '[Login Enrichment] ❌ BigQuery lookup failed: %', SQLERRM;
      -- Don't fail login if enrichment fails
    END;
  ELSE
    RAISE NOTICE '[Login Enrichment] Profile already enriched (completeness: %)', v_current_completeness;
    
    -- Still update manager roles even if profile is complete
    RAISE NOTICE '[Login Enrichment] 🔄 Updating manager roles...';
    PERFORM public.update_all_manager_roles();
    
    -- NEW: Try to fix any broken manager relationships
    PERFORM public.fix_broken_manager_relationships();
  END IF;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.enrich_profile_on_login(UUID, TEXT) TO authenticated, service_role;

-- ============================================================================
-- NEW FUNCTION: Fix Broken Manager Relationships
-- ============================================================================
-- This function repairs manager_id foreign keys that are NULL but manager_name is set
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fix_broken_manager_relationships()
RETURNS TABLE (
    employee_id UUID,
    employee_email TEXT,
    manager_name_text TEXT,
    fixed_manager_id UUID,
    fixed_manager_email TEXT
) AS $$
BEGIN
    -- Find and fix broken relationships
    RETURN QUERY
    WITH fixes AS (
        UPDATE user_profiles reports
        SET 
            manager_id = managers.id,
            updated_at = NOW()
        FROM user_profiles managers
        WHERE reports.manager_name IS NOT NULL
          AND reports.manager_id IS NULL
          AND (
              -- Match by exact name
              managers.name = reports.manager_name
              -- Or fuzzy match
              OR reports.manager_name LIKE '%' || managers.name || '%'
              OR managers.name LIKE '%' || reports.manager_name || '%'
              -- Or match via BigQuery
              OR EXISTS (
                  SELECT 1 FROM remote_employee_data bq
                  WHERE bq.email = reports.email
                  AND LOWER(managers.email) = LOWER(bq.manager_email)
              )
          )
          AND managers.id != reports.id
        RETURNING 
            reports.id,
            reports.email,
            reports.manager_name,
            reports.manager_id,
            managers.email
    )
    SELECT * FROM fixes;
    
    -- After fixing, update manager roles
    PERFORM public.update_all_manager_roles();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.fix_broken_manager_relationships() TO authenticated, service_role;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '════════════════════════════════════════════════════════════════════════';
    RAISE NOTICE '✅ IMPROVED ENRICHMENT FUNCTIONS INSTALLED';
    RAISE NOTICE '════════════════════════════════════════════════════════════════════════';
    RAISE NOTICE '';
    RAISE NOTICE 'Improvements:';
    RAISE NOTICE '  1. ✅ Better manager lookup with fallback strategies';
    RAISE NOTICE '  2. ✅ Case-insensitive email matching';
    RAISE NOTICE '  3. ✅ Fuzzy name matching when email fails';
    RAISE NOTICE '  4. ✅ Automatic repair of broken manager relationships';
    RAISE NOTICE '  5. ✅ Better logging to debug issues';
    RAISE NOTICE '';
    RAISE NOTICE 'New function: fix_broken_manager_relationships()';
    RAISE NOTICE '  - Finds users with manager_name but no manager_id';
    RAISE NOTICE '  - Attempts to match them to existing profiles';
    RAISE NOTICE '  - Updates manager roles after fixes';
    RAISE NOTICE '';
    RAISE NOTICE 'Next: Run FIX_MANAGER_ID_INTEGRITY.sql to fix existing data';
    RAISE NOTICE '';
    RAISE NOTICE '════════════════════════════════════════════════════════════════════════';
    RAISE NOTICE '';
END $$;
