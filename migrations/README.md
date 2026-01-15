# Database Migrations

This directory contains SQL migration scripts for the Skills Tracker application.

## How to Apply Migrations

### Option 1: Supabase Dashboard (Recommended)
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy the contents of each migration file (in order)
4. Paste and run each migration

### Option 2: Supabase CLI
```bash
# If you have Supabase CLI installed
supabase db push
```

## Migration Files

### 001_auto_create_profiles.sql
**Purpose**: Automatically creates user profiles when new users sign up via Google OAuth.

**What it does**:
- Creates a trigger function that inserts a new row in `user_profiles` when a user is created in `auth.users`
- Fixes the default role from `'user'` to `'team_member'`
- Updates any existing `'user'` roles to `'team_member'`

**When to run**: Immediately (fixes the issue where new users can't see their profile)

### 002_auto_assign_manager_role.sql
**Purpose**: Automatically assigns the "manager" role to users who have direct reports.

**What it does**:
- Creates a function `update_manager_roles()` that sets role to `'manager'` for users with reports
- Creates a trigger that runs this function whenever `manager_id` is updated
- Runs once to update existing data

**When to run**: After 001 (fixes the issue where managers don't see manager pages)

### 003_fix_rls_circular_dependency.sql ⚠️ **CRITICAL - RUN THIS FIRST**
**Purpose**: Fixes the circular dependency in RLS policies that was blocking all database queries.

**What it does**:
- Creates a `SECURITY DEFINER` function `auth.get_user_role()` that bypasses RLS to check user roles
- Updates ALL RLS policies to use this function instead of direct `user_profiles` queries
- Eliminates the infinite recursion that was causing 500 errors and login issues

**When to run**: **IMMEDIATELY - BEFORE 001 and 002**

**Why this is critical**: The existing RLS policies have a circular dependency:
1. Policy checks: "Is user an admin?" by querying `user_profiles`
2. But to query `user_profiles`, the policy needs to check if user is admin
3. This creates infinite recursion → queries fail → users can't log in

This migration fixes that by using a `SECURITY DEFINER` function that bypasses RLS for role checks.

## Current Issues These Fix

1. **New users can't see profile**: When users log in for the first time, no profile row is created in `user_profiles`, so they see empty data.
   - **Fix**: Migration 001 adds a trigger to auto-create profiles

2. **Managers don't see manager pages**: Users who have reports show as "Manager" in the UI but their `role` field is still `'team_member'`
   - **Fix**: Migration 002 automatically updates the role field based on hierarchy

## Verification

After running the migrations, verify:

```sql
-- Check that new users get profiles automatically
SELECT id, email, name, role FROM user_profiles ORDER BY created_at DESC LIMIT 10;

-- Check that managers have the correct role
SELECT 
  up.id, 
  up.name, 
  up.email, 
  up.role,
  COUNT(reports.id) as direct_reports
FROM user_profiles up
LEFT JOIN user_profiles reports ON reports.manager_id = up.id
GROUP BY up.id, up.name, up.email, up.role
HAVING COUNT(reports.id) > 0
ORDER BY direct_reports DESC;
```

Expected: Users with `direct_reports > 0` should have `role = 'manager'` (unless they're admins).
