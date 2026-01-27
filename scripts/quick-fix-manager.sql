-- Quick fix: Add manager_name column and update Yoann's profile
-- Run this in Supabase SQL Editor

-- Step 1: Add manager_name column if it doesn't exist
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS manager_name TEXT;

-- Step 2: Update Yoann's profile with manager name
UPDATE public.user_profiles
SET manager_name = 'Nik Cuculovski'
WHERE email = 'yoann.leny@monks.com';

-- Step 3: Verify the update
SELECT 
  email,
  name,
  title,
  department,
  team,
  employee_id,
  manager_id,
  manager_name,
  profile_completeness
FROM public.user_profiles
WHERE email = 'yoann.leny@monks.com';
