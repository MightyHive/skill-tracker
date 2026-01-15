-- Enable Row Level Security (RLS) is recommended but we will start with basic tables
-- You can run this in the Supabase SQL Editor

-- 1. User Profiles Table
CREATE TABLE IF NOT EXISTS user_profiles (
  id TEXT PRIMARY KEY, -- Maps to Supabase Auth user ID
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  image TEXT,
  role TEXT DEFAULT 'team_member' NOT NULL,
  title TEXT,
  team TEXT,
  department TEXT,
  country TEXT,
  region TEXT,
  manager_id TEXT REFERENCES user_profiles(id),
  profile_completeness INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_manager ON user_profiles(manager_id);

-- Recursive function to get all reports (N-levels deep) for a given manager
CREATE OR REPLACE FUNCTION get_all_reports(manager_user_id TEXT)
RETURNS TABLE (user_id TEXT, level INTEGER) AS $$
  WITH RECURSIVE reports AS (
    -- Base case: direct reports
    SELECT id as user_id, 1 as level
    FROM user_profiles
    WHERE manager_id = manager_user_id
    
    UNION ALL
    
    -- Recursive case: reports of reports
    SELECT up.id, r.level + 1
    FROM user_profiles up
    INNER JOIN reports r ON up.manager_id = r.user_id
  )
  SELECT * FROM reports;
$$ LANGUAGE SQL STABLE;

-- 2. Skill Catalog Table (Features available skills)
CREATE TABLE IF NOT EXISTS skill_catalog (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_catalog_category ON skill_catalog(category);

-- 3. User Skills Table (Links users to skills)
CREATE TABLE IF NOT EXISTS user_skills (
  user_id TEXT REFERENCES user_profiles(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skill_catalog(id) ON DELETE CASCADE,
  proficiency INTEGER, -- e.g., 1-5
  want_to_learn BOOLEAN DEFAULT FALSE,
  has_cert BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, skill_id)
);

-- 4. User Certifications Table
CREATE TABLE IF NOT EXISTS user_certifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT REFERENCES user_profiles(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skill_catalog(id) ON DELETE SET NULL, -- Optional link to skill
  certification_name TEXT NOT NULL,
  issuing_organization TEXT,
  issue_date DATE,
  expiry_date DATE,
  credential_id TEXT, -- Optional credential/certificate ID
  verification_url TEXT, -- Optional verification link
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert some default skills to avoid empty catalog errors
INSERT INTO skill_catalog (name, category, description) VALUES
('React', 'Frontend', 'JavaScript library for building user interfaces'),
('Next.js', 'Frontend', 'The React Framework for the Web'),
('Node.js', 'Backend', 'JavaScript runtime built on Chrome V8'),
('PostgreSQL', 'Database', 'Open source relational database'),
('Python', 'Backend', 'Interpreted, high-level, general-purpose programming language'),
('UI/UX Design', 'Design', 'User Interface and User Experience Design'),
('Project Management', 'Management', 'Planning and organization of company resources')
ON CONFLICT (name) DO NOTHING;

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications ENABLE ROW LEVEL SECURITY;

-- Helper function to get user role (SECURITY DEFINER bypasses RLS)
-- NOTE: Using public schema due to SQL Editor permissions
CREATE OR REPLACE FUNCTION public.get_user_role(user_id TEXT) 
RETURNS TEXT AS $$
  SELECT role FROM public.user_profiles WHERE id = user_id;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- RLS Policies
-- user_profiles
DROP POLICY IF EXISTS "Profiles readable by self or admins" ON user_profiles;
CREATE POLICY "Profiles readable by self or admins" ON user_profiles
FOR SELECT USING (
  id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) = 'admin'
  OR EXISTS (
    -- Managers can see their downline
    SELECT 1 FROM get_all_reports(auth.uid()::TEXT) r WHERE r.user_id = user_profiles.id
  )
);

DROP POLICY IF EXISTS "Profiles updatable by self or admins" ON user_profiles;
CREATE POLICY "Profiles updatable by self or admins" ON user_profiles
FOR UPDATE USING (
  id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) = 'admin'
);

DROP POLICY IF EXISTS "Profiles insert self" ON user_profiles;
CREATE POLICY "Profiles insert self" ON user_profiles
FOR INSERT WITH CHECK (id = auth.uid()::TEXT);

-- skill_catalog
DROP POLICY IF EXISTS "Skills readable by authenticated" ON skill_catalog;
CREATE POLICY "Skills readable by authenticated" ON skill_catalog
FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Skills writable by admins" ON skill_catalog;
CREATE POLICY "Skills writable by admins" ON skill_catalog
FOR ALL USING (public.get_user_role(auth.uid()::TEXT) = 'admin');

-- user_skills
DROP POLICY IF EXISTS "User skills readable by owner or admins" ON user_skills;
CREATE POLICY "User skills readable by owner or admins" ON user_skills
FOR SELECT USING (
  user_id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) = 'admin'
  OR EXISTS (
    -- Managers can see skills of their downline
    SELECT 1 FROM get_all_reports(auth.uid()::TEXT) r WHERE r.user_id = user_skills.user_id
  )
);

DROP POLICY IF EXISTS "User skills writable by owner" ON user_skills;
CREATE POLICY "User skills writable by owner" ON user_skills
FOR INSERT WITH CHECK (user_id = auth.uid()::TEXT);

DROP POLICY IF EXISTS "User skills updatable by owner" ON user_skills;
CREATE POLICY "User skills updatable by owner" ON user_skills
FOR UPDATE USING (user_id = auth.uid()::TEXT);

-- user_certifications
DROP POLICY IF EXISTS "Certs readable by owner or admins" ON user_certifications;
CREATE POLICY "Certs readable by owner or admins" ON user_certifications
FOR SELECT USING (
  user_id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) IN ('admin', 'manager')
);

DROP POLICY IF EXISTS "Certs writable by owner" ON user_certifications;
CREATE POLICY "Certs writable by owner" ON user_certifications
FOR INSERT WITH CHECK (user_id = auth.uid()::TEXT);

DROP POLICY IF EXISTS "Certs updatable by owner" ON user_certifications;
CREATE POLICY "Certs updatable by owner" ON user_certifications
FOR UPDATE USING (user_id = auth.uid()::TEXT);
