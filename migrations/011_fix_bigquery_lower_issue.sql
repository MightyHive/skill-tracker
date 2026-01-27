-- ============================================================================
-- FIXED: Update enrich_user_profile trigger function (BigQuery Compatible)
-- ============================================================================
-- This removes LOWER() calls that don't work with BigQuery foreign tables
-- ============================================================================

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
      -- Look up employee data in BigQuery (FIXED: removed LOWER())
      SELECT * INTO v_employee_data
      FROM public.remote_employee_data
      WHERE email = v_email  -- FIXED: Direct comparison
      LIMIT 1;
      
      IF FOUND THEN
        RAISE NOTICE '[Enrich Profile] ✅ Found employee data in BigQuery for %', v_email;
        
        -- Look up manager_id if manager_email exists (FIXED: removed LOWER())
        IF v_employee_data.manager_email IS NOT NULL THEN
          -- Try to find existing manager profile
          SELECT id INTO v_manager_id
          FROM public.user_profiles
          WHERE email = v_employee_data.manager_email  -- FIXED: Direct comparison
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

-- Success message
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ FIXED enrich_user_profile() trigger function updated!';
  RAISE NOTICE '';
  RAISE NOTICE '🔧 Changes made:';
  RAISE NOTICE '   - Removed ALL LOWER() function calls';
  RAISE NOTICE '   - Now uses direct email comparison';
  RAISE NOTICE '   - Compatible with BigQuery foreign tables';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT: Email matching is now case-sensitive';
  RAISE NOTICE '   Ensure emails in auth.users match BigQuery exactly';
  RAISE NOTICE '';
END $$;
