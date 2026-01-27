
-- ============================================================================
-- FIX AUTH TRIGGER (PUBLIC SCHEMA VERSION)
-- ============================================================================
-- This version defines the function in PUBLIC schema to avoid permission errors.
-- ============================================================================

-- 1. Create the function in PUBLIC schema (Safe)
CREATE OR REPLACE FUNCTION public.handle_new_user_safe()
RETURNS TRIGGER 
SECURITY DEFINER 
SET search_path = public
AS $$
DECLARE
  user_email TEXT;
  user_name TEXT;
  user_image TEXT;
BEGIN
  user_email := NEW.email;
  user_name := COALESCE(NEW.raw_user_meta_data->>'name', SPLIT_PART(user_email, '@', 1));
  user_image := COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture');

  -- Case Insensitive Check
  IF user_email ILIKE '%@monks.com' THEN
    INSERT INTO public.user_profiles (id, email, name, image, role, email_verified)
    VALUES (
      NEW.id, 
      user_email, 
      user_name, 
      user_image,
      'team_member',
      FALSE
    )
    ON CONFLICT (email) DO NOTHING; -- CRITICAL FIX: Don't crash if profile exists
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Error in handle_new_user_safe: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Drop the old trigger
-- NOTE: If this fails with permission denied, you may need to use the "Delete & Restore" workaround.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 3. Create the new trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_safe();

-- 4. Grant permissions
GRANT EXECUTE ON FUNCTION public.handle_new_user_safe() TO service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user_safe() TO supabase_auth_admin;
