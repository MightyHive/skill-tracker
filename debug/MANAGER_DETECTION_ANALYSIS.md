# 🔍 Manager Detection Issue Analysis - Brianna's Case

## 📋 Issue Summary

**Problem:** Brianna logged in for the first time and couldn't see herself as a manager, even though Geoff is listed as one of her direct reports in the database.

**Expected Behavior:** When a user has direct reports (manager_id pointing to them), they should automatically be assigned the "manager" role.

**Actual Behavior:** Brianna's role remained "team_member" despite having Geoff as a direct report.

---

## 🔎 Root Cause Analysis

Based on the codebase review, here are the **potential issues**:

### 1. **Manager Detection Happens in Two Places**

The system has TWO different mechanisms for detecting if a user is a manager:

#### A. **Database Role (Persistent)**
- Stored in `user_profiles.role` column
- Updated by `update_all_manager_roles()` function
- Should run automatically on login via `enrich_profile_on_login()`

#### B. **Session-Level Detection (Runtime)**
- Calculated in `lib/supabase-server.ts` at lines 136-150
- Queries for direct reports on EVERY session check
- Sets `is_manager` flag in the session object

**CRITICAL FINDING:** These two mechanisms can get out of sync!

### 2. **Timing Issue on First Login**

When Brianna logged in for the first time, here's what should have happened:

```
1. Google OAuth creates auth.users record
2. Trigger fires: enrich_user_profile()
3. Profile created from BigQuery data
4. update_all_manager_roles() called
5. Brianna's role updated to "manager"
6. Session created with is_manager = true
```

**Potential failure points:**

- ❌ BigQuery lookup might have failed
- ❌ `update_all_manager_roles()` might not have been called
- ❌ Geoff's profile might not have existed yet (chicken-and-egg problem)
- ❌ Timing: Geoff's `manager_id` might have been set AFTER Brianna's login

### 3. **The Chicken-and-Egg Problem**

**Scenario:**
1. Brianna logs in first → Profile created
2. At this point, Geoff hasn't logged in yet → No profile exists
3. `update_all_manager_roles()` runs → Brianna has 0 reports → Stays "team_member"
4. Later, Geoff logs in → Profile created with `manager_id = Brianna's ID`
5. Brianna's role is NOT updated until she logs in again

**This is the most likely cause!**

---

## 🐛 Identified Issues

### Issue #1: No Automatic Role Update When New Reports Are Added

**Problem:** When Geoff's profile is created with Brianna as his manager, Brianna's role is NOT automatically updated.

**Location:** `migrations/012_auto_manager_role_assignment.sql`

**Current Behavior:**
- `update_all_manager_roles()` only runs during:
  - User login (via `enrich_profile_on_login()`)
  - New user signup (via `enrich_user_profile()` trigger)

**Missing:** No trigger when a user's `manager_id` is updated!

### Issue #2: Session Detection vs Database Role Mismatch

**Problem:** The session-level `is_manager` flag is calculated independently from the database role.

**Location:** `lib/supabase-server.ts` lines 136-150

**Current Code:**
```typescript
// Check if user has reports
const { data: reports } = await supabase
    .from("user_profiles")
    .select("id")
    .eq("manager_id", user.id)
    .limit(1);

return {
    user: {
        // ...
        role: profile.role as UserRole,  // From database
        is_manager: Boolean(reports?.length && reports.length > 0)  // Calculated
    } as User,
    // ...
};
```

**Issue:** `is_manager` is calculated on-the-fly, but `role` comes from the database. These can be different!

### Issue #3: No Logging for Manager Role Updates

**Problem:** When `update_all_manager_roles()` runs, there's no audit trail to see what happened.

**Impact:** Hard to debug why Brianna wasn't promoted to manager.

---

## ✅ Recommended Fixes

### Fix #1: Add Trigger for manager_id Updates

Create a trigger that runs `update_all_manager_roles()` whenever a user's `manager_id` is updated:

```sql
CREATE OR REPLACE FUNCTION update_manager_roles_on_hierarchy_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Only run if manager_id actually changed
    IF (TG_OP = 'UPDATE' AND OLD.manager_id IS DISTINCT FROM NEW.manager_id) 
       OR (TG_OP = 'INSERT' AND NEW.manager_id IS NOT NULL) THEN
        
        RAISE NOTICE '[Manager Role Update] Hierarchy changed for %, updating all manager roles', NEW.email;
        PERFORM update_all_manager_roles();
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_update_manager_roles_on_hierarchy_change
AFTER INSERT OR UPDATE OF manager_id ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION update_manager_roles_on_hierarchy_change();
```

### Fix #2: Align Session Detection with Database Role

**Option A (Recommended):** Use the database role as the source of truth:

```typescript
// In lib/supabase-server.ts
return {
    user: {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        image: profile.image,
        role: profile.role as UserRole,
        is_manager: profile.role === 'manager' || profile.role === 'admin'  // Use DB role
    } as User,
    isImpersonating: false
};
```

**Option B:** Keep both but add validation:

```typescript
// Check if user has reports
const { data: reports } = await supabase
    .from("user_profiles")
    .select("id")
    .eq("manager_id", user.id)
    .limit(1);

const hasReports = Boolean(reports?.length && reports.length > 0);
const isManagerRole = profile.role === 'manager' || profile.role === 'admin';

// Log mismatch for debugging
if (hasReports !== isManagerRole && profile.role !== 'admin') {
    console.warn(`[Manager Detection] Mismatch for ${profile.email}: hasReports=${hasReports}, role=${profile.role}`);
}

return {
    user: {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        image: profile.image,
        role: profile.role as UserRole,
        is_manager: hasReports  // Use calculated value for now
    } as User,
    isImpersonating: false
};
```

### Fix #3: Add Audit Logging

Modify `update_all_manager_roles()` to log changes to the audit_events table:

```sql
-- Inside update_all_manager_roles() function
-- After UPDATE statement, add:

-- Log all role changes to audit
INSERT INTO audit_events (event_type, user_id, metadata)
SELECT 
    'manager_role_updated',
    up.id,
    jsonb_build_object(
        'old_role', ru.old_role,
        'new_role', up.role,
        'direct_reports_count', ru.report_count,
        'timestamp', NOW()
    )
FROM role_updates ru
WHERE up.id = ru.id;
```

### Fix #4: Manual Fix for Brianna

**Immediate action:** Run this SQL to fix Brianna's role right now:

```sql
-- Update Brianna's role based on current hierarchy
UPDATE user_profiles
SET role = 'manager', updated_at = NOW()
WHERE id IN (
    SELECT up.id
    FROM user_profiles up
    WHERE (up.name ILIKE '%brianna%' OR up.email ILIKE '%brianna%')
      AND up.role = 'team_member'
      AND EXISTS (
          SELECT 1 FROM user_profiles reports 
          WHERE reports.manager_id = up.id
      )
);
```

---

## 🧪 Testing Plan

### Step 1: Run Diagnostic Script
```bash
# Run in Supabase SQL Editor
/Users/yoann/SkillTracker/debug/COMPREHENSIVE_MANAGER_CHECK.sql
```

This will show:
- Brianna's current profile
- Geoff's manager assignment
- Whether the relationship is correct
- What Brianna's role SHOULD be

### Step 2: Run Test Script
```bash
# Run in Supabase SQL Editor
/Users/yoann/SkillTracker/debug/TEST_MANAGER_DETECTION.sql
```

This will:
- Test the `update_all_manager_roles()` function
- Fix any role mismatches
- Verify the system is working

### Step 3: Test Login Flow
1. Have Brianna log out and log back in
2. Check if her role is now "manager"
3. Verify she can see "Manager View" in the UI

### Step 4: Test New User Flow
1. Create a test user with Brianna as their manager
2. Have the test user log in
3. Verify Brianna's role stays "manager"

---

## 📊 Prevention Strategy

### Immediate Actions (Today)
1. ✅ Run diagnostic script to understand current state
2. ✅ Run test script to fix any existing issues
3. ✅ Implement Fix #1 (trigger on manager_id changes)
4. ✅ Implement Fix #3 (audit logging)

### Short-term (This Week)
1. ✅ Implement Fix #2 (align session detection with DB role)
2. ✅ Add monitoring for role mismatches
3. ✅ Document the manager detection flow

### Long-term (Next Sprint)
1. Add automated tests for manager role assignment
2. Add UI indicator when role is being updated
3. Add admin dashboard to view role assignment history

---

## 🎯 Success Criteria

The issue is considered **RESOLVED** when:

1. ✅ Brianna's role is "manager" in the database
2. ✅ Brianna can see herself as a manager in the UI
3. ✅ When a new user is added with Brianna as manager, her role stays "manager"
4. ✅ When Geoff's manager is changed, the affected managers' roles update automatically
5. ✅ All role changes are logged in audit_events table
6. ✅ No more role mismatches between database and session

---

## 📝 Files to Review

1. **Database Functions:**
   - `/migrations/012_auto_manager_role_assignment.sql` - Manager role assignment logic
   - `/migrations/009_login_enrichment.sql` - Login enrichment function

2. **Session Management:**
   - `/lib/supabase-server.ts` - Session creation and manager detection

3. **Diagnostic Tools:**
   - `/debug/COMPREHENSIVE_MANAGER_CHECK.sql` - Full diagnostic
   - `/debug/TEST_MANAGER_DETECTION.sql` - System test

4. **Documentation:**
   - `/AUTO_MANAGER_ROLE_ASSIGNMENT.md` - How the system should work

---

## 🚨 Critical Questions to Answer

1. **When did Geoff log in?** Before or after Brianna?
2. **What does BigQuery show?** Is Brianna listed as Geoff's manager in the source data?
3. **Did the enrichment function run?** Check Supabase logs for NOTICE messages
4. **Is there an audit trail?** Check audit_events table for Brianna's login

---

**Next Step:** Run the diagnostic script to get concrete answers! 🔍
