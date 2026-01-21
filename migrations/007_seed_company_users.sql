-- ============================================================================
-- MIGRATION 007: Seed Company Users
-- ============================================================================
-- Inserts all company employees into user_profiles
-- Uses deterministic UUIDs based on email so profiles can be pre-created
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create a function to generate deterministic UUIDs from emails
CREATE OR REPLACE FUNCTION email_to_uuid(email TEXT)
RETURNS UUID AS $$
BEGIN
  -- Use uuid_generate_v5 with a namespace UUID and the email
  -- Namespace: '6ba7b810-9dad-11d1-80b4-00c04fd430c8' (DNS namespace)
  RETURN uuid_generate_v5('6ba7b810-9dad-11d1-80b4-00c04fd430c8'::uuid, lower(email));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Temporarily disable RLS for bulk insert
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;

-- Insert all users with manager lookups
-- Using WITH clause to stage the data first
WITH user_data AS (
  SELECT * FROM (VALUES
    ('17094', 'ioannis.giannoulatos@monks.com', 'Ioannis Giannoulatos', 'Senior DevOps Director', 'Development', 'DevOps', 'mart.kolthof@monks.com', 'EMEA', 'Greece'),
    ('30164', 'christoph.kolb@mediamonks.com', 'Christoph Kolb', 'Senior Fullstack Developer', 'Development', 'Full Stack', 'jens.steffen@mediamonks.com', 'EMEA', 'Germany'),
    ('26673', 'varvara.fruehmann@mediamonks.com', 'Varvara Fruehmann', 'Junior Data Scientist', 'Data', 'Data Science', 'carlos.oviedo@monks.com', 'EMEA', 'Germany'),
    ('20453', 'mariano.mulero@mediamonks.com', 'Mariano Mulero', 'Development Analytics - 2', 'Development', 'Development Analytics', 'maria.vazquez@monks.com', 'LATAM', 'Argentina'),
    ('26808', 'gonzalo.soria@mediamonks.com', 'Gonzalo Soria', 'Display Developer', 'Development', 'Rich Media (Inactive)', 'diego.mende@mediamonks.com', 'LATAM', 'Argentina'),
    ('25799', 'laura.parlov@mediamonks.com', 'Laura Parlov', 'Platform Engineering - 1', 'Development', 'Platform Engineering (Inactive)', 'guillermo.morgan@monks.com', 'LATAM', 'Argentina'),
    ('18537', 'german.suasnabar@mediamonks.com', 'German Suasnabar', 'Display Developer', 'Development', 'Rich Media (Inactive)', 'diego.mende@mediamonks.com', 'LATAM', 'Argentina'),
    ('25665', 'julia.ribotto@monks.com', 'Julia Ribotto', 'Display Developer', 'Development', 'Creative Technology', 'ximena.pires@monks.com', 'LATAM', 'Argentina'),
    ('11907', 'franco.benites@mightyhive.com', 'Franco Benites', 'Analytics Consultant', 'Data', 'LATAM Data (Inactive)', 'oscar@mightyhive.com', 'LATAM', 'Argentina'),
    ('11921', 'valle.menini@mightyhive.com', 'Valle Menini', 'Analytics Consultant', 'Data', 'LATAM Data (Inactive)', 'anabella.carelli@monks.com', 'LATAM', 'Argentina'),
    ('31073', 'maximiliano.mazzetti@mediamonks.com', 'Maximiliano Mazzetti', 'Media Operations Analyst', 'Media AOR', 'Business Operations', 'laura.buiatti@monks.com', 'LATAM', 'Argentina'),
    ('21023', 'ivan.millanes@mightyhive.com', 'Ivan Millanes', 'Data Scientist', 'Data', 'Data Science', 'martina.abalos@monks.com', 'LATAM', 'Argentina'),
    ('11086', 'scott.yacko@monks.com', 'Scott Yacko', 'SVP, Data Science & Machine Learning', 'Data', 'Global Data', 'michael.cross@monks.com', 'NAMER', 'United States of America'),
    ('23483', 'megan.beatty@monks.com', 'Megan Beatty', 'VP, Revenue', 'Media AOR', 'Business Operations', 'brittany.blanchard@monks.com', 'NAMER', 'United States of America'),
    -- Yoann (set as admin via separate UPDATE)
    ('99999', 'yoann.leny@monks.com', 'Yoann Leny', 'Senior Director, Data Engineering', 'Media AOR', 'Analytics', NULL, 'NAMER', 'United States of America')
  ) AS t(employee_id, email, name, title, department, team, manager_email, region, country)
),
-- Build manager_id lookups
manager_lookup AS (
  SELECT 
    ud.email,
    email_to_uuid(ud.manager_email) as manager_id
  FROM user_data ud
  WHERE ud.manager_email IS NOT NULL
)
INSERT INTO user_profiles (
  id,
  email,
  name,
  title,
  department,
  team,
  employee_id,
  manager_id,
  region,
  country,
  role,
  created_at,
  updated_at
)
SELECT 
  email_to_uuid(ud.email),
  ud.email,
  ud.name,
  ud.title,
  ud.department,
  ud.team,
  ud.employee_id,
  ml.manager_id,
  ud.region,
  ud.country,
  CASE 
    WHEN ud.email = 'yoann.leny@monks.com' THEN 'admin'
    ELSE 'user'
  END,
  NOW(),
  NOW()
FROM user_data ud
LEFT JOIN manager_lookup ml ON ud.email = ml.email
ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  title = EXCLUDED.title,
  department = EXCLUDED.department,
  team = EXCLUDED.team,
  employee_id = EXCLUDED.employee_id,
  manager_id = EXCLUDED.manager_id,
  region = EXCLUDED.region,
  country = EXCLUDED.country,
  role = EXCLUDED.role,
  updated_at = NOW();

-- Re-enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Verify the insert
SELECT 
  COUNT(*) as total_users,
  COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_count,
  COUNT(CASE WHEN manager_id IS NOT NULL THEN 1 END) as users_with_managers
FROM user_profiles;

-- Show yoann's record
SELECT id, email, name, title, role 
FROM user_profiles 
WHERE email = 'yoann.leny@monks.com';

RAISE NOTICE '✅ Company users seeded successfully';
RAISE NOTICE '⚠️  IMPORTANT: Users need to log in via Google OAuth to activate their auth.users account';
RAISE NOTICE '⚠️  The auth callback needs to be updated to link pre-existing profiles to new auth users';
