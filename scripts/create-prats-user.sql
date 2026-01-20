-- Create test user for Prats Kulkarni
-- Run this in Supabase SQL Editor before completing Google OAuth

INSERT INTO user_profiles (
    id,
    email,
    name,
    employee_id,
    role,
    created_at,
    updated_at
)
VALUES (
    gen_random_uuid(),
    'prats.kulkarni@monks.com',
    'Prats Kulkarni',
    '99999', -- Placeholder employee ID
    'admin', -- Making them an admin for testing
    now(),
    now()
)
ON CONFLICT (email) DO NOTHING;

-- Verify the user was created
SELECT id, email, name, role, employee_id 
FROM user_profiles 
WHERE email = 'prats.kulkarni@monks.com';
