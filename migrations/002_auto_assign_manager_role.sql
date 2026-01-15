-- Function to automatically update manager role based on hierarchy
CREATE OR REPLACE FUNCTION public.update_manager_roles()
RETURNS void AS $$
BEGIN
  -- Set role to 'manager' for users who have direct reports (excluding admins)
  UPDATE user_profiles
  SET role = 'manager'
  WHERE role != 'admin'
    AND id IN (
      SELECT DISTINCT manager_id
      FROM user_profiles
      WHERE manager_id IS NOT NULL
    );
    
  -- Set role back to 'team_member' for users who no longer have reports (excluding admins)
  UPDATE user_profiles
  SET role = 'team_member'
  WHERE role = 'manager'
    AND id NOT IN (
      SELECT DISTINCT manager_id
      FROM user_profiles
      WHERE manager_id IS NOT NULL
    );
END;
$$ LANGUAGE plpgsql;

-- Trigger function to update manager roles when manager_id changes
CREATE OR REPLACE FUNCTION public.handle_manager_id_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Update roles after any manager_id change
  PERFORM update_manager_roles();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update manager roles when manager_id is set or changed
DROP TRIGGER IF EXISTS on_manager_id_change ON user_profiles;
CREATE TRIGGER on_manager_id_change
  AFTER INSERT OR UPDATE OF manager_id ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_manager_id_change();

-- Run once to update existing data
SELECT update_manager_roles();
