# 🔧 Permission Error Fix

## The Problem

When running `migrations/004_clean_auth_rebuild.sql`, you got:
```
ERROR: 42501: permission denied for schema auth
```

## Why This Happens

Supabase restricts access to the `auth` schema for security reasons. The SQL Editor cannot create functions in the `auth` schema, only in the `public` schema.

## The Solution

Use the **FIXED** migration script instead:

### ✅ Use This File:
```
migrations/004_clean_auth_rebuild_FIXED.sql
```

This version creates all helper functions in the `public` schema instead of the `auth` schema, which the SQL Editor has permission to access.

## What Changed

### Before (Broken):
```sql
-- ❌ This fails - no permission for auth schema
CREATE OR REPLACE FUNCTION auth.is_admin(user_id UUID) ...
```

### After (Fixed):
```sql
-- ✅ This works - using public schema
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID) ...
```

All RLS policies have been updated to call `public.is_admin()` instead of `auth.is_admin()`.

## How to Run

1. **Open Supabase SQL Editor**

2. **Copy the entire contents of:**
   ```
   migrations/004_clean_auth_rebuild_FIXED.sql
   ```

3. **Paste and Execute**

4. **Should see:**
   ```
   ✅ All tables created successfully
   ✅ RLS enabled on all tables
   Migration 004 completed successfully!
   ```

5. **Create your admin user:**
   ```sql
   UPDATE user_profiles 
   SET role = 'admin' 
   WHERE email = 'yoann.leny@monks.com';
   ```

6. **Verify:**
   ```sql
   -- Check admin exists
   SELECT id, email, name, role 
   FROM user_profiles 
   WHERE role = 'admin';
   ```

## Technical Details

The `SECURITY DEFINER` keyword makes the function execute with the permissions of the function owner (which can bypass RLS), regardless of which schema it's in. The `auth` vs `public` schema distinction is**only about creation permissions, not functionality.

Both approaches work identically for RLS bypass - we just need to create them in a schema we have permissions for.

## Verification

After running the fixed script, verify it worked:

```sql
-- Test the helper function
SELECT public.is_admin(auth.uid());

-- Should return true/false (not error)
```

## Files Reference

- ✅ **Use this**: `migrations/004_clean_auth_rebuild_FIXED.sql`
- ❌ **Don't use**: `migrations/004_clean_auth_rebuild.sql` (has auth schema permission issue)

Both files are functionally identical, the FIXED version just uses the `public` schema for helper functions.

---

**Ready to try again?** Run `migrations/004_clean_auth_rebuild_FIXED.sql` in Supabase SQL Editor! 🚀
