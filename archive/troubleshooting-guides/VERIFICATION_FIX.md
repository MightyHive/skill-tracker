# 🔍 Verification Script Fix

## The Problem

The original verification script uses `\echo` commands which are **psql-specific** (PostgreSQL command-line tool). Supabase SQL Editor doesn't support these meta-commands.

```sql
Error: syntax error at or near "\"
LINE 8: \echo ''
```

## The Solution

Use the Supabase-compatible version:

**✅ Use this file:** `migrations/verify_migration_004_supabase.sql`

This version uses `RAISE NOTICE` instead of `\echo` - pure SQL that works in Supabase SQL Editor.

## What Changed

### Before (psql-specific):
```sql
\echo 'CHECK 1: Verifying tables...'  -- ❌ Not supported in Supabase
```

### After (Supabase-compatible):
```sql
DO $$
BEGIN
  RAISE NOTICE 'CHECK 1: Verifying tables...';  -- ✅ Works in Supabase
END $$;
```

## How to Run

1. **Open Supabase SQL Editor**

2. **Copy entire contents of:**
   ```
   migrations/verify_migration_004_supabase.sql
   ```

3. **Paste and Execute**

4. **Check the output messages** - Look for:
   - ✅ Green checkmarks = Passed
   - ❌ Red X marks = Failed
   - ⚠️  Warnings = Needs attention

## What It Checks

The verification script checks:

1. ✅ All 6 tables exist
2. ✅ All ID columns are UUID (not TEXT)
3. ✅ RLS enabled on all tables
4. ✅ Helper functions exist
5. ✅ RLS policies are set
6. ✅ Email domain constraint exists
7. ✅ Triggers are active
8. ✅ Default skills seeded
9. ✅ Users exist (and warns if no admin)
10. ✅ Helper functions work
11. ✅ Audit events table structure
12. ✅ Indexes created

## Expected Output

You should see messages like:
```
NOTICE:  ==========================================
NOTICE:  Authentication System Verification
NOTICE:  ==========================================
NOTICE:  
NOTICE:  CHECK 1: Verifying all tables exist...
NOTICE:  ✅ All 6 tables exist
NOTICE:  
NOTICE:  CHECK 2: Verifying UUID data types...
NOTICE:  ✅ All ID columns are UUID (not TEXT)
...
NOTICE:  Verification Complete!
```

## If You See Warnings

### ⚠️ NO ADMIN USERS FOUND

**Fix:**
```sql
UPDATE user_profiles 
SET role = 'admin' 
WHERE email = 'yoann.leny@monks.com';
```

### ❌ Only X of 6 tables exist

**Fix:** Re-run the migration script:
```
migrations/004_clean_auth_rebuild_FIXED.sql
```

### ❌ Functions don't exist

**Fix:** Re-run the migration script (functions are created there)

## Files Reference

- ✅ **Use this**: `migrations/verify_migration_004_supabase.sql`
- ❌ **Don't use**: `migrations/verify_migration_004.sql` (psql-specific)

---

**Ready to verify?** Run `verify_migration_004_supabase.sql` in Supabase SQL Editor! ✨
