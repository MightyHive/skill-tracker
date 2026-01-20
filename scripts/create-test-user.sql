-- Create Test User for Mock Login Demo
-- Run this in Supabase SQL Editor

-- Insert Geoff Parent as an admin user
INSERT INTO user_profiles (
    id,
    email,
    name,
    role,
    title,
    team,
    department,
    country,
    region,
    employee_id,
    image,
    profile_completeness,
    created_at,
    updated_at
)
VALUES (
    gen_random_uuid(),
    'geoff.parent@monks.com',
    'Geoff Parent',
    'admin',
    'Senior Engineer',
    'Engineering',
    'Technology',
    'Canada',
    'NAMER',
    'GP001',
    'https://ui-avatars.com/api/?name=Geoff+Parent&background=random',
    85,
    NOW(),
    NOW()
)
ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    updated_at = NOW();

-- Verify the user was created
SELECT id, email, name, role, employee_id 
FROM user_profiles 
WHERE email = 'geoff.parent@monks.com';
