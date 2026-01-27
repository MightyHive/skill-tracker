# URGENT: Login Issues - Root Cause and Fix

## 🔴 Critical Issue Identified

**Root Cause**: Row Level Security (RLS) Circular Dependency

The RLS policies on `user_profiles` table contain a **fatal circular reference**:

```sql
-- BROKEN POLICY (current state in database)
CREATE POLICY "Profiles readable by self or admins" ON user_profiles
FOR SELECT USING (
  id = auth.uid() 
  OR EXISTS (
    SELECT 1 FROM user_profiles up WHERE up.id = auth.uid() AND up.role = 'admin'
  )
);
```

**The Problem**:
1. User tries to query `user_profiles` table
2. RLS policy checks: "Is this user an admin?"
3. To check if user is admin, it queries `user_profiles` table
4. This triggers the RLS policy again (step 2)
5. **Infinite recursion** → Query fails → 500 error

This affects:
- ❌ Geoff - Can't log in (redirect loop)
- ❌ Matt - Can log in but gets 500 errors loading profile
- ❌ All existing users - Database queries fail due to RLS

## ✅ The Solution

### Migration 003: Fix RLS Circular Dependency

Created a `SECURITY DEFINER` function that bypasses RLS to check roles:

```sql
CREATE OR REPLACE FUNCTION auth.get_user_role(user_id UUID) 
RETURNS TEXT AS $$
  SELECT role FROM public.user_profiles WHERE id = user_id;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;
```

**How it works**:
- `SECURITY DEFINER` runs with the privileges of the function owner (bypasses RLS)
- Function directly queries `user_profiles` without triggering RLS policies
- Policies use this function instead of direct queries

**Updated Policy** (fixed):
```sql
CREATE POLICY "Profiles readable by self or admins" ON user_profiles
FOR SELECT USING (
  id = auth.uid() 
  OR auth.get_user_role(auth.uid()) = 'admin'  -- No more circular dependency!
);
```

## 📋 Action Required - Run This NOW

### Step 1: Fix RLS Policies (CRITICAL)

Go to **Supabase Dashboard** → **SQL Editor** and run:

**File**: `migrations/003_fix_rls_circular_dependency.sql`

This will:
✅ Create the helper function
✅ Update all RLS policies to use it
✅ Fix login issues for Geoff, Matt, and all users

### Step 2: Auto-Create Profiles (Optional but Recommended)

**File**: `migrations/001_auto_create_profiles.sql`

This adds a trigger to auto-create profiles when users sign up.

### Step 3: Auto-Assign Manager Roles (For Matt)

**File**: `migrations/002_auto_assign_manager_role.sql`

OR run this quick fix:

```sql
UPDATE user_profiles
SET role = 'manager'
WHERE role != 'admin'
  AND id IN (
    SELECT DISTINCT manager_id
    FROM user_profiles
    WHERE manager_id IS NOT NULL
  );
```

This will update Matt's role from 'team_member' to 'manager'.

## 🧪 Testing Verification

After running migration 003, verify:

```sql
-- Test 1: Check the helper function works
SELECT auth.get_user_role(auth.uid());

-- Test 2: Verify you can query profiles
SELECT id, name, email, role FROM user_profiles LIMIT 5;

-- Test 3: Check managers have correct role
SELECT 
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

Expected results:
- ✅ Queries complete without errors
- ✅ Can see user profiles
- ✅ Users are returned

## 📊 Current Status

### Code Changes (Deployed to Vercel)
- ✅ Exported `createServiceClient()` for API routes
- ✅ Updated profile API to use service client
- ✅ Updated `getUserSession()` to use service client
- ✅ Created migration 003 with RLS fix
- ✅ Updated `schema.sql` with fixed policies

### Database Changes (YOUR ACTION REQUIRED)
- ⚠️ **Run migration 003** - This is CRITICAL
- ⏭️ Run migration 001 (optional)
- ⏭️ Run migration 002 or quick fix for managers

## 🎯 Expected Outcome

After running migration 003:
1. **Geoff** - Can log in successfully
2. **Matt** - Can log in and see manager pages (after role update)
3. **All users** - Profile data loads without 500 errors
4. **Login flow** - Works smoothly for everyone

## 📝 Summary

| Issue | Root Cause | Solution | Status |
|-------|------------|----------|--------|
| Can't log in | RLS circular dependency | Migration 003 | ⚠️ **RUN NOW** |
| Profile 500 error | RLS blocking queries | Service client + Migration 003 | ✅ Code deployed |
| Manager not seeing pages | Role field not updated | Migration 002 or quick fix | ⏭️ After migration 003 |

**THE MOST IMPORTANT ACTION**: Run migration 003 in Supabase SQL Editor!
