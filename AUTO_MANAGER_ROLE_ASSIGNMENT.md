# 🎯 Automatic Manager Role Assignment

## ✅ **What This Does**

After profile enrichment from BigQuery, the system now **automatically assigns manager roles** based on the organizational hierarchy.

### **How It Works:**

1. **User logs in** → Profile enriched from BigQuery
2. **System scans** all users in the organization
3. **Identifies managers** → Anyone with direct reports
4. **Auto-assigns roles:**
   - Users with reports → `manager` role
   - Users without reports → `team_member` role
   - Admins → Always stay `admin`

---

## 🚀 **Installation**

### **Step 1: Install the Enhanced Functions**

Run this migration in Supabase SQL Editor:

**File:** `/migrations/012_auto_manager_role_assignment.sql`

This creates:
- ✅ `update_all_manager_roles()` - Scans org and assigns roles
- ✅ Enhanced `enrich_profile_on_login()` - Enriches + updates roles
- ✅ Enhanced `enrich_user_profile()` - Trigger with role update

### **Step 2: Test the System**

Run this test script:

**File:** `/scripts/TEST_manager_role_assignment.sql`

This will:
- ✅ Show current organizational hierarchy
- ✅ Run the manager role assignment
- ✅ Show updated roles
- ✅ Verify everything is correct

---

## 📋 **How It Works**

### **Automatic Triggers:**

The manager role assignment runs automatically in these scenarios:

#### **1. On User Login**
```sql
-- When enrich_profile_on_login() runs:
1. Enriches profile from BigQuery
2. Updates manager_id based on BigQuery data
3. Calls update_all_manager_roles()
4. Scans entire org and assigns manager roles
```

#### **2. On New User Signup**
```sql
-- When enrich_user_profile() trigger fires:
1. Creates profile from BigQuery data
2. Sets manager_id
3. Calls update_all_manager_roles()
4. Updates all manager roles
```

#### **3. Manual Execution**
```sql
-- You can run it manually anytime:
SELECT * FROM update_all_manager_roles();
```

---

## 🔧 **The Logic**

### **Role Assignment Rules:**

```sql
IF user.role = 'admin' THEN
    -- Keep as admin (never changes)
    role = 'admin'
    
ELSE IF user has direct_reports > 0 THEN
    -- Promote to manager
    role = 'manager'
    
ELSE
    -- Demote to team_member
    role = 'team_member'
END IF
```

### **What Gets Updated:**

- ✅ **Promoted:** Team members who now have reports → `manager`
- ✅ **Demoted:** Managers who no longer have reports → `team_member`
- ✅ **Preserved:** Admins always stay `admin`
- ✅ **Unchanged:** Roles that are already correct

---

## 📊 **Example Scenario**

### **Before Enrichment:**
```
User: Prats Kulkarni
Role: team_member
Manager: null
Direct Reports: 0
```

### **After Enrichment (from BigQuery):**
```
User: Prats Kulkarni
Role: team_member (still)
Manager: Matt Arabie-Ngo
Direct Reports: 0
```

### **After Manager Role Assignment:**
```
User: Prats Kulkarni
Role: team_member (correct - no reports)

User: Matt Arabie-Ngo
Role: manager (auto-assigned - has Prats as report)
```

---

## 🧪 **Testing**

### **Test Script Output:**

When you run `TEST_manager_role_assignment.sql`, you'll see:

```
📊 CURRENT STATE
- Shows all users with their current role
- Shows direct report count
- Flags mismatches (⚠️)

🔄 ROLE UPDATES
- Shows who got promoted/demoted
- Shows reason for change

📊 AFTER UPDATE
- Shows final state
- Verifies all roles are correct

✅ VERIFICATION SUMMARY
- Total users, admins, managers, team members
- Confirms no team members have reports
- Confirms all managers have reports
```

---

## 🎯 **Benefits**

### **1. Automatic & Accurate**
- No manual role assignment needed
- Always reflects current org structure
- Updates on every login

### **2. Self-Healing**
- If someone's reports change, role updates automatically
- Handles promotions and demotions
- Keeps roles in sync with BigQuery data

### **3. Non-Blocking**
- Runs in background during login
- Doesn't slow down authentication
- Fails gracefully if there's an error

### **4. Audit Trail**
- Function returns all changes made
- Can see who was promoted/demoted
- Transparent and traceable

---

## 📝 **Function Reference**

### **`update_all_manager_roles()`**

**Purpose:** Scans all users and assigns manager roles based on hierarchy

**Returns:**
```sql
TABLE (
    user_id UUID,
    email TEXT,
    old_role TEXT,
    new_role TEXT,
    direct_reports_count INTEGER
)
```

**Usage:**
```sql
-- See all role changes
SELECT * FROM update_all_manager_roles();

-- Just run it (no output)
PERFORM update_all_manager_roles();
```

**Example Output:**
```
email                      | old_role     | new_role | direct_reports_count
---------------------------|--------------|----------|---------------------
matt.arabie@monks.com      | team_member  | manager  | 3
john.doe@monks.com         | manager      | team_member | 0
```

---

## ⚠️ **Important Notes**

### **1. Admin Role is Sacred**
- Admins NEVER get demoted automatically
- Even if they have no reports
- Manual intervention required to change admin role

### **2. Runs on Every Login**
- This ensures roles stay current
- Small performance impact (negligible)
- Scans entire user table each time

### **3. BigQuery Dependency**
- Manager relationships come from BigQuery
- If BigQuery data is stale, roles may be incorrect
- Ensure BigQuery sync is working

### **4. Case Sensitivity**
- Email matching is case-sensitive (BigQuery limitation)
- Emails must match exactly
- Usually not an issue with Google OAuth

---

## 🔄 **Workflow**

### **Complete Login Flow:**

```
1. User logs in with Google OAuth
   ↓
2. Auth callback creates/updates auth.users
   ↓
3. enrich_profile_on_login() called
   ↓
4. Profile enriched from BigQuery
   - title, department, team, region, etc.
   - manager_id set based on manager_email
   ↓
5. update_all_manager_roles() called
   ↓
6. System scans all users
   - Finds users with direct reports
   - Promotes them to manager
   - Demotes managers without reports
   ↓
7. User sees their profile with correct role
   ↓
8. Manager sees "Manager View" if they have reports
```

---

## 🚀 **Next Steps**

### **1. Install (5 minutes)**
```sql
-- Run in Supabase SQL Editor:
/migrations/012_auto_manager_role_assignment.sql
```

### **2. Test (2 minutes)**
```sql
-- Run in Supabase SQL Editor:
/scripts/TEST_manager_role_assignment.sql
```

### **3. Verify (1 minute)**
- Check the test output
- Verify managers have correct role
- Confirm team members without reports

### **4. Deploy**
- Already integrated with existing enrichment functions
- Will work automatically on next login
- No code changes needed in auth callback

---

## ✅ **Summary**

**Problem:** Manager roles were manually assigned and could become stale  
**Solution:** Automatic role assignment based on org hierarchy  
**Trigger:** Runs after every profile enrichment  
**Result:** Roles always reflect current organizational structure  

**Status:** ✅ Ready to install and test

---

## 📞 **Support**

If you encounter issues:

1. **Check BigQuery connection** - Manager relationships come from there
2. **Run test script** - Shows detailed diagnostic info
3. **Check logs** - Function outputs detailed NOTICE messages
4. **Manual fix** - Can always run `update_all_manager_roles()` manually

---

**Install the migration and run the test to see it in action!** 🎉
