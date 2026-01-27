-- ============================================================================
-- STEP 1: RUN THIS MIGRATION FIRST
-- ============================================================================
-- This creates the enrich_profile_on_login() function
-- Copy migration 010 which has the latest version with manager_name support
-- ============================================================================

-- Add manager_name column to user_profiles (if not exists)
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS manager_name TEXT;

-- Create the login enrichment function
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
        
        -- Update profile with BigQuery data (now includes manager_name)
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
  RAISE NOTICE '✅ Migration completed successfully!';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Login enrichment function created';
  RAISE NOTICE '   You can now use: SELECT enrich_profile_on_login(user_id, email);';
  RAISE NOTICE '';
END $$;
