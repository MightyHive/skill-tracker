-- ============================================================================
-- Migration 016: Add Missing slack_id Column
-- ============================================================================
-- This migration adds the missing slack_id column to the user_profiles table.
-- The column is requested by the search API and several frontend components,
-- but was missing from the database schema.
-- ============================================================================

-- Add slack_id column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        AND column_name = 'slack_id'
    ) THEN
        ALTER TABLE public.user_profiles ADD COLUMN slack_id TEXT;
    END IF;
END $$;

-- Success message
SELECT 'Migration 016 completed: slack_id column added to user_profiles!' AS status;
