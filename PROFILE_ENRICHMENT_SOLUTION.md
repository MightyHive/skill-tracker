# Profile Enrichment - Complete Solution & Testing Guide

## 🎯 **Problem Statement**

Users like Prats and Vivian are logging in but not seeing their profile data (title, department, team, region, etc.) on the profile page, even though the data exists in BigQuery.

## ✅ **Root Cause**

The `enrich_profile_on_login()` database function existed but was **never being called** in the auth callback flow. The code fix from earlier today added these calls, but:

1. **The deployment may not be live yet** (code was pushed ~40 min ago)
2. **Users who logged in before deployment** won't benefit until they log in again
3. **Manual enrichment is needed** for immediate fixes

## 🔧 **Complete Solution**

### **Part A: Code Fix (DONE ✅)**

The auth callback (`/app/auth/callback/route.ts`) now calls `enrich_profile_on_login()` in three scenarios:
- After profile migration
- After updating existing profile ← **This is what helps Prats/Vivian**
- After creating new profile

**Status**: Code committed and pushed to main at 11:23 AM

### **Part B: Immediate Manual Fix (DO THIS NOW)**

For Prats (and Vivian) to see their data **immediately** without waiting for deployment:

**Run this in Supabase SQL Editor**:
```sql
-- See: /scripts/quick-enrich-prats.sql
```

This will:
1. Find Prats in `user_profiles`
2. Call `enrich_profile_on_login()` to pull data from BigQuery
3. Update his profile with title, department, team, etc.
4. Set `profile_completeness = 50%`

**Then tell Prats to refresh his profile page** - data should appear!

### **Part C: System-Wide Testing**

To verify the entire enrichment system is working:

**Run this in Supabase SQL Editor**:
```sql
-- See: /scripts/test-enrichment-system.sql
```

This comprehensive test will:
1. ✅ Diagnose Prats's profile state
2. ✅ Verify BigQuery data exists for Prats
3. ✅ Test the enrichment function
4. ✅ Show before/after comparison
5. ✅ List all users needing enrichment
6. ✅ Verify triggers are active

## 📋 **Testing Checklist**

### **Immediate Testing (Manual Enrichment)**

- [ ] Run `/scripts/quick-enrich-prats.sql` in Supabase SQL Editor
- [ ] Verify output shows successful enrichment
- [ ] Have Prats refresh his profile page (hard refresh: Cmd+Shift+R)
- [ ] Confirm Prats sees: title, department, team, region, country
- [ ] Repeat for Vivian if needed

### **System Testing (Verify Everything Works)**

- [ ] Run `/scripts/test-enrichment-system.sql` in Supabase SQL Editor
- [ ] Review all 6 parts of the diagnostic output
- [ ] Confirm enrichment function exists
- [ ] Confirm trigger is active
- [ ] Check how many users need enrichment

### **Deployment Testing (Verify Auto-Enrichment)**

Once the deployment is live:

- [ ] Have a test user with incomplete profile log out
- [ ] Have them log back in
- [ ] Check server logs for: `[Auth Callback] Profile enrichment completed for existing user.`
- [ ] Verify their profile was auto-enriched
- [ ] Confirm `profile_completeness` increased to 50%+

### **Production Verification**

- [ ] Check all users with `profile_completeness < 50`
- [ ] Have them log out and back in
- [ ] Verify auto-enrichment happens
- [ ] Monitor error logs for any enrichment failures

## 🔍 **Troubleshooting**

### **If Manual Enrichment Fails**

1. **Check if user exists in BigQuery**:
   ```sql
   SELECT * FROM public.remote_employee_data 
   WHERE email = 'user.email@monks.com';
   ```

2. **Check BigQuery connection**:
   ```sql
   SELECT COUNT(*) FROM public.remote_employee_data;
   -- Should return > 0
   ```

3. **Check function permissions**:
   ```sql
   SELECT * FROM information_schema.routine_privileges 
   WHERE routine_name = 'enrich_profile_on_login';
   ```

### **If Auto-Enrichment Doesn't Work After Deployment**

1. **Check deployment status** - Is the new code live?
2. **Check server logs** during login - Look for enrichment messages
3. **Check for errors** - The enrichment is non-blocking but errors are logged
4. **Verify RPC call isn't failing** - Check Supabase logs

### **If User Not in BigQuery**

If a user isn't in the BigQuery data:
- They'll get a basic profile with `profile_completeness = 10%`
- They'll need to manually complete their profile
- The enrichment function will skip them (by design)

## 📊 **Expected Results**

### **After Manual Enrichment (Immediate)**

Prats's profile should show:
- ✅ **Title**: "Technical Consulting Manager"
- ✅ **Department**: "Development"
- ✅ **Team**: "Back-End"
- ✅ **Region**: "NAMER"
- ✅ **Country**: "Canada"
- ✅ **Employee ID**: "11483"
- ✅ **Manager**: "Matt Arabie-Ngo" (name shown, link if Matt is in system)
- ✅ **Profile Completeness**: 50%

### **After Deployment (Automatic)**

Every user with `profile_completeness < 50%`:
- ✅ Will be auto-enriched on next login
- ✅ No manual intervention needed
- ✅ Happens transparently in the background
- ✅ Login still succeeds even if enrichment fails

## 🚀 **Deployment Status**

- **Code Committed**: 11:23 AM EST
- **Commit ID**: cdfd579
- **Branch**: main
- **Files Changed**: 3 (auth callback, documentation, scripts)

**Next**: Check if auto-deploy is configured, or manually deploy to production.

## 📝 **Scripts Created**

1. **`/scripts/quick-enrich-prats.sql`** - Immediate fix for Prats
2. **`/scripts/test-enrichment-system.sql`** - Comprehensive system test
3. **`/scripts/check-prats-profile.sql`** - Diagnostic queries for Prats
4. **`/scripts/enrich-prats-profile.sql`** - Manual enrichment with detailed output
5. **`/scripts/verify-vivian-profile.sql`** - Verification for Vivian

## 🎯 **Action Items**

### **Right Now (Immediate Fix)**

1. ✅ Open Supabase SQL Editor
2. ✅ Run `/scripts/quick-enrich-prats.sql`
3. ✅ Tell Prats to hard refresh his profile page
4. ✅ Verify he sees his data

### **After Immediate Fix (System Verification)**

1. ✅ Run `/scripts/test-enrichment-system.sql`
2. ✅ Review diagnostic output
3. ✅ Identify any other users needing manual enrichment

### **After Deployment Goes Live**

1. ✅ Test with a real user login
2. ✅ Monitor server logs
3. ✅ Verify auto-enrichment is working
4. ✅ Update this document with results

---

**Need Help?** Check the troubleshooting section or review the diagnostic output from the test script.
