-- ============================================================================
-- UPDATE ROLES: AUTOMATE MANAGER STATUS
-- ============================================================================

-- 1. IDENTIFY AND UPDATE MANAGERS
-- Any user who is listed as a manager for someone else should be a 'manager'
-- but we don't want to downgrade 'admin' users.
UPDATE user_profiles
SET role = 'manager'
WHERE id IN (SELECT DISTINCT manager_id FROM user_profiles WHERE manager_id IS NOT NULL)
AND role = 'team_member';

-- 2. ENSURE YOANN IS ADMIN (AND HAS MANAGER ROLE IMPLICITLY)
-- Since a user can only have one role string, we keep Yoann as 'admin'
-- but the logic in the apps will ensure admins who are managers see their team.
UPDATE user_profiles
SET role = 'admin'
WHERE email = 'yoann.leny@monks.com';

-- 3. ENSURE TRIGGER IS UPDATED TO HANDLE THIS AUTOMATICALLY IN THE FUTURE
-- The trigger should set role='manager' if the user is a manager, 
-- but only if they are currently 'team_member'.
CREATE OR REPLACE FUNCTION public.auto_assign_manager_role()
RETURNS TRIGGER AS $$
BEGIN
  -- If this user is now a manager of others, and is a team_member, update to manager
  IF EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE manager_id = NEW.id 
  ) AND NEW.role = 'team_member' THEN
    NEW.role := 'manager';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

RAISE NOTICE '✅ Manager roles updated successfully!';
