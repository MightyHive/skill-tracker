-- ============================================================================
-- FIXED: Create enrichment function WITHOUT LOWER()
-- ============================================================================
-- This version works with BigQuery foreign tables
-- ============================================================================

-- Add manager_name column if not exists
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS manager_name TEXT;

-- Create the FIXED login enrichment function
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
      -- Look up in BigQuery (FIXED: removed LOWER() for BigQuery compatibility)
      SELECT * INTO v_bq_data
      FROM public.remote_employee_data
      WHERE email = p_email  -- FIXED: Direct comparison, no LOWER()
      LIMIT 1;
      
      IF FOUND THEN
        RAISE NOTICE '[Login Enrichment] ✅ Found BigQuery data, enriching profile';
        
        -- Look up manager if exists (FIXED: removed LOWER())
        IF v_bq_data.manager_email IS NOT NULL THEN
          SELECT id INTO v_manager_id
          FROM public.user_profiles
          WHERE email = v_bq_data.manager_email  -- FIXED: Direct comparison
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
  RAISE NOTICE '✅ FIXED enrichment function created!';
  RAISE NOTICE '';
  RAISE NOTICE '🔧 Changes made:';
  RAISE NOTICE '   - Removed LOWER() function calls (not supported by BigQuery)';
  RAISE NOTICE '   - Now uses direct email comparison';
  RAISE NOTICE '   - Should work with BigQuery foreign tables';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT: Emails must match EXACTLY (case-sensitive)';
  RAISE NOTICE '   BigQuery email: prats.kulkarni@monks.com';
  RAISE NOTICE '   User email:     prats.kulkarni@monks.com';
  RAISE NOTICE '   These must be identical!';
  RAISE NOTICE '';
END $$;
