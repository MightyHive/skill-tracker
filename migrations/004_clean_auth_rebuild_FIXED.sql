-- ============================================================================
-- MIGRATION 004: CLEAN AUTHENTICATION REBUILD (FIXED FOR SUPABASE)
-- ============================================================================
-- This migration completely rebuilds the authentication system from scratch
-- Fixes: UUID types, RLS circular dependencies, security issues
-- Run this in Supabase SQL Editor
-- FIXED: Uses public schema for helper functions (auth schema is restricted)
-- ============================================================================

-- ============================================================================
-- STEP 1: DROP OLD SCHEMA (Clean Slate)
-- ============================================================================

-- Drop all existing policies
DROP POLICY IF EXISTS "Certs updatable by owner" ON user_certifications;
DROP POLICY IF EXISTS "Certs writable by owner" ON user_certifications;
DROP POLICY IF EXISTS "Certs readable by owner or admins" ON user_certifications;
DROP POLICY IF EXISTS "User skills updatable by owner" ON user_skills;
DROP POLICY IF EXISTS "User skills writable by owner" ON user_skills;
DROP POLICY IF EXISTS "User skills readable by owner or admins" ON user_skills;
DROP POLICY IF EXISTS "Skills writable by admins" ON skill_catalog;
DROP POLICY IF EXISTS "Skills readable by authenticated" ON skill_catalog;
DROP POLICY IF EXISTS "Profiles insert self" ON user_profiles;
DROP POLICY IF EXISTS "Profiles updatable by self or admins" ON user_profiles;
DROP POLICY IF EXISTS "Profiles readable by self or admins" ON user_profiles;

-- Drop old helper functions (both public and auth schemas)
DROP FUNCTION IF EXISTS public.get_user_role(TEXT);
DROP FUNCTION IF EXISTS public.get_user_role(UUID);
DROP FUNCTION IF EXISTS public.is_admin(UUID);
DROP FUNCTION IF EXISTS public.is_manager(UUID);

-- Drop old tables (will recreate with proper types)
DROP TABLE IF EXISTS user_certifications CASCADE;
DROP TABLE IF EXISTS user_skills CASCADE;
DROP TABLE IF EXISTS skill_catalog CASCADE;
DROP TABLE IF EXISTS audit_events CASCADE;
DROP TABLE IF EXISTS admin_impersonation_sessions CASCADE;

-- Note: We're NOT dropping user_profiles yet, we'll handle it carefully

-- ============================================================================
-- STEP 2: BACKUP EXISTING USER_PROFILES (IF IT EXISTS WITH TEXT IDs)
-- ============================================================================

DO $$
BEGIN
  -- Check if user_profiles exists with TEXT id
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'user_profiles' 
    AND column_name = 'id' 
    AND data_type = 'text'
  ) THEN
    RAISE NOTICE 'Found existing user_profiles with TEXT IDs - you should backup first!';
    RAISE EXCEPTION 'STOP: Please backup your user_profiles data before proceeding. See migration guide.';
  END IF;
END $$;

-- Drop user_profiles if it exists (if we get here, it's safe)
DROP TABLE IF EXISTS user_profiles CASCADE;

-- ============================================================================
-- STEP 3: CREATE NEW TABLES WITH PROPER UUID TYPES
-- ============================================================================

-- User Profiles (UUID-based)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  image TEXT,
  role TEXT DEFAULT 'team_member' NOT NULL CHECK (role IN ('team_member', 'manager', 'admin')),
  title TEXT,
  team TEXT,
  department TEXT,
  country TEXT,
  region TEXT CHECK (region IN ('NAMER', 'EMEA', 'APAC', 'LATAM')),
  manager_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  employee_id TEXT UNIQUE,
  email_verified BOOLEAN DEFAULT FALSE,
  profile_completeness INTEGER DEFAULT 0 CHECK (profile_completeness >= 0 AND profile_completeness <= 100),
  last_login_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Email domain constraint (only @monks.com allowed)
ALTER TABLE user_profiles ADD CONSTRAINT email_domain_check 
  CHECK (email LIKE '%@monks.com');

-- Indexes for performance
CREATE INDEX idx_user_profiles_email ON user_profiles(email);
CREATE INDEX idx_user_profiles_manager ON user_profiles(manager_id);
CREATE INDEX idx_user_profiles_role ON user_profiles(role);
CREATE INDEX idx_user_profiles_region ON user_profiles(region);

-- Skill Catalog
CREATE TABLE skill_catalog (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_skill_catalog_category ON skill_catalog(category);
CREATE INDEX idx_skill_catalog_name ON skill_catalog(name);

-- User Skills (junction table)
CREATE TABLE user_skills (
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skill_catalog(id) ON DELETE CASCADE,
  proficiency INTEGER CHECK (proficiency >= 1 AND proficiency <= 5),
  want_to_learn BOOLEAN DEFAULT FALSE,
  has_cert BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, skill_id)
);

CREATE INDEX idx_user_skills_user ON user_skills(user_id);
CREATE INDEX idx_user_skills_skill ON user_skills(skill_id);

-- User Certifications
CREATE TABLE user_certifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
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

CREATE INDEX idx_user_certifications_user ON user_certifications(user_id);
CREATE INDEX idx_user_certifications_skill ON user_certifications(skill_id);
CREATE INDEX idx_user_certifications_expiry ON user_certifications(expiry_date);

-- Audit Events (for security tracking)
CREATE TABLE audit_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL,
  user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_events_user ON audit_events(user_id);
CREATE INDEX idx_audit_events_actor ON audit_events(actor_id);
CREATE INDEX idx_audit_events_type ON audit_events(event_type);
CREATE INDEX idx_audit_events_created ON audit_events(created_at DESC);

-- Admin Impersonation Sessions
CREATE TABLE admin_impersonation_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  target_user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  session_token TEXT UNIQUE NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT TRUE,
  ip_address INET,
  user_agent TEXT,
  CONSTRAINT active_impersonation_check CHECK (
    (is_active = TRUE AND ended_at IS NULL) OR 
    (is_active = FALSE AND ended_at IS NOT NULL)
  )
);

CREATE INDEX idx_impersonation_admin ON admin_impersonation_sessions(admin_id);
CREATE INDEX idx_impersonation_target ON admin_impersonation_sessions(target_user_id);
CREATE INDEX idx_impersonation_active ON admin_impersonation_sessions(is_active, started_at DESC);
CREATE UNIQUE INDEX idx_impersonation_active_session ON admin_impersonation_sessions(admin_id) 
  WHERE is_active = TRUE;

-- ============================================================================
-- STEP 4: CREATE HELPER FUNCTIONS (PUBLIC SCHEMA)
-- ============================================================================

-- Recursive function to get all reports (N-levels deep)
CREATE OR REPLACE FUNCTION public.get_all_reports(manager_user_id UUID)
RETURNS TABLE (user_id UUID, level INTEGER) AS $$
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
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Helper function to check if user is admin (bypasses RLS)
-- CRITICAL: SECURITY DEFINER allows this function to bypass RLS
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID) 
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE id = user_id AND role = 'admin'
  );
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Helper function to check if user is manager (bypasses RLS)
CREATE OR REPLACE FUNCTION public.is_manager(user_id UUID) 
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE id = user_id AND role IN ('manager', 'admin')
  );
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-update triggers
CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_skills_updated_at BEFORE UPDATE ON user_skills
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_certifications_updated_at BEFORE UPDATE ON user_certifications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to auto-assign manager role
CREATE OR REPLACE FUNCTION public.auto_assign_manager_role()
RETURNS TRIGGER AS $$
BEGIN
  -- If this user is now a manager of others, update their role
  IF EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE manager_id = NEW.id 
    AND NEW.role = 'team_member'
  ) THEN
    NEW.role := 'manager';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_manager_role_on_profile_update
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  WHEN (OLD.manager_id IS DISTINCT FROM NEW.manager_id)
  EXECUTE FUNCTION public.auto_assign_manager_role();

-- ============================================================================
-- STEP 5: ENABLE ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_impersonation_sessions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 6: CREATE RLS POLICIES (SIMPLIFIED, NO CIRCULAR DEPENDENCIES)
-- ============================================================================

-- -----------------------------
-- user_profiles policies
-- -----------------------------

CREATE POLICY "user_profiles_select" ON user_profiles
FOR SELECT USING (
  auth.uid() = id
  OR public.is_admin(auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.get_all_reports(auth.uid()) r WHERE r.user_id = user_profiles.id
  )
);

CREATE POLICY "user_profiles_insert" ON user_profiles
FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "user_profiles_update" ON user_profiles
FOR UPDATE USING (
  auth.uid() = id
  OR public.is_admin(auth.uid())
);

CREATE POLICY "user_profiles_delete" ON user_profiles
FOR DELETE USING (public.is_admin(auth.uid()));

-- -----------------------------
-- skill_catalog policies
-- -----------------------------

CREATE POLICY "skill_catalog_select" ON skill_catalog
FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "skill_catalog_write" ON skill_catalog
FOR ALL USING (public.is_admin(auth.uid()));

-- -----------------------------
-- user_skills policies
-- -----------------------------

CREATE POLICY "user_skills_select" ON user_skills
FOR SELECT USING (
  auth.uid() = user_id
  OR public.is_admin(auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.get_all_reports(auth.uid()) r WHERE r.user_id = user_skills.user_id
  )
);

CREATE POLICY "user_skills_insert" ON user_skills
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_skills_update" ON user_skills
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "user_skills_delete" ON user_skills
FOR DELETE USING (auth.uid() = user_id);

-- -----------------------------
-- user_certifications policies
-- -----------------------------

CREATE POLICY "user_certifications_select" ON user_certifications
FOR SELECT USING (
  auth.uid() = user_id
  OR public.is_admin(auth.uid())
  OR public.is_manager(auth.uid())
);

CREATE POLICY "user_certifications_insert" ON user_certifications
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_certifications_update" ON user_certifications
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "user_certifications_delete" ON user_certifications
FOR DELETE USING (auth.uid() = user_id);

-- -----------------------------
-- audit_events policies
-- -----------------------------

CREATE POLICY "audit_events_select" ON audit_events
FOR SELECT USING (public.is_admin(auth.uid()));

CREATE POLICY "audit_events_insert" ON audit_events
FOR INSERT WITH CHECK (TRUE);

-- -----------------------------
-- admin_impersonation_sessions policies
-- -----------------------------

CREATE POLICY "impersonation_select" ON admin_impersonation_sessions
FOR SELECT USING (public.is_admin(auth.uid()));

CREATE POLICY "impersonation_write" ON admin_impersonation_sessions
FOR ALL USING (public.is_admin(auth.uid()));

-- ============================================================================
-- STEP 7: SEED DEFAULT DATA
-- ============================================================================

INSERT INTO skill_catalog (name, category, description) VALUES
-- Frontend
('React', 'Frontend', 'JavaScript library for building user interfaces'),
('Next.js', 'Frontend', 'The React Framework for the Web'),
('Vue.js', 'Frontend', 'Progressive JavaScript framework'),
('Angular', 'Frontend', 'Platform for building web applications'),
('TypeScript', 'Frontend', 'Typed superset of JavaScript'),

-- Backend
('Node.js', 'Backend', 'JavaScript runtime built on Chrome V8'),
('Python', 'Backend', 'Interpreted, high-level programming language'),
('Java', 'Backend', 'Object-oriented programming language'),
('Go', 'Backend', 'Statically typed compiled language'),
('PHP', 'Backend', 'Server-side scripting language'),

-- Database
('PostgreSQL', 'Database', 'Open source relational database'),
('MySQL', 'Database', 'Popular open source database'),
('MongoDB', 'Database', 'NoSQL document database'),
('Redis', 'Database', 'In-memory data store'),

-- Cloud
('AWS', 'Cloud', 'Amazon Web Services cloud platform'),
('Azure', 'Cloud', 'Microsoft cloud platform'),
('Google Cloud', 'Cloud', 'Google cloud platform'),

-- Design
('UI/UX Design', 'Design', 'User Interface and Experience Design'),
('Figma', 'Design', 'Collaborative interface design tool'),

-- Management
('Project Management', 'Management', 'Planning and organization of resources'),
('Agile/Scrum', 'Management', 'Agile project management methodology')
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- STEP 8: GRANT PERMISSIONS
-- ============================================================================

GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_manager(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_reports(UUID) TO authenticated;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

DO $$
BEGIN
  ASSERT (SELECT COUNT(*) FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name IN (
      'user_profiles', 'skill_catalog', 'user_skills', 
      'user_certifications', 'audit_events', 'admin_impersonation_sessions'
    )) = 6, 'Not all tables created successfully';
  
  RAISE NOTICE '✅ All tables created successfully';
END $$;

DO $$
BEGIN
  ASSERT (SELECT COUNT(*) FROM pg_tables 
    WHERE schemaname = 'public' 
    AND rowsecurity = true
    AND tablename IN (
      'user_profiles', 'skill_catalog', 'user_skills',
      'user_certifications', 'audit_events', 'admin_impersonation_sessions'
    )) = 6, 'RLS not enabled on all tables';
  
  RAISE NOTICE '✅ RLS enabled on all tables';
END $$;

-- Check policies count
SELECT 
  schemaname,
  tablename,
  COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY schemaname, tablename
ORDER BY tablename;

-- ============================================================================
-- IMPORTANT NEXT STEPS
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Migration 004 completed successfully!';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'NEXT STEPS:';
  RAISE NOTICE '1. Create profiles for existing auth.users (they will auto-create on next login)';
  RAISE NOTICE '2. Create at least one admin user:';
  RAISE NOTICE '   UPDATE user_profiles SET role = ''admin'' WHERE email = ''your.email@monks.com'';';
  RAISE NOTICE '3. Test authentication flow';
  RAISE NOTICE '4. Run verify_migration_004.sql to verify everything';
  RAISE NOTICE '';
END $$;
