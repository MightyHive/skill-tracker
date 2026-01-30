-- ============================================================================
-- Migration: Add Search Path to Complex Functions
-- ============================================================================
-- This migration adds search_path to the three complex functions that
-- were created in previous migrations.
--
-- These functions are too complex to fully redefine here, so we use
-- ALTER FUNCTION to add the search_path setting.
-- ============================================================================

-- Add search_path to enrich_profile_on_login
ALTER FUNCTION public.enrich_profile_on_login(UUID, TEXT)
SET search_path = public, pg_temp;

-- Add search_path to auto_assign_manager_role  
ALTER FUNCTION public.auto_assign_manager_role()
SET search_path = public, pg_temp;

-- Add search_path to update_all_manager_roles
ALTER FUNCTION public.update_all_manager_roles()
SET search_path = public, pg_temp;

-- ============================================================================
-- Verification
-- ============================================================================
-- SELECT proname, proconfig 
-- FROM pg_proc 
-- WHERE proname IN ('enrich_profile_on_login', 'auto_assign_manager_role', 'update_all_manager_roles');
-- ============================================================================
