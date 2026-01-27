-- ============================================================================
-- FIX: Add Service Account Key to BigQuery Server
-- ============================================================================
-- This fixes the error: required option `sa_key_id` is not specified
-- ============================================================================

-- First, check what secrets are available in your vault
-- Run this to see your vault secrets:
SELECT name FROM vault.secrets;

-- ============================================================================
-- Option 1: If you stored the secret in Vault
-- ============================================================================
-- Replace 'your-bigquery-secret-name' with the actual name from vault.secrets

-- Drop and recreate the server with vault secret reference
DROP SERVER IF EXISTS bigquery_server CASCADE;
CREATE SERVER bigquery_server
  FOREIGN DATA WRAPPER bigquery_wrapper
  OPTIONS (
    project_id 'skill-tracker-app-484003',
    dataset_id 'skill_tracker',
    sa_key_id 'your-bigquery-secret-name'  -- Replace with your vault secret name
  );

-- Recreate the foreign table
DROP FOREIGN TABLE IF EXISTS public.remote_employee_data CASCADE;
CREATE FOREIGN TABLE public.remote_employee_data (
  employee_id TEXT,
  email TEXT,
  title TEXT,
  department TEXT,
  team TEXT,
  manager_name TEXT,
  manager_email TEXT,
  region TEXT,
  country TEXT
)
SERVER bigquery_server
OPTIONS (
  table 'user_profile_workday'
);

-- Grant permissions
GRANT SELECT ON public.remote_employee_data TO postgres, authenticated, service_role;

-- ============================================================================
-- Option 2: If you have the service account JSON directly
-- ============================================================================
-- If you didn't use vault, you can create a secret first:

-- Step 1: Create a vault secret (replace with your actual JSON)
/*
SELECT vault.create_secret(
  'bigquery-service-account',
  '{
    "type": "service_account",
    "project_id": "skill-tracker-app-484003",
    "private_key_id": "...",
    "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
    "client_email": "...",
    "client_id": "...",
    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
    "token_uri": "https://oauth2.googleapis.com/token",
    "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
    "client_x509_cert_url": "..."
  }'::jsonb
);
*/

-- Step 2: Then use it in the server
/*
DROP SERVER IF EXISTS bigquery_server CASCADE;
CREATE SERVER bigquery_server
  FOREIGN DATA WRAPPER bigquery_wrapper
  OPTIONS (
    project_id 'skill-tracker-app-484003',
    dataset_id 'skill_tracker',
    sa_key_id 'bigquery-service-account'
  );
*/

-- ============================================================================
-- Verification
-- ============================================================================

-- Test the connection
SELECT COUNT(*) as total_employees 
FROM public.remote_employee_data;

-- View sample data
SELECT email, title, department, team 
FROM public.remote_employee_data 
LIMIT 3;
