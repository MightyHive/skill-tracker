-- ============================================================================
-- MIGRATION 010: Add manager_name field to user_profiles
-- ============================================================================
-- Purpose: Store manager name from BigQuery even if manager isn't in system yet
-- ============================================================================

-- Add manager_name column to user_profiles
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS manager_name TEXT;

-- Update existing profiles with manager names from BigQuery
UPDATE public.user_profiles up
SET manager_name = red.manager_name
FROM public.remote_employee_data red
WHERE LOWER(up.email) = LOWER(red.email)
  AND red.manager_name IS NOT NULL
  AND up.manager_name IS NULL;

-- Update the enrich_user_profile function to include manager_name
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
          
          IF v_manager_id IS NULL THEN
            RAISE NOTICE '[Enrich Profile] Manager not found, will be linked when they sign up: %', v_employee_data.manager_email;
          ELSE
            RAISE NOTICE '[Enrich Profile] Manager found: % (ID: %)', v_employee_data.manager_email, v_manager_id;
          END IF;
        END IF;
        
        -- Upsert enriched profile (now includes manager_name)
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
          manager_name,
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
          v_employee_data.title,
          v_employee_data.team,
          v_employee_data.department,
          v_employee_data.country,
          v_employee_data.region,
          v_employee_data.employee_id,
          v_manager_id,
          v_employee_data.manager_name,
          50,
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
          manager_name = EXCLUDED.manager_name,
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
          10,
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

-- Update the login enrichment function to include manager_name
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

-- Update Yoann's profile with manager name
UPDATE public.user_profiles
SET manager_name = 'Nik Cuculovski'
WHERE email = 'yoann.leny@monks.com';

-- Success message
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ Migration 010 completed successfully!';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Changes:';
  RAISE NOTICE '   ✅ Added manager_name column to user_profiles';
  RAISE NOTICE '   ✅ Updated enrich_user_profile() function';
  RAISE NOTICE '   ✅ Updated enrich_profile_on_login() function';
  RAISE NOTICE '   ✅ Backfilled manager names from BigQuery';
  RAISE NOTICE '';
  RAISE NOTICE '🔄 Manager name will now be displayed even if manager is not in system';
  RAISE NOTICE '';
END $$;
