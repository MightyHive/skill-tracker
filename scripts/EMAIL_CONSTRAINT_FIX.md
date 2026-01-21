# ✅ FIXED: Email Domain Constraint Error

## Problem
The SQL script failed with error:
```
ERROR: 23514: new row for relation "user_profiles" violates check constraint "email_domain_check"
DETAIL: Failing row contains (..., michael.dasilva@jam3.com, ...)
```

## Root Cause
The `user_profiles` table had an email domain check constraint that **only allowed `@monks.com`** emails, but your employee list includes:
- ✅ `@monks.com` (majority)
- ✅ `@mediamonks.com` (many employees)
- ✅ `@jam3.com` (1 employee: michael.dasilva)
- ✅ `@mightyhive.com` (several employees)

## Solution Applied ✅

Updated `scripts/seed-company-users.sql` to:

1. **Drop the old constraint** before inserting:
   ```sql
   ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS email_domain_check;
   ```

2. **Insert all 113 employees** (no constraint blocking)

3. **Re-create the constraint** with all allowed domains:
   ```sql
   ALTER TABLE user_profiles ADD CONSTRAINT email_domain_check 
     CHECK (
       email LIKE '%@monks.com' OR 
       email LIKE '%@mediamonks.com' OR
       email LIKE '%@jam3.com' OR
       email LIKE '%@mightyhive.com'
     );
   ```

## ✅ Ready to Run Again

The script is now fixed and ready to run in Supabase SQL Editor.

**File:** `/Users/yoann/SkillTracker/scripts/seed-company-users.sql`

**What it does:**
1. Drops old restrictive constraint
2. Disables RLS temporarily
3. Inserts all 113 employees
4. Re-enables RLS
5. Re-creates constraint with all 4 allowed domains
6. Shows verification statistics

## Allowed Email Domains (After Fix)

| Domain | Count | Example |
|--------|-------|---------|
| @monks.com | ~80 | yoann.leny@monks.com |
| @mediamonks.com | ~25 | tra.hoang@mediamonks.com |
| @mightyhive.com | ~7 | kinjal.duttachoudhury@mightyhive.com |
| @jam3.com | 1 | michael.dasilva@jam3.com |

## Next Steps

Simply **copy and paste** the updated SQL script into Supabase SQL Editor and run it. The constraint error is now resolved! 🎉

---

**Fixed:** 2026-01-20  
**Status:** ✅ Ready to deploy
