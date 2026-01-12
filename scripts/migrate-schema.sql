--Add missing columns to user_profiles if they don't exist
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS region TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS department TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS team TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS profile_completeness INTEGER DEFAULT 0;

--Remove old columns if they exist
ALTER TABLE user_profiles DROP COLUMN IF EXISTS biography;
ALTER TABLE user_profiles DROP COLUMN IF EXISTS phone_number;
ALTER TABLE user_profiles DROP COLUMN IF EXISTS phone;
ALTER TABLE user_profiles DROP COLUMN IF EXISTS bio;
