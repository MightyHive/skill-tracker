# BigQuery User Profile Enrichment - Quick Reference

## 🚀 Quick Start

### 1. Configure BigQuery (One-time setup)
```
Supabase Dashboard > Database > Wrappers > BigQuery
→ Paste service account JSON
→ Save
```

### 2. Run Migration
```bash
# Copy migrations/008_bigquery_user_enrichment.sql
# Paste into Supabase SQL Editor
# Click "Run"
```

### 3. Test Connection
```sql
SELECT COUNT(*) FROM remote_employee_data;
```

### 4. Create Test User
```
Supabase Dashboard > Authentication > Users > Add User
Email: test.user@monks.com
Password: TestPassword123!
Auto Confirm: ✅
```

### 5. Verify Enrichment
```sql
SELECT email, title, department, team, profile_completeness
FROM user_profiles
WHERE email = 'test.user@monks.com';
```

---

## 📊 BigQuery Schema

```
remote_employee_data (Foreign Table)
├── employee_id    STRING
├── email          STRING
├── title          STRING
├── department     STRING
├── team           STRING
├── manager_name   STRING
├── manager_email  STRING
├── region         STRING
└── country        STRING
```

**Source:** `skill-tracker-app-484003.skill_tracker.user_profile_workday`

---

## 🔄 How It Works

```
User signs up with @monks.com email
         ↓
Trigger: on_auth_user_created fires
         ↓
Function: enrich_user_profile() executes
         ↓
Lookup email in remote_employee_data
         ↓
    ┌────────────┴────────────┐
    ↓                         ↓
  FOUND                    NOT FOUND
    ↓                         ↓
Enrich profile          Create basic profile
(completeness: 50)      (completeness: 10)
    ↓                         ↓
Link to manager         No manager link
    ↓                         ↓
        Login succeeds ✅
```

---

## 🧪 Testing Scenarios

### ✅ Scenario 1: Email exists in BigQuery
```sql
-- Expected result:
profile_completeness = 50
title, department, team, region, country = populated
manager_id = linked (if manager exists)
```

### ⚠️ Scenario 2: Email NOT in BigQuery
```sql
-- Expected result:
profile_completeness = 10
Only email and name populated
Login still succeeds (fallback)
```

### 🔌 Scenario 3: BigQuery connection fails
```sql
-- Expected result:
Fallback to basic profile
Login succeeds (no failure)
Error logged in Supabase logs
```

---

## 🔍 Useful Queries

### Check BigQuery connection
```sql
SELECT COUNT(*) as total_employees 
FROM remote_employee_data;
```

### View sample BigQuery data
```sql
SELECT email, title, department, team, region 
FROM remote_employee_data 
LIMIT 5;
```

### Check trigger exists
```sql
SELECT trigger_name, event_manipulation, event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';
```

### View enriched profiles
```sql
SELECT email, title, department, team, profile_completeness
FROM user_profiles
WHERE profile_completeness >= 50
ORDER BY created_at DESC;
```

### View basic profiles (not enriched)
```sql
SELECT email, name, profile_completeness
FROM user_profiles
WHERE profile_completeness < 50
ORDER BY created_at DESC;
```

### Find users without managers
```sql
SELECT email, title, team
FROM user_profiles
WHERE manager_id IS NULL
  AND email LIKE '%@monks.com';
```

### Link orphaned reports to managers
```sql
UPDATE user_profiles up
SET manager_id = (
  SELECT m.id 
  FROM user_profiles m
  JOIN remote_employee_data red ON LOWER(m.email) = LOWER(red.email)
  WHERE LOWER(red.manager_email) = LOWER(up.email)
  LIMIT 1
)
WHERE manager_id IS NULL
  AND EXISTS (
    SELECT 1 FROM remote_employee_data red 
    WHERE LOWER(red.email) = LOWER(up.email) 
    AND red.manager_email IS NOT NULL
  );
```

---

## 🐛 Troubleshooting

### Error: "relation 'remote_employee_data' does not exist"
**Fix:** Configure BigQuery wrapper in Supabase Dashboard

### Error: "permission denied for foreign table"
```sql
GRANT SELECT ON remote_employee_data TO authenticated, service_role;
```

### Error: "BigQuery timeout"
**Fix:** Add index on `email` column in BigQuery table

### Profile not created
**Check:** Verify trigger exists
```sql
SELECT * FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';
```

---

## 📋 Files

| File | Purpose |
|------|---------|
| `migrations/008_bigquery_user_enrichment.sql` | Main migration script |
| `BIGQUERY_ENRICHMENT_SETUP.md` | Detailed setup guide |
| `BIGQUERY_QUICK_REFERENCE.md` | This file |
| `scripts/test-bigquery-enrichment.ts` | Test script |

---

## 🎯 Key Points

- ✅ **Automatic**: Enrichment happens on signup
- ✅ **Fallback**: Basic profile created if BigQuery fails
- ✅ **No login failure**: Users can always log in
- ✅ **Manager linking**: Automatic when both users exist
- ✅ **Domain filtering**: Only @monks.com, @mediamonks.com, @jam3.com, @mightyhive.com

---

## 📞 Quick Commands

```bash
# Test BigQuery connection
npx tsx scripts/test-bigquery-enrichment.ts

# View migration
cat migrations/008_bigquery_user_enrichment.sql

# Check Supabase logs
# Dashboard > Logs > Postgres Logs > Filter: "Enrich Profile"
```

---

**Need help?** See `BIGQUERY_ENRICHMENT_SETUP.md` for detailed instructions.
