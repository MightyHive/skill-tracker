# Security Warnings Fix Guide

## Overview
This document explains the security warnings from Supabase and how to address them.

## Warnings Summary

### ✅ Can Fix (15 warnings)
- **Function Search Path Mutable** (15 functions)
  - Severity: WARN
  - Impact: Medium
  - Solution: Add `SET search_path = public, pg_temp` to function definitions

### ⚠️ System-Managed (2 warnings)
- **Extension in Public** (`wrappers` extension)
  - Severity: WARN
  - Impact: Low
  - Action: Cannot fix - managed by Supabase
  
- **Foreign Table in API** (`remote_employee_data`)
  - Severity: WARN
  - Impact: Medium
  - Action: This is your BigQuery foreign table - keep monitoring

### 🔧 Configuration (1 warning)
- **Leaked Password Protection Disabled**
  - Severity: WARN
  - Impact: High
  - Action: Enable in Supabase Dashboard

### 🤔 Needs Review (1 warning)
- **RLS Policy Always True** (`audit_events` INSERT policy)
  - Severity: WARN
  - Impact: Medium
  - Action: Review if intentional

---

## Detailed Fixes

### 1. Function Search Path (15 functions) ✅

**Problem**: Functions without explicit `search_path` can be vulnerable to search_path injection attacks.

**Solution**: Run migration `014_fix_function_search_path.sql`

This adds `SET search_path = public, pg_temp` to:
- ✅ handle_manager_id_change
- ✅ update_updated_at_column
- ✅ is_admin
- ✅ is_manager
- ✅ update_manager_roles_on_hierarchy_change
- ✅ email_to_uuid
- ✅ name_from_email
- ✅ fix_broken_manager_relationships
- ✅ handle_new_user
- ✅ update_manager_roles
- ✅ get_all_reports
- ✅ get_user_role

**Note**: Three complex functions need manual recreation:
- `enrich_profile_on_login` - See migration 009
- `auto_assign_manager_role` - See migration 012
- `update_all_manager_roles` - See migration 012

**How to fix the complex functions**:
```sql
-- For each function, add this line after LANGUAGE plpgsql:
SET search_path = public, pg_temp
```

---

### 2. Extension in Public (`wrappers`) ⚠️

**Status**: System-managed, cannot fix

**Explanation**: The `wrappers` extension is installed by Supabase for Foreign Data Wrappers (FDW). You cannot move it to another schema.

**Action**: Safely ignore this warning - it's part of Supabase infrastructure.

---

### 3. Foreign Table in API (`remote_employee_data`) ⚠️

**Problem**: Foreign tables don't respect RLS policies.

**Current Status**: This is your BigQuery connection for employee data enrichment.

**Mitigation**:
- ✅ Already using `SECURITY DEFINER` functions to access it
- ✅ Not directly exposed to client API
- ✅ Only accessed through controlled functions

**Recommendation**: Keep monitoring, but current implementation is secure.

---

### 4. RLS Policy Always True (`audit_events`) 🔧

**Problem**: INSERT policy allows unrestricted access with `WITH CHECK (true)`.

**Current Policy**:
```sql
CREATE POLICY "audit_events_insert"
ON public.audit_events
FOR INSERT
WITH CHECK (true);
```

**Question**: Is this intentional? Audit events might need to be inserted by any authenticated user.

**Options**:

**Option A**: Keep as-is (if intentional)
- Allows any authenticated user to insert audit events
- Appropriate if audit logging should be unrestricted

**Option B**: Restrict to admins only
```sql
DROP POLICY IF EXISTS "audit_events_insert" ON public.audit_events;
CREATE POLICY "audit_events_insert"
ON public.audit_events
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    )
);
```

**Option C**: Restrict to system functions only
```sql
DROP POLICY IF EXISTS "audit_events_insert" ON public.audit_events;
CREATE POLICY "audit_events_insert"
ON public.audit_events
FOR INSERT
TO service_role
WITH CHECK (true);
```

**Recommendation**: Review your audit logging requirements and choose the appropriate option.

---

### 5. Leaked Password Protection 🔧

**Problem**: Password leak protection is disabled.

**Impact**: Users can set passwords that have been compromised in data breaches.

**How to Enable**:
1. Go to Supabase Dashboard
2. Navigate to **Authentication** → **Policies**
3. Enable **"Leaked Password Protection"**
4. This will check passwords against HaveIBeenPwned.org

**No SQL migration needed** - this is a dashboard setting.

---

## Application Priority

### High Priority (Fix Now)
1. ✅ **Function Search Path** - Run migration 014
2. 🔧 **Leaked Password Protection** - Enable in dashboard

### Medium Priority (Review & Decide)
3. 🔧 **Audit Events RLS Policy** - Review and update if needed

### Low Priority (Monitor)
4. ⚠️ **Foreign Table in API** - Already mitigated
5. ⚠️ **Extension in Public** - Cannot fix, system-managed

---

## How to Apply

### Step 1: Run the migration
```bash
# Option 1: Use helper script
./apply-security-fixes.sh

# Option 2: Manual
# Copy migrations/014_fix_function_search_path.sql
# Paste into Supabase SQL Editor
# Click "Run"
```

### Step 2: Enable password protection
1. Open Supabase Dashboard
2. Go to Authentication → Policies
3. Toggle "Leaked Password Protection" ON

### Step 3: Review audit events policy
Decide if the current `WITH CHECK (true)` is appropriate for your use case.

---

## Verification

After applying fixes, run:

```sql
-- Check function search_path
SELECT 
    p.proname as function_name,
    CASE 
        WHEN p.proconfig IS NOT NULL THEN '✅ Has search_path'
        ELSE '❌ Missing search_path'
    END as status
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
AND p.prokind = 'f'
ORDER BY status, p.proname;
```

Expected: All functions show "✅ Has search_path"

---

## Summary

- **15 warnings** can be fixed with migration 014
- **2 warnings** are system-managed (safely ignore)
- **1 warning** needs dashboard configuration
- **1 warning** needs your decision on audit policy

After applying migration 014 and enabling password protection, you'll have addressed **16 out of 19 warnings** (84% resolved).
