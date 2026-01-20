-- ============================================================================
-- MIGRATION: Fix user_skills to allow NULL proficiency
-- ============================================================================
-- This allows users to mark skills as "want to learn" or "certified"
-- without having a proficiency level (1-5)
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Drop the old constraint
ALTER TABLE user_skills DROP CONSTRAINT IF EXISTS user_skills_proficiency_check;

-- Add new constraint allowing NULL
ALTER TABLE user_skills ADD CONSTRAINT user_skills_proficiency_check 
  CHECK (proficiency IS NULL OR (proficiency >= 1 AND proficiency <= 5));

-- Verify
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'user_skills'::regclass
AND conname = 'user_skills_proficiency_check';

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Proficiency constraint updated to allow NULL';
  RAISE NOTICE 'Users can now:';
  RAISE NOTICE '- Mark skills as "Want to Learn" without proficiency';
  RAISE NOTICE '- Mark skills as "Certified" without proficiency';
  RAISE NOTICE '- Set proficiency to "None" which saves as NULL';
END $$;
