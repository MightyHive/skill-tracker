-- check_yoann_status.sql
-- 1. Get Yoann's current ID
SELECT id, email, role FROM user_profiles WHERE email = 'yoann.leny@monks.com';

-- 2. See if anyone reports to this ID
SELECT count(*) as direct_reports_count FROM user_profiles 
WHERE manager_id = (SELECT id FROM user_profiles WHERE email = 'yoann.leny@monks.com');

-- 3. Check for ORPHAN manager_ids (IDs that don't exist in user_profiles)
-- This will likely reveal the "old" UUIDs
SELECT DISTINCT manager_id 
FROM user_profiles 
WHERE manager_id IS NOT NULL 
AND manager_id NOT IN (SELECT id FROM user_profiles);
