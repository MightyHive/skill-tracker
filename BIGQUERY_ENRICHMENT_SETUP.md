# BigQuery User Profile Enrichment - Setup Guide

## 📋 Overview

This guide walks you through setting up automatic user profile enrichment from BigQuery when users sign up with @monks.com emails.

**BigQuery Source:** `skill-tracker-app-484003.skill_tracker.user_profile_workday`

---

## 🎯 What This Does

When a user signs up with a @monks.com email:
1. ✅ Trigger fires on `auth.users` INSERT
2. ✅ Looks up employee data in BigQuery
3. ✅ Enriches `user_profiles` with: title, department, team, region, country, manager
4. ✅ Falls back to basic profile if BigQuery lookup fails (prevents login failure)

---

## 📊 BigQuery Schema

Your BigQuery table has these fields:

| Field | Type | Description |
|-------|------|-------------|
| `employee_id` | STRING | Employee ID |
| `email` | STRING | Employee email |
| `title` | STRING | Job title |
| `department` | STRING | Department |
| `team` | STRING | Team name |
| `manager_name` | STRING | Manager's name |
| `manager_email` | STRING | Manager's email |
| `region` | STRING | Region (NAMER, EMEA, etc.) |
| `country` | STRING | Country |

---

## 🚀 Setup Steps

### Step 1: Configure BigQuery Credentials in Supabase

1. **Get your BigQuery Service Account JSON**
   - Go to Google Cloud Console
   - Navigate to IAM & Admin > Service Accounts
   - Create or select a service account
   - Create a JSON key
   - Download the JSON file

2. **Add credentials to Supabase**
   - Go to Supabase Dashboard: https://supabase.com/dashboard
   - Select your project
   - Navigate to: **Database > Wrappers**
   - Click **Enable Wrappers** (if not already enabled)
   - Find **BigQuery** wrapper
   - Click **Connect**
   - Paste your service account JSON
   - Save

### Step 2: Run the Migration

```bash
# Option 1: Via Supabase SQL Editor (Recommended)
# 1. Open Supabase Dashboard > SQL Editor
# 2. Copy contents of migrations/008_bigquery_user_enrichment.sql
# 3. Paste and click "Run"

# Option 2: Via psql (if you have direct access)
psql $DATABASE_URL -f migrations/008_bigquery_user_enrichment.sql
```

### Step 3: Verify BigQuery Connection

Run this query in Supabase SQL Editor:

```sql
-- Test connection
SELECT COUNT(*) as total_employees 
FROM public.remote_employee_data;

-- View sample data
SELECT email, title, department, team, region, country 
FROM public.remote_employee_data 
LIMIT 5;
```

**Expected Result:** You should see employee count and sample data.

### Step 4: Verify Trigger is Active

```sql
-- Check trigger exists
SELECT 
  trigger_name, 
  event_manipulation, 
  event_object_table, 
  action_statement
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';
```

**Expected Result:** One row showing the trigger on `auth.users`.

---

## 🧪 Testing the Flow

### Test 1: Create a Test User

1. **Go to Supabase Dashboard**
   - Navigate to: **Authentication > Users**
   - Click **Add User**
   - Enter:
     - Email: `test.user@monks.com` (use an email that exists in BigQuery)
     - Password: `TestPassword123!`
     - Auto Confirm: ✅ Yes
   - Click **Create User**

2. **Check user_profiles table**

```sql
-- View the newly created profile
SELECT 
  id,
  email,
  name,
  title,
  department,
  team,
  region,
  country,
  employee_id,
  manager_id,
  profile_completeness
FROM user_profiles
WHERE email = 'test.user@monks.com';
```

**Expected Result:**
- Profile exists with enriched data from BigQuery
- `profile_completeness` = 50 (enriched)
- All fields populated (title, department, team, etc.)

### Test 2: Test Fallback (User Not in BigQuery)

1. **Create user with non-existent email**
   - Email: `nonexistent.user@monks.com`
   - Password: `TestPassword123!`

2. **Check profile**

```sql
SELECT 
  id,
  email,
  name,
  profile_completeness
FROM user_profiles
WHERE email = 'nonexistent.user@monks.com';
```

**Expected Result:**
- Profile exists (fallback worked)
- `profile_completeness` = 10 (basic profile)
- Only email and name populated

### Test 3: Test Non-Monks Email

1. **Create user with non-monks email**
   - Email: `external.user@gmail.com`
   - Password: `TestPassword123!`

2. **Check profile**

```sql
SELECT * FROM user_profiles WHERE email = 'external.user@gmail.com';
```

**Expected Result:**
- Profile exists
- Basic profile only (no BigQuery lookup attempted)

---

## 🔍 Monitoring & Debugging

### View Trigger Logs

Check Supabase logs for trigger execution:

```sql
-- Enable logging (if not already enabled)
ALTER TABLE user_profiles SET (log_statement = 'all');

-- View recent logs in Supabase Dashboard
-- Navigate to: Logs > Postgres Logs
-- Filter by: "Enrich Profile"
```

### Common Log Messages

- `✅ Found employee data in BigQuery for {email}` - Success
- `⚠️ Employee not found in BigQuery, creating basic profile` - Fallback
- `❌ BigQuery lookup failed: {error}` - Error (fallback triggered)

### Troubleshooting

#### Issue: "relation 'remote_employee_data' does not exist"
**Solution:** BigQuery wrapper not configured. Go to Supabase Dashboard > Database > Wrappers and configure BigQuery.

#### Issue: "permission denied for foreign table remote_employee_data"
**Solution:** Run this grant:
```sql
GRANT SELECT ON public.remote_employee_data TO postgres, authenticated, service_role;
```

#### Issue: "BigQuery lookup failed: timeout"
**Solution:** BigQuery query is slow. Check your BigQuery table has an index on `email` field.

#### Issue: Profile not created at all
**Solution:** Check trigger exists:
```sql
SELECT * FROM information_schema.triggers WHERE trigger_name = 'on_auth_user_created';
```

---

## 📊 Expected Behavior

### Scenario 1: @monks.com email EXISTS in BigQuery
```
User signs up → Trigger fires → BigQuery lookup → ✅ Found
→ Profile created with full data (completeness: 50)
```

### Scenario 2: @monks.com email NOT in BigQuery
```
User signs up → Trigger fires → BigQuery lookup → ❌ Not found
→ Fallback: Basic profile created (completeness: 10)
```

### Scenario 3: BigQuery connection fails
```
User signs up → Trigger fires → BigQuery lookup → ❌ Error
→ Fallback: Basic profile created (completeness: 10)
→ Login succeeds (no failure)
```

### Scenario 4: Non-monks email
```
User signs up → Trigger fires → Skip BigQuery lookup
→ Basic profile created (completeness: 10)
```

---

## 🔄 Manager Linking

The enrichment function automatically links managers:

1. When a user signs up, it looks up their `manager_email` in BigQuery
2. If the manager already has a profile, it links them via `manager_id`
3. If the manager doesn't exist yet, `manager_id` is NULL
4. When the manager signs up later, existing reports are NOT auto-linked
5. You may need to run a periodic job to link orphaned reports

### Manual Manager Linking Query

```sql
-- Link users to their managers after both have signed up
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

## 📋 Post-Setup Checklist

- [ ] BigQuery credentials configured in Supabase Dashboard
- [ ] Migration 008 executed successfully
- [ ] BigQuery connection tested (`SELECT COUNT(*)` works)
- [ ] Trigger verified (`on_auth_user_created` exists)
- [ ] Test user created and profile enriched
- [ ] Fallback tested (non-existent user)
- [ ] Logs checked for any errors

---

## 🎯 Next Steps

1. **Test with real users**: Have a few team members sign up
2. **Monitor logs**: Check Supabase logs for any errors
3. **Update existing users**: Run a script to enrich existing profiles
4. **Set up periodic sync**: Create a cron job to refresh data from BigQuery

---

## 📚 Related Files

- **Migration**: `migrations/008_bigquery_user_enrichment.sql`
- **Setup Guide**: `BIGQUERY_ENRICHMENT_SETUP.md` (this file)
- **Test Script**: `scripts/test-bigquery-enrichment.ts`
- **Schema**: `schema.sql`

---

## 🆘 Support

If you encounter issues:
1. Check Supabase logs: Dashboard > Logs > Postgres Logs
2. Verify BigQuery connection: `SELECT COUNT(*) FROM remote_employee_data;`
3. Check trigger exists: `SELECT * FROM information_schema.triggers;`
4. Review this guide's troubleshooting section

---

**Ready to test?** Create a test user in Supabase Auth dashboard with a @monks.com email! 🚀
