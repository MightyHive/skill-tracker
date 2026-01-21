-- ============================================================================
-- DATABASE FIX FOR LOGIN ISSUES
-- ============================================================================
-- This script fixes:
-- 1. Foreign key constraints missing ON UPDATE CASCADE (prevents profile ID linking)
-- 2. Restrictive email domain check (only allowed @monks.com)
-- 3. Trigger handle_new_user failing on existing emails (pre-seeded users)
-- ============================================================================

-- 1. FIX FOREIGN KEYS (Add ON UPDATE CASCADE)
-- This allows updating the profile ID from deterministic UUID to Supabase Auth UUID
-- even if the user has reports or skills already linked.

-- manager_id in user_profiles
ALTER TABLE IF EXISTS user_profiles 
  DROP CONSTRAINT IF EXISTS user_profiles_manager_id_fkey;
ALTER TABLE IF EXISTS user_profiles 
  ADD CONSTRAINT user_profiles_manager_id_fkey 
  FOREIGN KEY (manager_id) REFERENCES user_profiles(id) 
  ON UPDATE CASCADE ON DELETE SET NULL;

-- user_id in user_skills
ALTER TABLE IF EXISTS user_skills 
  DROP CONSTRAINT IF EXISTS user_skills_user_id_fkey;
ALTER TABLE IF EXISTS user_skills 
  ADD CONSTRAINT user_skills_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES user_profiles(id) 
  ON UPDATE CASCADE ON DELETE CASCADE;

-- user_id in user_certifications
ALTER TABLE IF EXISTS user_certifications 
  DROP CONSTRAINT IF EXISTS user_certifications_user_id_fkey;
ALTER TABLE IF EXISTS user_certifications 
  ADD CONSTRAINT user_certifications_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES user_profiles(id) 
  ON UPDATE CASCADE ON DELETE CASCADE;

-- user_id and actor_id in audit_events
ALTER TABLE IF EXISTS audit_events 
  DROP CONSTRAINT IF EXISTS audit_events_user_id_fkey,
  DROP CONSTRAINT IF EXISTS audit_events_actor_id_fkey;
ALTER TABLE IF EXISTS audit_events 
  ADD CONSTRAINT audit_events_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES user_profiles(id) 
  ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT audit_events_actor_id_fkey 
  FOREIGN KEY (actor_id) REFERENCES user_profiles(id) 
  ON UPDATE CASCADE ON DELETE SET NULL;

-- admin_id and target_user_id in admin_impersonation_sessions
ALTER TABLE IF EXISTS admin_impersonation_sessions 
  DROP CONSTRAINT IF EXISTS admin_impersonation_sessions_admin_id_fkey,
  DROP CONSTRAINT IF EXISTS admin_impersonation_sessions_target_user_id_fkey;
ALTER TABLE IF EXISTS admin_impersonation_sessions 
  ADD CONSTRAINT admin_impersonation_sessions_admin_id_fkey 
  FOREIGN KEY (admin_id) REFERENCES user_profiles(id) 
  ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT admin_impersonation_sessions_target_user_id_fkey 
  FOREIGN KEY (target_user_id) REFERENCES user_profiles(id) 
  ON UPDATE CASCADE ON DELETE CASCADE;

-- 2. FIX EMAIL DOMAIN CHECK
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS email_domain_check;
ALTER TABLE user_profiles ADD CONSTRAINT email_domain_check 
  CHECK (
    email LIKE '%@monks.com' OR 
    email LIKE '%@mediamonks.com' OR 
    email LIKE '%@jam3.com' OR 
    email LIKE '%@mightyhive.com'
  );

-- 3. FIX PROFILE TRIGGER (Handle existing emails)
-- This ensures that when a pre-seeded user logs in, the trigger UPDATES the record
-- to use the new Supabase Auth ID instead of failing with a unique constraint error.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, name, image, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture'),
    'team_member'
  )
  ON CONFLICT (email) DO UPDATE SET
    id = EXCLUDED.id,
    updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-apply trigger to ensure it's active
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

RAISE NOTICE '✅ Database fix applied successfully!';
