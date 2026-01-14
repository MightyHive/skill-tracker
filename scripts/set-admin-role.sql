-- Set yoann.leny@monks.com as admin for testing the Admin/Manager toggle
UPDATE user_profiles 
SET role = 'admin' 
WHERE email = 'yoann.leny@monks.com';
