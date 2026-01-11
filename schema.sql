-- Enable Row Level Security (RLS) is recommended but we will start with basic tables
-- You can run this in the Supabase SQL Editor

-- 1. User Profiles Table
CREATE TABLE IF NOT EXISTS user_profiles (
  id TEXT PRIMARY KEY, -- Maps to Supabase Auth user ID
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  image TEXT,
  role TEXT NOT NULL DEFAULT 'team_member',
  title TEXT,
  team TEXT,
  department TEXT,
  profile_completeness INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);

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
