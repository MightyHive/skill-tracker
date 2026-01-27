-- ============================================================================
-- MIGRATION 008: BigQuery User Profile Enrichment
-- ============================================================================
-- Purpose: Automatically enrich user profiles from BigQuery when users sign up
-- BigQuery Table: skill-tracker-app-484003.skill_tracker.user_profile_workday
-- ============================================================================

-- ============================================================================
-- TASK 1: BigQuery Wrapper Setup
-- ============================================================================

-- Step 1: Enable the wrappers extension
CREATE EXTENSION IF NOT EXISTS wrappers WITH SCHEMA extensions;

-- Step 2: Create BigQuery FDW server
-- Note: You'll need to configure credentials in Supabase Dashboard
-- Dashboard > Database > Wrappers > BigQuery
DROP SERVER IF EXISTS bigquery_server CASCADE;
CREATE SERVER bigquery_server
  FOREIGN DATA WRAPPER bigquery_wrapper
  OPTIONS (
    project_id 'skill-tracker-app-484003',
    dataset_id 'skill_tracker'
  );

-- Step 3: Create foreign table mapping to BigQuery
-- Schema matches: skill-tracker-app-484003.skill_tracker.user_profile_workday
DROP FOREIGN TABLE IF EXISTS public.remote_employee_data CASCADE;
CREATE FOREIGN TABLE public.remote_employee_data (
  employee_id TEXT,
  email TEXT,
  title TEXT,
  department TEXT,
  team TEXT,
  manager_name TEXT,
  manager_email TEXT,
  region TEXT,
  country TEXT
)
SERVER bigquery_server
OPTIONS (
  table 'user_profile_workday'
);

-- Grant permissions
GRANT SELECT ON public.remote_employee_data TO postgres, authenticated, service_role;

-- ============================================================================
-- TASK 2: Enrichment Logic
-- ============================================================================

-- Function to enrich user profile from BigQuery
CREATE OR REPLACE FUNCTION public.enrich_user_profile()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_email TEXT;
  v_user_name TEXT;
  v_user_image TEXT;
  v_employee_data RECORD;
  v_manager_id TEXT;
BEGIN
  -- Get user email and metadata from auth.users
  v_email := NEW.email;
  v_user_name := COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(v_email, '@', 1));
  v_user_image := COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture');
  
  RAISE NOTICE '[Enrich Profile] Processing user: % (ID: %)', v_email, NEW.id;
  
  -- Only enrich @monks.com emails
  IF v_email LIKE '%@monks.com' OR v_email LIKE '%@mediamonks.com' OR v_email LIKE '%@jam3.com' OR v_email LIKE '%@mightyhive.com' THEN
    RAISE NOTICE '[Enrich Profile] Email domain matches, attempting BigQuery lookup';
    
    BEGIN
      -- Look up employee data in BigQuery
      SELECT * INTO v_employee_data
      FROM public.remote_employee_data
      WHERE LOWER(email) = LOWER(v_email)
      LIMIT 1;
      
      IF FOUND THEN
        RAISE NOTICE '[Enrich Profile] ✅ Found employee data in BigQuery for %', v_email;
        
        -- Look up manager_id if manager_email exists
        IF v_employee_data.manager_email IS NOT NULL THEN
          -- Try to find existing manager profile
          SELECT id INTO v_manager_id
          FROM public.user_profiles
          WHERE LOWER(email) = LOWER(v_employee_data.manager_email)
          LIMIT 1;
          
          -- If manager doesn't exist yet, create a placeholder profile
          IF v_manager_id IS NULL THEN
            RAISE NOTICE '[Enrich Profile] Manager not found, will be linked when they sign up: %', v_employee_data.manager_email;
          ELSE
            RAISE NOTICE '[Enrich Profile] Manager found: % (ID: %)', v_employee_data.manager_email, v_manager_id;
          END IF;
        END IF;
        
        -- Upsert enriched profile
        INSERT INTO public.user_profiles (
          id,
          email,
          name,
          image,
          role,
          title,
          team,
          department,
          country,
          region,
          employee_id,
          manager_id,
          profile_completeness,
          last_login_at,
          created_at,
          updated_at
        ) VALUES (
          NEW.id,
          v_email,
          v_user_name, -- Use name from auth metadata since BigQuery doesn't have full_name
          v_user_image,
          'team_member', -- Default role, can be updated later
          v_employee_data.title, -- BigQuery field is 'title' not 'job_title'
          v_employee_data.team,
          v_employee_data.department,
          v_employee_data.country,
          v_employee_data.region,
          v_employee_data.employee_id,
          v_manager_id,
          50, -- Higher completeness since we have BigQuery data
          NOW(),
          NOW(),
          NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          title = EXCLUDED.title,
          team = EXCLUDED.team,
          department = EXCLUDED.department,
          country = EXCLUDED.country,
          region = EXCLUDED.region,
          employee_id = EXCLUDED.employee_id,
          manager_id = EXCLUDED.manager_id,
          profile_completeness = EXCLUDED.profile_completeness,
          last_login_at = NOW(),
          updated_at = NOW();
        
        RAISE NOTICE '[Enrich Profile] ✅ Profile enriched successfully from BigQuery';
        
      ELSE
        -- Employee not found in BigQuery - create basic profile
        RAISE NOTICE '[Enrich Profile] ⚠️  Employee not found in BigQuery, creating basic profile';
        
        INSERT INTO public.user_profiles (
          id,
          email,
          name,
          image,
          role,
          profile_completeness,
          last_login_at,
          created_at,
          updated_at
        ) VALUES (
          NEW.id,
          v_email,
          v_user_name,
          v_user_image,
          'team_member',
          10, -- Low completeness - needs manual update
          NOW(),
          NOW(),
          NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          last_login_at = NOW(),
          updated_at = NOW();
        
        RAISE NOTICE '[Enrich Profile] ✅ Basic profile created (not in BigQuery)';
      END IF;
      
    EXCEPTION WHEN OTHERS THEN
      -- If BigQuery lookup fails, create basic profile to prevent login failure
      RAISE WARNING '[Enrich Profile] ❌ BigQuery lookup failed: %. Creating basic profile.', SQLERRM;
      
      INSERT INTO public.user_profiles (
        id,
        email,
        name,
        image,
        role,
        profile_completeness,
        last_login_at,
        created_at,
        updated_at
      ) VALUES (
        NEW.id,
        v_email,
        v_user_name,
        v_user_image,
        'team_member',
        10,
        NOW(),
        NOW(),
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        last_login_at = NOW(),
        updated_at = NOW();
      
      RAISE NOTICE '[Enrich Profile] ✅ Fallback profile created';
    END;
    
  ELSE
    -- Non-monks email - create basic profile
    RAISE NOTICE '[Enrich Profile] Non-monks email, creating basic profile';
    
    INSERT INTO public.user_profiles (
      id,
      email,
      name,
      image,
      role,
      profile_completeness,
      last_login_at,
      created_at,
      updated_at
    ) VALUES (
      NEW.id,
      v_email,
      v_user_name,
      v_user_image,
      'team_member',
      10,
      NOW(),
      NOW(),
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      last_login_at = NOW(),
      updated_at = NOW();
    
    RAISE NOTICE '[Enrich Profile] ✅ Basic profile created (non-monks domain)';
  END IF;
  
  RETURN NEW;
END;
$$;

-- ============================================================================
-- TASK 3: Create Trigger
-- ============================================================================

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger to enrich profile on user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.enrich_user_profile();

-- ============================================================================
-- Verification Queries
-- ============================================================================

-- Test BigQuery connection (run this manually)
-- SELECT COUNT(*) as total_employees FROM public.remote_employee_data;

-- View sample data from BigQuery
-- SELECT email, title, department, team, region, country, manager_email 
-- FROM public.remote_employee_data 
-- LIMIT 5;

-- Check if trigger exists
SELECT 
  trigger_name, 
  event_manipulation, 
  event_object_table, 
  action_statement
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- ============================================================================
-- Success Messages
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ Migration 008 completed successfully!';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Next Steps:';
  RAISE NOTICE '1. Configure BigQuery credentials in Supabase Dashboard:';
  RAISE NOTICE '   Dashboard > Database > Wrappers > BigQuery';
  RAISE NOTICE '   - Add your service account JSON key';
  RAISE NOTICE '   - Test the connection';
  RAISE NOTICE '';
  RAISE NOTICE '2. Verify BigQuery connection:';
  RAISE NOTICE '   SELECT COUNT(*) FROM public.remote_employee_data;';
  RAISE NOTICE '';
  RAISE NOTICE '3. Test the enrichment flow:';
  RAISE NOTICE '   - Create a test user in Supabase Auth dashboard';
  RAISE NOTICE '   - Use a @monks.com email that exists in BigQuery';
  RAISE NOTICE '   - Check user_profiles table for enriched data';
  RAISE NOTICE '';
  RAISE NOTICE '4. Adjust remote_employee_data column mappings if needed';
  RAISE NOTICE '   based on your actual BigQuery schema';
  RAISE NOTICE '';
END $$;
