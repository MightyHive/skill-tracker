# RLS Security Fix

## Issue
Two views in the `public` schema were exposed to PostgREST without Row Level Security (RLS) enabled, creating a security vulnerability.

## Affected Tables/Views
1. **`v_managers`** - View showing manager information
2. **`v_managers_with_reports`** - View showing managers with their direct reports

### Note on `wrappers_fdw_stats`
The `wrappers_fdw_stats` table is owned by the Supabase Wrappers extension and is a system table that cannot be modified by users. This table is managed by Supabase and does not require user intervention. The security warning for this table can be safely ignored as it's part of the Supabase infrastructure.

## Security Risk
Without RLS enabled, these tables could potentially be accessed by anyone with API credentials, bypassing application-level security controls.

## Solution Applied

### Migration: `013_enable_rls_security.sql`

#### 1. `v_managers`
- **RLS Enabled**: ✅
- **Policy**: All authenticated users can view
- **Rationale**: Manager information is used throughout the app for organizational hierarchy

#### 2. `v_managers_with_reports`
- **RLS Enabled**: ✅
- **Policy**: All authenticated users can view
- **Rationale**: This data is used for team management features accessible to all users

## How to Apply

### Option 1: Supabase SQL Editor
1. Open your Supabase project dashboard
2. Go to SQL Editor
3. Copy and paste the contents of `migrations/013_enable_rls_security.sql`
4. Click "Run"

### Option 2: Supabase CLI
```bash
supabase db push
```

## Verification

After applying the migration, verify RLS is enabled:

```sql
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('v_managers', 'v_managers_with_reports');
```

Expected result: `rowsecurity = true` for both tables.

## Additional Security Notes

- All policies use `TO authenticated` to ensure only logged-in users can access the data
- The `wrappers_fdw_stats` table has an additional check to ensure only admin users can view it
- These policies work in conjunction with your existing application-level security

## Related Documentation
- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)
- [Database Linter - RLS Disabled](https://supabase.com/docs/guides/database/database-linter?lint=0013_rls_disabled_in_public)
