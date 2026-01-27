-- Make Yoann an admin
UPDATE public.user_profiles
SET role = 'admin'
WHERE email = 'yoann.leny@monks.com';

-- Verify the change
SELECT id, email, name, role
FROM public.user_profiles
WHERE email = 'yoann.leny@monks.com';
