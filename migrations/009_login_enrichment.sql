-- ============================================================================
-- MIGRATION 009: Auto-Enrich Profile on Login
-- ============================================================================
-- Purpose: Automatically enrich user profiles from BigQuery on every login
-- if profile completeness is below 50%
-- ============================================================================

-- Create function to enrich profile from BigQuery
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
      -- Look up in BigQuery
      SELECT * INTO v_bq_data
      FROM public.remote_employee_data
      WHERE LOWER(email) = LOWER(p_email)
      LIMIT 1;
      
      IF FOUND THEN
        RAISE NOTICE '[Login Enrichment] ✅ Found BigQuery data, enriching profile';
        
        -- Look up manager if exists
        IF v_bq_data.manager_email IS NOT NULL THEN
          SELECT id INTO v_manager_id
          FROM public.user_profiles
          WHERE LOWER(email) = LOWER(v_bq_data.manager_email)
          LIMIT 1;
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
          manager_id = v_manager_id,
          profile_completeness = 50,
          updated_at = NOW()
        WHERE id = p_user_id;
        
        RAISE NOTICE '[Login Enrichment] ✅ Profile enriched successfully';
      ELSE
        RAISE NOTICE '[Login Enrichment] ⚠️  No BigQuery data found for %', p_email;
      END IF;
      
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING '[Login Enrichment] ❌ BigQuery lookup failed: %', SQLERRM;
      -- Don't fail login if enrichment fails
    END;
  ELSE
    RAISE NOTICE '[Login Enrichment] Profile already enriched (completeness: %)', v_current_completeness;
  END IF;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.enrich_profile_on_login(UUID, TEXT) TO authenticated, service_role;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ Migration 009 completed successfully!';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Login enrichment function created';
  RAISE NOTICE '   Call this function in your auth callback:';
  RAISE NOTICE '   SELECT enrich_profile_on_login(user_id, email);';
  RAISE NOTICE '';
END $$;
