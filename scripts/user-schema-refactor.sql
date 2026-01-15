-- Phase 1 & 2: User Schema Refactor
-- Add employee_id field and automated manager role logic

-- 1. Add employee_id column
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS employee_id TEXT UNIQUE;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_employee_id 
ON user_profiles(employee_id);

-- Add comment for documentation
COMMENT ON COLUMN user_profiles.employee_id IS 
'Internal employee ID - NOT to be displayed on frontend';

-- 2. Add temporary manager_name column for data import
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS manager_name_temp TEXT;

-- 3. Update existing role values from 'user' to 'team_member'
UPDATE user_profiles SET role = 'team_member' WHERE role = 'user';

-- 4. Create function to check if user is a manager
CREATE OR REPLACE FUNCTION is_user_manager(user_id_param TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE manager_id = user_id_param
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- 5. Create auto-role-assignment trigger
CREATE OR REPLACE FUNCTION auto_assign_manager_role()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the manager's role if they now have reports
  IF NEW.manager_id IS NOT NULL THEN
    UPDATE user_profiles
    SET role = CASE 
      WHEN role = 'admin' THEN 'admin'  -- Keep admin
      ELSE 'manager'  -- Promote to manager
    END
    WHERE id = NEW.manager_id
    AND role != 'admin';  -- Don't demote admins
  END IF;
  
  -- If OLD.manager_id exists and is different, check if old manager still has reports
  IF TG_OP = 'UPDATE' AND OLD.manager_id IS NOT NULL AND OLD.manager_id != NEW.manager_id THEN
    -- Check if old manager still has other reports
    IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE manager_id = OLD.manager_id AND id != NEW.id) THEN
      -- Demote to team_member if no more reports
      UPDATE user_profiles
      SET role = 'team_member'
      WHERE id = OLD.manager_id
      AND role = 'manager';  -- Only demote managers, not admins
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS trigger_auto_assign_manager_role ON user_profiles;

CREATE TRIGGER trigger_auto_assign_manager_role
AFTER INSERT OR UPDATE OF manager_id ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION auto_assign_manager_role();

-- 6. One-time fix: Update all existing users' manager roles based on current hierarchy
UPDATE user_profiles
SET role = 'manager'
WHERE role != 'admin'
AND EXISTS (
  SELECT 1 FROM user_profiles reports 
  WHERE reports.manager_id = user_profiles.id
);

-- 7. Create admin-only purge function for Phase 3
CREATE OR REPLACE FUNCTION purge_all_users()
RETURNS void AS $$
BEGIN
  -- Check if current user is admin
  IF NOT EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Only admins can purge users';
  END IF;
  
  -- Purge all users except the current admin
  DELETE FROM user_profiles WHERE id != auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION purge_all_users() IS 
'Admin-only function to purge all users except the calling admin. Use with extreme caution.';
