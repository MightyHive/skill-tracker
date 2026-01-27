# 🔧 QUICK FIX: Manager Roles Function Type Error

## ❌ **The Error**

```
ERROR: 42804: structure of query does not match function result type
DETAIL: Returned type bigint does not match expected type integer in column 5.
```

## 🎯 **The Problem**

The `update_all_manager_roles()` function had a type mismatch:
- Function declared `direct_reports_count INTEGER`
- But `COUNT()` returns `BIGINT`
- PostgreSQL requires exact type match

## ✅ **The Fix**

Changed the return type from `INTEGER` to `BIGINT`.

### **Run This Fix:**

**File:** `/Users/yoann/SkillTracker/scripts/FIX_manager_roles_function.sql`

Open Supabase SQL Editor and run this script. It will:
1. Drop the old function
2. Recreate it with the correct type (`BIGINT`)
3. Grant permissions

**Expected output:**
```
✅ FIXED: update_all_manager_roles() function

🔧 Change made:
   - direct_reports_count: INTEGER → BIGINT
   - This matches the return type of COUNT()

✅ Function is now ready to use
```

---

## 🚀 **After Running the Fix**

Now you can run the patch scripts:

### **Step 1: Run the fix**
```sql
/scripts/FIX_manager_roles_function.sql
```

### **Step 2: Run the enrichment patch**
```sql
/scripts/PATCH_enrich_all_users.sql
```

### **Step 3: Run the manager relationship patch**
```sql
/scripts/PATCH_fix_manager_relationships.sql
```

---

## 📝 **What Changed**

### **Before (BROKEN):**
```sql
CREATE FUNCTION update_all_manager_roles()
RETURNS TABLE (
    ...
    direct_reports_count INTEGER  -- ❌ Wrong type
)
```

### **After (FIXED):**
```sql
CREATE FUNCTION update_all_manager_roles()
RETURNS TABLE (
    ...
    direct_reports_count BIGINT  -- ✅ Correct type
)
```

---

## ✅ **Summary**

**Problem:** Type mismatch error when calling `update_all_manager_roles()`  
**Cause:** `COUNT()` returns `BIGINT`, function expected `INTEGER`  
**Fix:** Changed return type to `BIGINT`  
**Status:** ✅ Fixed and ready to use  

**Run the fix script, then run the patch scripts!** 🚀
