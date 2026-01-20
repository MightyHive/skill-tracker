-- ============================================================================
-- MIGRATION 004: ROLLBACK SCRIPT
-- ============================================================================
-- WARNING: This will revert to the old TEXT-based schema
-- Only run if you need to roll back migration 004
-- You will lose: UUID types, email validation, audit tables, new RLS policies
-- ============================================================================

-- ============================================================================
-- STEP 1: DROP NEW SCHEMA
-- ============================================================================

-- Drop triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS update_manager_role_on_profile_update ON user_profiles;
DROP TRIGGER IF EXISTS update_user_certifications_updated_at ON user_certifications;
DROP TRIGGER IF EXISTS update_user_skills_updated_at ON user_skills;
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;

-- Drop functions
DROP FUNCTION IF EXISTS auth.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS auto_assign_manager_role() CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS auth.is_manager(UUID) CASCADE;
DROP FUNCTION IF EXISTS auth.is_admin(UUID) CASCADE;
DROP FUNCTION IF EXISTS get_all_reports(UUID) CASCADE;

-- Drop policies
DROP POLICY IF EXISTS "impersonation_write" ON admin_impersonation_sessions;
DROP POLICY IF EXISTS "impersonation_select" ON admin_impersonation_sessions;
DROP POLICY IF EXISTS "audit_events_insert" ON audit_events;
DROP POLICY IF EXISTS "audit_events_select" ON audit_events;
DROP POLICY IF EXISTS "user_certifications_delete" ON user_certifications;
DROP POLICY IF EXISTS "user_certifications_update" ON user_certifications;
DROP POLICY IF EXISTS "user_certifications_insert" ON user_certifications;
DROP POLICY IF EXISTS "user_certifications_select" ON user_certifications;
DROP POLICY IF EXISTS "user_skills_delete" ON user_skills;
DROP POLICY IF EXISTS "user_skills_update" ON user_skills;
DROP POLICY IF EXISTS "user_skills_insert" ON user_skills;
DROP POLICY IF EXISTS "user_skills_select" ON user_skills;
DROP POLICY IF EXISTS "skill_catalog_write" ON skill_catalog;
DROP POLICY IF EXISTS "skill_catalog_select" ON skill_catalog;
DROP POLICY IF EXISTS "user_profiles_delete" ON user_profiles;
DROP POLICY IF EXISTS "user_profiles_update" ON user_profiles;
DROP POLICY IF EXISTS "user_profiles_insert" ON user_profiles;
DROP POLICY IF EXISTS "user_profiles_select" ON user_profiles;

-- Drop tables (CASCADE will drop dependent objects)
DROP TABLE IF EXISTS admin_impersonation_sessions CASCADE;
DROP TABLE IF EXISTS audit_events CASCADE;
DROP TABLE IF EXISTS user_certifications CASCADE;
DROP TABLE IF EXISTS user_skills CASCADE;
DROP TABLE IF EXISTS skill_catalog CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;

-- ============================================================================
-- STEP 2: RECREATE OLD SCHEMA (TEXT-based IDs)
-- ============================================================================

-- User Profiles with TEXT IDs (OLD SCHEMA)
CREATE TABLE user_profiles (
  id TEXT PRIMARY KEY,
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

CREATE INDEX idx_user_profiles_email ON user_profiles(email);
CREATE INDEX idx_user_profiles_manager ON user_profiles(manager_id);

-- Skill Catalog
CREATE TABLE skill_catalog (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_skill_catalog_category ON skill_catalog(category);

-- User Skills
CREATE TABLE user_skills (
  user_id TEXT REFERENCES user_profiles(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skill_catalog(id) ON DELETE CASCADE,
  proficiency INTEGER,
  want_to_learn BOOLEAN DEFAULT FALSE,
  has_cert BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, skill_id)
);

-- User Certifications
CREATE TABLE user_certifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT REFERENCES user_profiles(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skill_catalog(id) ON DELETE SET NULL,
  certification_name TEXT NOT NULL,
  issuing_organization TEXT,
  issue_date DATE,
  expiry_date DATE,
  credential_id TEXT,
  verification_url TEXT,
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- STEP 3: RECREATE OLD FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION get_all_reports(manager_user_id TEXT)
RETURNS TABLE (user_id TEXT, level INTEGER) AS $$
  WITH RECURSIVE reports AS (
    SELECT id as user_id, 1 as level
    FROM user_profiles
    WHERE manager_id = manager_user_id
    
    UNION ALL
    
    SELECT up.id, r.level + 1
    FROM user_profiles up
    INNER JOIN reports r ON up.manager_id = r.user_id
  )
  SELECT * FROM reports;
$$ LANGUAGE SQL STABLE;

-- Old helper function (with circular dependency issue)
CREATE OR REPLACE FUNCTION public.get_user_role(user_id TEXT) 
RETURNS TEXT AS $$
  SELECT role FROM public.user_profiles WHERE id = user_id;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ============================================================================
-- STEP 4: ENABLE RLS ON OLD SCHEMA
-- ============================================================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 5: RECREATE OLD RLS POLICIES (WITH CIRCULAR DEPENDENCY)
-- ============================================================================

-- user_profiles
CREATE POLICY "Profiles readable by self or admins" ON user_profiles
FOR SELECT USING (
  id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) = 'admin'
  OR EXISTS (
    SELECT 1 FROM get_all_reports(auth.uid()::TEXT) r WHERE r.user_id = user_profiles.id
  )
);

CREATE POLICY "Profiles updatable by self or admins" ON user_profiles
FOR UPDATE USING (
  id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) = 'admin'
);

CREATE POLICY "Profiles insert self" ON user_profiles
FOR INSERT WITH CHECK (id = auth.uid()::TEXT);

-- skill_catalog
CREATE POLICY "Skills readable by authenticated" ON skill_catalog
FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Skills writable by admins" ON skill_catalog
FOR ALL USING (public.get_user_role(auth.uid()::TEXT) = 'admin');

-- user_skills
CREATE POLICY "User skills readable by owner or admins" ON user_skills
FOR SELECT USING (
  user_id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) = 'admin'
  OR EXISTS (
    SELECT 1 FROM get_all_reports(auth.uid()::TEXT) r WHERE r.user_id = user_skills.user_id
  )
);

CREATE POLICY "User skills writable by owner" ON user_skills
FOR INSERT WITH CHECK (user_id = auth.uid()::TEXT);

CREATE POLICY "User skills updatable by owner" ON user_skills
FOR UPDATE USING (user_id = auth.uid()::TEXT);

-- user_certifications
CREATE POLICY "Certs readable by owner or admins" ON user_certifications
FOR SELECT USING (
  user_id = auth.uid()::TEXT 
  OR public.get_user_role(auth.uid()::TEXT) IN ('admin', 'manager')
);

CREATE POLICY "Certs writable by owner" ON user_certifications
FOR INSERT WITH CHECK (user_id = auth.uid()::TEXT);

CREATE POLICY "Certs updatable by owner" ON user_certifications
FOR UPDATE USING (user_id = auth.uid()::TEXT);

-- ============================================================================
-- STEP 6: SEED DEFAULT DATA
-- ============================================================================

INSERT INTO skill_catalog (name, category, description) VALUES
('React', 'Frontend', 'JavaScript library for building user interfaces'),
('Next.js', 'Frontend', 'The React Framework for the Web'),
('Node.js', 'Backend', 'JavaScript runtime built on Chrome V8'),
('PostgreSQL', 'Database', 'Open source relational database'),
('Python', 'Backend', 'Interpreted, high-level, general-purpose programming language'),
('UI/UX Design', 'Design', 'User Interface and User Experience Design'),
('Project Management', 'Management', 'Planning and organization of company resources')
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- ROLLBACK COMPLETE
-- ============================================================================

SELECT 'Rollback to old schema complete' AS status;
SELECT 'WARNING: You now have the old TEXT-based schema with circular RLS dependency' AS warning;
SELECT 'Authentication issues may return' AS notice;
