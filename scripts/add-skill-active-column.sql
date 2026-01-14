-- Add is_active column to skill_catalog table
ALTER TABLE skill_catalog ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- Update existing skills to be active by default
UPDATE skill_catalog SET is_active = TRUE WHERE is_active IS NULL;
