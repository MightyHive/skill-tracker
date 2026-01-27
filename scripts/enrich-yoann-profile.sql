-- Check Yoann's current profile and BigQuery data
-- Run this in Supabase SQL Editor

-- 1. Check current profile
SELECT 
  id,
  email,
  name,
  title,
  department,
  team,
  region,
  country,
  employee_id,
  manager_id,
  profile_completeness
FROM user_profiles
WHERE email = 'yoann.leny@monks.com';

-- 2. Check what's in BigQuery for Yoann
SELECT 
  employee_id,
  email,
  title,
  department,
  team,
  manager_name,
  manager_email,
  region,
  country
FROM remote_employee_data
WHERE LOWER(email) = 'yoann.leny@monks.com';

-- 3. Manually enrich Yoann's profile from BigQuery
WITH bigquery_data AS (
  SELECT 
    employee_id,
    title,
    department,
    team,
    manager_email,
    region,
    country
  FROM remote_employee_data
  WHERE LOWER(email) = 'yoann.leny@monks.com'
),
manager_lookup AS (
  SELECT id as manager_id
  FROM user_profiles
  WHERE LOWER(email) = (SELECT LOWER(manager_email) FROM bigquery_data)
  LIMIT 1
)
UPDATE user_profiles
SET 
  title = (SELECT title FROM bigquery_data),
  department = (SELECT department FROM bigquery_data),
  team = (SELECT team FROM bigquery_data),
  region = (SELECT region FROM bigquery_data),
  country = (SELECT country FROM bigquery_data),
  employee_id = (SELECT employee_id FROM bigquery_data),
  manager_id = (SELECT manager_id FROM manager_lookup),
  profile_completeness = 50,
  updated_at = NOW()
WHERE email = 'yoann.leny@monks.com'
RETURNING 
  email,
  title,
  department,
  team,
  region,
  country,
  employee_id,
  manager_id,
  profile_completeness;
