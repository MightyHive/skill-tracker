-- ============================================================================
-- MIGRATION: Fix user_skills to allow NULL and 0 proficiency
-- ============================================================================
-- This allows users to:
-- - Leave proficiency unset (NULL) - grey/unselected state
-- - Explicitly mark as "None" (0) - red "None" button selected
-- - Mark skills as "want to learn" or "certified" without proficiency
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Drop the old constraint
ALTER TABLE user_skills DROP CONSTRAINT IF EXISTS user_skills_proficiency_check;

-- Add new constraint allowing NULL and 0-5
ALTER TABLE user_skills ADD CONSTRAINT user_skills_proficiency_check 
  CHECK (proficiency IS NULL OR (proficiency >= 0 AND proficiency <= 5));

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
  RAISE NOTICE '✅ Proficiency constraint updated to allow NULL and 0-5';
  RAISE NOTICE 'States:';
  RAISE NOTICE '- NULL = Not set (grey/unselected)';
  RAISE NOTICE '- 0 = Explicit "None" (red button selected)';
  RAISE NOTICE '- 1-5 = Proficiency levels';
END $$;
