# 🚨 URGENT FIX - Function Missing Error

## ❌ **The Problem**

The `enrich_profile_on_login()` function doesn't exist in your database because **migration 009/010 was never run**.

Error: `function public.enrich_profile_on_login(uuid, text) does not exist`

## ✅ **QUICK FIX - Choose ONE Option**

---

### **OPTION 1: Direct Enrichment (FASTEST - 2 minutes)**

**Use this for immediate fix without creating the function**

1. Open Supabase SQL Editor
2. Run this file: `/scripts/DIRECT_enrich_prats.sql`
3. Tell Prats to hard refresh (Cmd+Shift+R)
4. ✅ Done!

**Pros:**
- ✅ Works immediately
- ✅ No migration needed
- ✅ Fixes Prats right now

**Cons:**
- ❌ Won't auto-enrich on future logins
- ❌ Need to repeat for other users

---

### **OPTION 2: Create Function Then Enrich (RECOMMENDED - 5 minutes)**

**Use this for permanent solution**

**Step 1:** Open Supabase SQL Editor and run:
```
/scripts/STEP1_create_enrichment_function.sql
```

**Step 2:** Then run:
```
/scripts/STEP2_enrich_prats.sql
```

**Step 3:** Tell Prats to hard refresh (Cmd+Shift+R)

**Pros:**
- ✅ Creates the function for future use
- ✅ Enables auto-enrichment on login (once code is deployed)
- ✅ Permanent fix

**Cons:**
- ⏱️ Takes 2 extra minutes

---

## 🎯 **Recommended Approach**

**I recommend OPTION 2** because:

1. Creates the `enrich_profile_on_login()` function your auth callback needs
2. Enables automatic enrichment for all users on login
3. Only need to do this once
4. Future users (and Vivian) will benefit automatically

---

## 📋 **Step-by-Step (OPTION 2)**

### **1. Create the Function**

In Supabase SQL Editor, copy and paste this entire file:

**File:** `/Users/yoann/SkillTracker/scripts/STEP1_create_enrichment_function.sql`

Click **Run**

Expected output:
```
✅ Migration completed successfully!
📋 Login enrichment function created
```

### **2. Enrich Prats**

In Supabase SQL Editor, copy and paste this entire file:

**File:** `/Users/yoann/SkillTracker/scripts/STEP2_enrich_prats.sql`

Click **Run**

Expected output:
```
✅ Found Prats in database
🔄 Calling enrichment function...
✅ ENRICHMENT COMPLETE
```

You should see a table showing Prats's enriched profile with:
- Title: Technical Consulting Manager
- Department: Development
- Team: Back-End
- Region: NAMER
- Country: Canada

### **3. Tell Prats to Refresh**

Have Prats:
1. Go to his profile page
2. Hard refresh (Cmd+Shift+R on Mac)
3. ✅ Data should appear!

---

## 🔧 **What About the Auth Callback?**

The auth callback code I pushed earlier **will work once the function exists**:

1. ✅ Run STEP1 (creates the function)
2. ✅ Deploy the auth callback code (already pushed to git)
3. ✅ Auto-enrichment will work for all future logins

**Current status:**
- ✅ Code pushed to git (commits cdfd579, 3127045)
- ❌ Function doesn't exist in database yet
- ⏳ Need to run STEP1 to create it

---

## 🧪 **Testing After Fix**

After running the scripts, verify:

```sql
-- Check the function exists
SELECT routine_name 
FROM information_schema.routines
WHERE routine_name = 'enrich_profile_on_login';
-- Should return 1 row

-- Check Prats's profile
SELECT email, title, department, profile_completeness
FROM user_profiles
WHERE email = 'prats.kulkarni@monks.com';
-- Should show completeness = 50 and all fields filled
```

---

## 📝 **Files Created**

1. **`STEP1_create_enrichment_function.sql`** - Creates the missing function
2. **`STEP2_enrich_prats.sql`** - Enriches Prats using the function
3. **`DIRECT_enrich_prats.sql`** - Direct enrichment without function (Option 1)

**All files are in:** `/Users/yoann/SkillTracker/scripts/`

---

## ❓ **Which Option Should I Choose?**

**Choose OPTION 1** (DIRECT) if:
- You need to fix Prats RIGHT NOW
- Don't want to deal with migrations
- Will handle auto-enrichment later

**Choose OPTION 2** (RECOMMENDED) if:
- Want a permanent solution
- Want auto-enrichment to work
- Have 5 minutes to do it properly

---

## 🚀 **Summary**

**The Fix:**
1. Run `STEP1_create_enrichment_function.sql` ← Creates the function
2. Run `STEP2_enrich_prats.sql` ← Enriches Prats
3. Tell Prats to refresh ← Shows the data

**The Result:**
- ✅ Prats sees his data immediately
- ✅ Function exists for auth callback to use
- ✅ Future users auto-enriched on login
- ✅ Problem solved permanently

**Time:** 5 minutes total

Let's do this! 🎯
