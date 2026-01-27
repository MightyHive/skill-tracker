-- ============================================================================
-- DATA RECOVERY: Restore from Supabase Backup
-- ============================================================================
-- If you have a Supabase backup, restore it via the dashboard:
-- 
-- 1. Go to Supabase Dashboard
-- 2. Navigate to: Database → Backups
-- 3. Find the backup from before migration (around 13:00 or earlier today)
-- 4. Click "Restore"
-- 
-- WARNING: This will revert ALL database changes, including the migration
-- After restoring, you'll need to:
-- - Re-run the migration (004_clean_auth_rebuild_FIXED.sql)
-- - But FIRST, export your data using the script below
-- ============================================================================

-- ============================================================================
-- STEP 1: Export existing user data (run BEFORE migration)
-- ============================================================================

-- If you restore from backup, run this FIRST to export data:

-- Export users
SELECT 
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
  manager_id,
  employee_id,
  profile_completeness,
  created_at
FROM user_profiles;

-- Copy the results and save them!

-- Export user skills
SELECT 
  user_id,
  skill_id,
  proficiency,
  want_to_learn,
  has_cert
FROM user_skills;

-- Export certifications
SELECT 
  id,
  user_id,
  skill_id,
  certification_name,
  issuing_organization,
  issue_date,
  expiry_date,
  credential_id,
  verification_url,
  file_url
FROM user_certifications;
