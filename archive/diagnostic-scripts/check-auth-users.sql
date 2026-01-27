-- Check what users exist in auth.users
-- This helps debug why mock login is failing

SELECT 
    id,
    email,
    email_confirmed_at,
    created_at,
    updated_at,
    last_sign_in_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;

-- Also check if geoff.parent@monks.com exists
SELECT 
    id,
    email,
    email_confirmed_at,
    raw_user_meta_data
FROM auth.users
WHERE email = 'geoff.parent@monks.com';
