-- ============================================================================
-- ENHANCED: Auto-assign Manager Roles Based on Organizational Hierarchy
-- ============================================================================
-- This function scans all user profiles and automatically assigns the
-- "manager" role to anyone who has direct reports in the system.
-- ============================================================================

-- Function to update all manager roles based on hierarchy
CREATE OR REPLACE FUNCTION public.update_all_manager_roles()
RETURNS TABLE (
    user_id UUID,
    email TEXT,
    old_role TEXT,
    new_role TEXT,
    direct_reports_count BIGINT  -- FIXED: Changed from INTEGER to BIGINT to match COUNT() return type
) AS $$
BEGIN
    RETURN QUERY
    WITH manager_stats AS (
        -- Find all users who have direct reports
        SELECT 
            up.id,
            up.email,
            up.role as current_role,
            COUNT(reports.id) as report_count
        FROM public.user_profiles up
        LEFT JOIN public.user_profiles reports ON reports.manager_id = up.id
        GROUP BY up.id, up.email, up.role
    ),
    role_updates AS (
        -- Determine what the role should be
        SELECT 
            ms.id,
            ms.email,
            ms.current_role as old_role,
            CASE 
                -- Keep admins as admins
                WHEN ms.current_role = 'admin' THEN 'admin'
                -- Promote to manager if they have reports
                WHEN ms.report_count > 0 THEN 'manager'
                -- Demote to team_member if no reports
                ELSE 'team_member'
            END as new_role,
            ms.report_count
        FROM manager_stats ms
        WHERE 
            -- Only update if role needs to change
            (ms.current_role = 'team_member' AND ms.report_count > 0)
            OR (ms.current_role = 'manager' AND ms.report_count = 0)
    )
    -- Update the roles
    UPDATE public.user_profiles up
    SET 
        role = ru.new_role,
        updated_at = NOW()
    FROM role_updates ru
    WHERE up.id = ru.id
    RETURNING 
        up.id as user_id,
        up.email,
        ru.old_role,
        up.role as new_role,
        ru.report_count as direct_reports_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.update_all_manager_roles() TO authenticated, service_role;

-- ============================================================================
-- ENHANCED: Enrich Profile on Login WITH Manager Role Assignment
-- ============================================================================
-- This version enriches the profile AND updates manager roles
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
      -- Look up in BigQuery (FIXED: no LOWER() for BigQuery compatibility)
      SELECT * INTO v_bq_data
      FROM public.remote_employee_data
      WHERE email = p_email
      LIMIT 1;
      
      IF FOUND THEN
        RAISE NOTICE '[Login Enrichment] ✅ Found BigQuery data, enriching profile';
        
        -- Look up manager if exists (FIXED: no LOWER())
        IF v_bq_data.manager_email IS NOT NULL THEN
          SELECT id INTO v_manager_id
          FROM public.user_profiles
          WHERE email = v_bq_data.manager_email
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
        
        -- NEW: Update manager roles for the entire organization
        RAISE NOTICE '[Login Enrichment] 🔄 Updating manager roles...';
        PERFORM public.update_all_manager_roles();
        RAISE NOTICE '[Login Enrichment] ✅ Manager roles updated';
        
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
    -- This ensures manager roles stay current
    RAISE NOTICE '[Login Enrichment] 🔄 Updating manager roles...';
    PERFORM public.update_all_manager_roles();
    RAISE NOTICE '[Login Enrichment] ✅ Manager roles updated';
  END IF;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.enrich_profile_on_login(UUID, TEXT) TO authenticated, service_role;

-- ============================================================================
-- ENHANCED: Trigger Function for New User Creation
-- ============================================================================
-- This version also updates manager roles after enrichment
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
      -- Look up employee data in BigQuery (FIXED: no LOWER())
      SELECT * INTO v_employee_data
      FROM public.remote_employee_data
      WHERE email = v_email
      LIMIT 1;
      
      IF FOUND THEN
        RAISE NOTICE '[Enrich Profile] ✅ Found employee data in BigQuery for %', v_email;
        
        -- Look up manager_id if manager_email exists (FIXED: no LOWER())
        IF v_employee_data.manager_email IS NOT NULL THEN
          SELECT id INTO v_manager_id
          FROM public.user_profiles
          WHERE email = v_employee_data.manager_email
          LIMIT 1;
          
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
        
        -- NEW: Update manager roles
        RAISE NOTICE '[Enrich Profile] 🔄 Updating manager roles...';
        PERFORM public.update_all_manager_roles();
        RAISE NOTICE '[Enrich Profile] ✅ Manager roles updated';
        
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
      -- If BigQuery lookup fails, create basic profile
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
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '████████████████████████████████████████████████████████████';
  RAISE NOTICE '█  ENHANCED MANAGER ROLE ASSIGNMENT - INSTALLED  █';
  RAISE NOTICE '████████████████████████████████████████████████████████████';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Functions created:';
  RAISE NOTICE '   1. update_all_manager_roles() - Scans org and assigns manager roles';
  RAISE NOTICE '   2. enrich_profile_on_login() - Enriches + updates manager roles';
  RAISE NOTICE '   3. enrich_user_profile() - Trigger function with manager role update';
  RAISE NOTICE '';
  RAISE NOTICE '🔧 How it works:';
  RAISE NOTICE '   - After profile enrichment from BigQuery';
  RAISE NOTICE '   - Scans ALL users in the system';
  RAISE NOTICE '   - Finds anyone with direct reports';
  RAISE NOTICE '   - Automatically promotes them to "manager" role';
  RAISE NOTICE '   - Demotes managers with no reports back to "team_member"';
  RAISE NOTICE '   - Preserves "admin" role (never changes)';
  RAISE NOTICE '';
  RAISE NOTICE '📋 When it runs:';
  RAISE NOTICE '   - On every user login (via enrich_profile_on_login)';
  RAISE NOTICE '   - On new user signup (via enrich_user_profile trigger)';
  RAISE NOTICE '   - Can be called manually: SELECT * FROM update_all_manager_roles();';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Next steps:';
  RAISE NOTICE '   1. Test by running: SELECT * FROM update_all_manager_roles();';
  RAISE NOTICE '   2. Check results in user_profiles table';
  RAISE NOTICE '   3. Have a user log in to test automatic assignment';
  RAISE NOTICE '';
END $$;
