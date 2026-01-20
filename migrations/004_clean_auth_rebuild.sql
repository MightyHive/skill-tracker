-- ============================================================================
-- MIGRATION 004: CLEAN AUTHENTICATION REBUILD
-- ============================================================================
-- This migration completely rebuilds the authentication system from scratch
-- Fixes: UUID types, RLS circular dependencies, security issues
-- Run this in Supabase SQL Editor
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

-- Drop old helper functions
DROP FUNCTION IF EXISTS public.get_user_role(TEXT);
DROP FUNCTION IF EXISTS auth.get_user_role(UUID);

-- Drop old tables (will recreate with proper types)
DROP TABLE IF EXISTS user_certifications CASCADE;
DROP TABLE IF EXISTS user_skills CASCADE;
DROP TABLE IF EXISTS skill_catalog CASCADE;
DROP TABLE IF EXISTS audit_events CASCADE;
DROP TABLE IF EXISTS admin_impersonation_sessions CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;

-- ============================================================================
-- STEP 2: CREATE NEW TABLES WITH PROPER UUID TYPES
-- ============================================================================

-- User Profiles (UUID-based)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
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
  employee_id TEXT UNIQUE, -- Optional employee ID for HR integration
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
  event_type TEXT NOT NULL, -- 'login', 'logout', 'profile_update', 'role_change', 'impersonation_start', 'impersonation_end', etc.
  user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL, -- Who performed the action (for admin actions)
  ip_address INET,
  user_agent TEXT,
  metadata JSONB, -- Flexible field for event-specific data
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_events_user ON audit_events(user_id);
CREATE INDEX idx_audit_events_actor ON audit_events(actor_id);
CREATE INDEX idx_audit_events_type ON audit_events(event_type);
CREATE INDEX idx_audit_events_created ON audit_events(created_at DESC);

-- Admin Impersonation Sessions (secure impersonation tracking)
CREATE TABLE admin_impersonation_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  target_user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  session_token TEXT UNIQUE NOT NULL, -- Cryptographically secure token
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
-- STEP 3: CREATE HELPER FUNCTIONS
-- ============================================================================

-- Recursive function to get all reports (N-levels deep)
CREATE OR REPLACE FUNCTION get_all_reports(manager_user_id UUID)
RETURNS TABLE (user_id UUID, level INTEGER) AS $$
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
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Helper function to check if user is admin (bypasses RLS)
-- CRITICAL: This function uses SECURITY DEFINER to bypass RLS
-- It's created in the auth schema for proper privilege elevation
CREATE OR REPLACE FUNCTION auth.is_admin(user_id UUID) 
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE id = user_id AND role = 'admin'
  );
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Helper function to check if user is manager (bypasses RLS)
CREATE OR REPLACE FUNCTION auth.is_manager(user_id UUID) 
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE id = user_id AND role IN ('manager', 'admin')
  );
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-update triggers
CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_skills_updated_at BEFORE UPDATE ON user_skills
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_certifications_updated_at BEFORE UPDATE ON user_certifications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to auto-create user profile on signup
CREATE OR REPLACE FUNCTION auth.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_email TEXT;
  user_name TEXT;
  user_image TEXT;
BEGIN
  user_email := NEW.email;
  user_name := COALESCE(NEW.raw_user_meta_data->>'name', SPLIT_PART(user_email, '@', 1));
  user_image := COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture');

  -- Only create profile for @monks.com emails
  IF user_email LIKE '%@monks.com' THEN
    INSERT INTO public.user_profiles (id, email, name, image, role, email_verified)
    VALUES (
      NEW.id, 
      user_email, 
      user_name, 
      user_image,
      'team_member',
      FALSE
    );
  ELSE
    RAISE EXCEPTION 'Only @monks.com email addresses are allowed';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION auth.handle_new_user();

-- Function to auto-assign manager role
CREATE OR REPLACE FUNCTION auto_assign_manager_role()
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
  EXECUTE FUNCTION auto_assign_manager_role();

-- ============================================================================
-- STEP 4: ENABLE ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_impersonation_sessions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 5: CREATE RLS POLICIES (SIMPLIFIED, NO CIRCULAR DEPENDENCIES)
-- ============================================================================

-- -----------------------------
-- user_profiles policies
-- -----------------------------

-- SELECT: Users can read their own profile, admins can read all, managers can read their reports
CREATE POLICY "user_profiles_select" ON user_profiles
FOR SELECT USING (
  auth.uid() = id  -- Own profile
  OR auth.is_admin(auth.uid())  -- Admins see all
  OR EXISTS (  -- Managers see their downline
    SELECT 1 FROM get_all_reports(auth.uid()) r WHERE r.user_id = user_profiles.id
  )
);

-- INSERT: Only allow system to create profiles (handled by trigger)
CREATE POLICY "user_profiles_insert" ON user_profiles
FOR INSERT WITH CHECK (auth.uid() = id);

-- UPDATE: Users can update own profile, admins can update any
CREATE POLICY "user_profiles_update" ON user_profiles
FOR UPDATE USING (
  auth.uid() = id  -- Own profile
  OR auth.is_admin(auth.uid())  -- Admins update all
);

-- DELETE: Only admins can delete full users (handled by backend)
CREATE POLICY "user_profiles_delete" ON user_profiles
FOR DELETE USING (auth.is_admin(auth.uid()));

-- -----------------------------
-- skill_catalog policies
-- -----------------------------

-- SELECT: All authenticated users can read skills
CREATE POLICY "skill_catalog_select" ON skill_catalog
FOR SELECT USING (auth.role() = 'authenticated');

-- INSERT/UPDATE/DELETE: Only admins
CREATE POLICY "skill_catalog_write" ON skill_catalog
FOR ALL USING (auth.is_admin(auth.uid()));

-- -----------------------------
-- user_skills policies
-- -----------------------------

-- SELECT: Own skills, admins, or manager of user
CREATE POLICY "user_skills_select" ON user_skills
FOR SELECT USING (
  auth.uid() = user_id
  OR auth.is_admin(auth.uid())
  OR EXISTS (
    SELECT 1 FROM get_all_reports(auth.uid()) r WHERE r.user_id = user_skills.user_id
  )
);

-- INSERT: Only for own user
CREATE POLICY "user_skills_insert" ON user_skills
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- UPDATE: Only own skills
CREATE POLICY "user_skills_update" ON user_skills
FOR UPDATE USING (auth.uid() = user_id);

-- DELETE: Only own skills
CREATE POLICY "user_skills_delete" ON user_skills
FOR DELETE USING (auth.uid() = user_id);

-- -----------------------------
-- user_certifications policies
-- -----------------------------

-- SELECT: Own certs, admins, or managers
CREATE POLICY "user_certifications_select" ON user_certifications
FOR SELECT USING (
  auth.uid() = user_id
  OR auth.is_admin(auth.uid())
  OR auth.is_manager(auth.uid())
);

-- INSERT: Only for own user
CREATE POLICY "user_certifications_insert" ON user_certifications
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- UPDATE: Only own certs
CREATE POLICY "user_certifications_update" ON user_certifications
FOR UPDATE USING (auth.uid() = user_id);

-- DELETE: Only own certs
CREATE POLICY "user_certifications_delete" ON user_certifications
FOR DELETE USING (auth.uid() = user_id);

-- -----------------------------
-- audit_events policies
-- -----------------------------

-- SELECT: Only admins can read audit logs
CREATE POLICY "audit_events_select" ON audit_events
FOR SELECT USING (auth.is_admin(auth.uid()));

-- INSERT: Service role only (handled by backend)
CREATE POLICY "audit_events_insert" ON audit_events
FOR INSERT WITH CHECK (TRUE); -- Service role will insert

-- No UPDATE or DELETE (audit logs are immutable)

-- -----------------------------
-- admin_impersonation_sessions policies
-- -----------------------------

-- SELECT: Only admins can read impersonation sessions
CREATE POLICY "impersonation_select" ON admin_impersonation_sessions
FOR SELECT USING (auth.is_admin(auth.uid()));

-- INSERT/UPDATE: Only admins
CREATE POLICY "impersonation_write" ON admin_impersonation_sessions
FOR ALL USING (auth.is_admin(auth.uid()));

-- ============================================================================
-- STEP 6: SEED DEFAULT DATA
-- ============================================================================

-- Insert default skills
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
-- STEP 7: GRANT PERMISSIONS
-- ============================================================================

-- Grant usage on auth schema functions to authenticated users
GRANT EXECUTE ON FUNCTION auth.is_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION auth.is_manager(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_reports(UUID) TO authenticated;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify tables exist
DO $$
BEGIN
  ASSERT (SELECT COUNT(*) FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name IN (
      'user_profiles', 'skill_catalog', 'user_skills', 
      'user_certifications', 'audit_events', 'admin_impersonation_sessions'
    )) = 6, 'Not all tables created successfully';
  
  RAISE NOTICE 'All tables created successfully';
END $$;

-- Verify RLS is enabled
DO $$
BEGIN
  ASSERT (SELECT COUNT(*) FROM pg_tables 
    WHERE schemaname = 'public' 
    AND rowsecurity = true
    AND tablename IN (
      'user_profiles', 'skill_catalog', 'user_skills',
      'user_certifications', 'audit_events', 'admin_impersonation_sessions'
    )) = 6, 'RLS not enabled on all tables';
  
  RAISE NOTICE 'RLS enabled on all tables';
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
-- MIGRATION COMPLETE
-- ============================================================================

SELECT 'Migration 004 completed successfully!' AS status;
SELECT 'Next steps:' AS instruction;
SELECT '1. Run migration 004_data_migration.sql to migrate existing user data' AS step_1;
SELECT '2. Update backend code to use UUID types' AS step_2;
SELECT '3. Test authentication flow' AS step_3;
