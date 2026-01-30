-- ============================================================================
-- Migration: Enable RLS on Public Tables/Views
-- ============================================================================
-- This migration enables Row Level Security (RLS) on tables and views that
-- are exposed to PostgREST but currently lack RLS protection.
--
-- Security Issue: Tables in the public schema without RLS can be accessed
-- by anyone with API credentials, potentially exposing sensitive data.
--
-- Tables/Views to secure:
-- 1. v_managers - View of managers
-- 2. v_managers_with_reports - View of managers with their reports
--
-- Note: wrappers_fdw_stats is a system table owned by Supabase Wrappers
-- extension and cannot be modified by users. This is managed by Supabase.
-- ============================================================================

-- ============================================================================
-- 1. Enable RLS on v_managers view
-- ============================================================================
-- This view shows manager information and should be accessible to authenticated users

ALTER TABLE IF EXISTS public.v_managers ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view managers
DROP POLICY IF EXISTS "Authenticated users can view managers" ON public.v_managers;
CREATE POLICY "Authenticated users can view managers"
ON public.v_managers
FOR SELECT
TO authenticated
USING (true);

-- ============================================================================
-- 2. Enable RLS on v_managers_with_reports view
-- ============================================================================
-- This view shows managers with their reports and should be accessible to authenticated users

ALTER TABLE IF EXISTS public.v_managers_with_reports ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view managers with reports
DROP POLICY IF EXISTS "Authenticated users can view managers with reports" ON public.v_managers_with_reports;
CREATE POLICY "Authenticated users can view managers with reports"
ON public.v_managers_with_reports
FOR SELECT
TO authenticated
USING (true);

-- ============================================================================
-- Verification Query
-- ============================================================================
-- Run this to verify RLS is enabled:
--
-- SELECT schemaname, tablename, rowsecurity
-- FROM pg_tables
-- WHERE schemaname = 'public'
-- AND tablename IN ('v_managers', 'v_managers_with_reports');
--
-- Expected result: rowsecurity = true for both tables
-- ============================================================================
