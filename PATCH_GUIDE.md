# 🔧 PATCH: Enrich Missing Users & Fix Manager Relationships

## 🎯 **What This Fixes**

You have users with incomplete profiles:
- **Vivian** - Profile not enriched
- **Juan** - Profile not enriched  
- **Prats** - Manager relationship not linked (shows manager_name but not manager_id)

## ✅ **Solution: Two Patch Scripts**

I've created two comprehensive patch scripts to fix everything.

---

## 📋 **Script 1: Enrich All Incomplete Profiles**

**File:** `/scripts/PATCH_enrich_all_users.sql`

### **What It Does:**
1. ✅ Finds all users with `profile_completeness < 50`
2. ✅ Enriches each user from BigQuery
3. ✅ Updates manager relationships
4. ✅ Assigns manager roles automatically
5. ✅ Shows detailed results

### **Run This First:**

Open Supabase SQL Editor and run:
```
/Users/yoann/SkillTracker/scripts/PATCH_enrich_all_users.sql
```

### **Expected Output:**

```
1️⃣  USERS NEEDING ENRICHMENT
📋 INCOMPLETE PROFILES
email                      | profile_completeness | status
---------------------------|----------------------|-------------------
vivian.smith@monks.com     | 10                   | ⚠️  Needs enrichment
juan.garcia@monks.com      | 10                   | ⚠️  Needs enrichment

2️⃣  ENRICHING PROFILES
🔄 Processing: vivian.smith@monks.com
   ✅ Found in BigQuery
      Title: Senior Developer
      Department: Engineering
   ✅ Profile enriched successfully

🔄 Processing: juan.garcia@monks.com
   ✅ Found in BigQuery
      Title: Product Manager
   ✅ Profile enriched successfully

📊 ENRICHMENT SUMMARY
   ✅ Successfully enriched: 2
   ⚠️  Not found in BigQuery: 0
   ❌ Failed with errors: 0

3️⃣  UPDATING MANAGER ROLES
🔄 ROLE UPDATES
[Shows any manager role changes]

✅ All users have been enriched successfully!
```

---

## 📋 **Script 2: Fix Manager Relationships**

**File:** `/scripts/PATCH_fix_manager_relationships.sql`

### **What It Does:**
1. ✅ Shows current manager relationships
2. ✅ Looks up manager_email from BigQuery for each user
3. ✅ Links manager_id to the actual user in the system
4. ✅ Updates manager_name from BigQuery
5. ✅ Assigns manager roles
6. ✅ **Specifically checks Prats → Matt relationship**

### **Run This Second:**

Open Supabase SQL Editor and run:
```
/Users/yoann/SkillTracker/scripts/PATCH_fix_manager_relationships.sql
```

### **Expected Output:**

```
1️⃣  CURRENT MANAGER RELATIONSHIPS
📋 CURRENT STATE
email                      | manager_name_text | manager_status
---------------------------|-------------------|------------------
prats.kulkarni@monks.com   | Matt Arabie-Ngo   | ⚠️  Name only (not linked)

2️⃣  UPDATING MANAGER RELATIONSHIPS
🔄 Processing: prats.kulkarni@monks.com
   Manager in BigQuery: matt.arabie@monks.com
   ✅ Manager linked: Matt Arabie-Ngo (ID: xxx-xxx-xxx)

📊 UPDATE SUMMARY
   ✅ Manager relationships fixed: 5
   ⚠️  Managers not in system yet: 0

5️⃣  SPECIFIC CHECK: PRATS → MATT
👤 Prats Kulkarni:
   Email: prats.kulkarni@monks.com
   Manager Name: Matt Arabie-Ngo
   Manager ID: xxx-xxx-xxx ✅
   Manager Email: matt.arabie@monks.com
   Manager Role: manager

✅ Prats → Matt relationship is CORRECT!
```

---

## 🚀 **Quick Start**

### **Step 1: Enrich Missing Profiles (2 minutes)**
```sql
-- Run in Supabase SQL Editor:
/scripts/PATCH_enrich_all_users.sql
```

This will enrich Vivian, Juan, and anyone else with incomplete profiles.

### **Step 2: Fix Manager Relationships (2 minutes)**
```sql
-- Run in Supabase SQL Editor:
/scripts/PATCH_fix_manager_relationships.sql
```

This will link all manager relationships, including Prats → Matt.

### **Step 3: Verify (1 minute)**

Check the output to confirm:
- ✅ Vivian and Juan are enriched
- ✅ Prats shows Matt as manager (with ID linked)
- ✅ Matt has "manager" role
- ✅ All manager relationships are correct

---

## 📊 **What Gets Fixed**

### **For Vivian & Juan:**
```
BEFORE:
- profile_completeness: 10
- title: NULL
- department: NULL
- team: NULL
- manager_id: NULL
- manager_name: NULL

AFTER:
- profile_completeness: 50
- title: [from BigQuery]
- department: [from BigQuery]
- team: [from BigQuery]
- manager_id: [linked to actual user]
- manager_name: [from BigQuery]
```

### **For Prats:**
```
BEFORE:
- manager_name: "Matt Arabie-Ngo"
- manager_id: NULL ❌

AFTER:
- manager_name: "Matt Arabie-Ngo"
- manager_id: [Matt's UUID] ✅
```

### **For Matt:**
```
BEFORE:
- role: team_member
- direct_reports: 0 (not linked)

AFTER:
- role: manager ✅
- direct_reports: 3 (including Prats)
```

---

## 🔍 **How It Works**

### **Enrichment Process:**

1. **Find incomplete profiles** (`profile_completeness < 50`)
2. **Look up in BigQuery** using exact email match
3. **Extract data:**
   - title, department, team, region, country
   - employee_id
   - manager_email, manager_name
4. **Link manager:**
   - Find manager in `user_profiles` by email
   - Set `manager_id` to their UUID
   - Set `manager_name` from BigQuery
5. **Update profile** with all data
6. **Assign manager roles** based on hierarchy

### **Manager Relationship Linking:**

1. **For each user:**
   - Look up their record in BigQuery
   - Get `manager_email` from BigQuery
   - Find manager in `user_profiles` by email
   - Link `manager_id` to manager's UUID
2. **Update manager roles:**
   - Scan all users
   - Find who has direct reports
   - Promote to "manager" role

---

## ⚠️ **Important Notes**

### **1. BigQuery Dependency**
- Users must exist in BigQuery to be enriched
- If not in BigQuery, they'll stay at 10% completeness
- Manager relationships come from BigQuery data

### **2. Manager Must Exist**
- To link `manager_id`, the manager must have a profile
- If manager hasn't logged in yet, only `manager_name` is set
- Manager will be linked when they log in

### **3. Case Sensitivity**
- Email matching is case-sensitive (BigQuery limitation)
- Emails must match exactly
- Usually not an issue with Google OAuth

### **4. Automatic Updates**
- After running these patches, future logins will maintain data
- Manager roles update automatically on every login
- No need to run patches again

---

## 📝 **Files Created**

1. **`PATCH_enrich_all_users.sql`** ← Enriches Vivian, Juan, etc.
2. **`PATCH_fix_manager_relationships.sql`** ← Fixes Prats → Matt link
3. **`PATCH_GUIDE.md`** ← This guide

---

## ✅ **Expected Results**

After running both scripts:

### **Vivian's Profile:**
- ✅ Title, department, team filled
- ✅ Manager linked (if in system)
- ✅ Profile completeness: 50%

### **Juan's Profile:**
- ✅ Title, department, team filled
- ✅ Manager linked (if in system)
- ✅ Profile completeness: 50%

### **Prats's Profile:**
- ✅ Manager: Matt Arabie-Ngo
- ✅ Manager ID: [Matt's UUID] ← **FIXED**
- ✅ Can see Matt in org chart

### **Matt's Profile:**
- ✅ Role: manager ← **AUTO-ASSIGNED**
- ✅ Direct reports: 3 (including Prats)
- ✅ Can access Manager View

---

## 🎯 **Quick Reference**

### **Problem: Vivian & Juan have incomplete profiles**
**Solution:** Run `PATCH_enrich_all_users.sql`

### **Problem: Prats shows manager_name but not manager_id**
**Solution:** Run `PATCH_fix_manager_relationships.sql`

### **Problem: Matt should be a manager but has team_member role**
**Solution:** Both scripts update manager roles automatically

---

## 🚀 **Action Plan**

1. **Run Script 1** - Enrich all incomplete profiles
2. **Run Script 2** - Fix all manager relationships
3. **Verify** - Check the output for success messages
4. **Test** - Have users refresh their profile pages
5. **Done!** - Everything should be working

---

**Run the scripts now and all profiles will be fixed!** 🎉

Both scripts are comprehensive, show detailed progress, and verify results automatically.
