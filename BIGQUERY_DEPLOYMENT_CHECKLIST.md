# BigQuery Enrichment - Deployment Checklist

## ✅ Pre-Deployment (Completed)

- [x] BigQuery wrappers enabled in Supabase
- [x] Service account created in Google Cloud
- [x] Service account secret stored in Supabase Vault
- [x] Migration script created: `008_bigquery_user_enrichment.sql`

---

## 🚀 Deployment Steps

### Step 1: Run the Migration

1. **Open Supabase SQL Editor**
   - Go to: https://supabase.com/dashboard
   - Select your project
   - Navigate to: **SQL Editor**

2. **Copy the migration**
   ```bash
   # The migration is ready at:
   migrations/008_bigquery_user_enrichment.sql
   ```

3. **Paste and Execute**
   - Click "New Query"
   - Paste the entire migration script
   - Click **"Run"** or press `Cmd+Enter`

4. **Check for Success**
   - Look for: `✅ Migration 008 completed successfully!`
   - Verify trigger created (query result should show 1 row)

---

### Step 2: Verify BigQuery Connection

Run this query in SQL Editor:

```sql
-- Test connection
SELECT COUNT(*) as total_employees 
FROM public.remote_employee_data;
```

**Expected:** Number of employees in your BigQuery table

If you get an error:
- Check BigQuery wrapper configuration
- Verify service account has permissions
- Check project_id and dataset_id are correct

---

### Step 3: View Sample Data

```sql
-- View sample employees
SELECT 
  email, 
  title, 
  department, 
  team, 
  region, 
  country,
  manager_email
FROM public.remote_employee_data 
LIMIT 5;
```

**Expected:** 5 rows of employee data from BigQuery

---

### Step 4: Verify Trigger

```sql
-- Check trigger exists
SELECT 
  trigger_name, 
  event_manipulation, 
  event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';
```

**Expected:** 1 row showing:
- `trigger_name`: on_auth_user_created
- `event_manipulation`: INSERT
- `event_object_table`: users

---

### Step 5: Run Test Script

```bash
npx tsx scripts/test-bigquery-enrichment.ts
```

**Expected Output:**
```
✅ BigQuery connected successfully
   Total employees in BigQuery: XXX
✅ Trigger configured correctly
✅ Enrichment function: Deployed
```

---

## 🧪 Testing

### Test 1: Create Test User (Exists in BigQuery)

1. **Go to Supabase Dashboard**
   - Navigate to: **Authentication > Users**
   - Click **"Add User"**

2. **Enter Details**
   - Email: `<someone-from-bigquery>@monks.com`
   - Password: `TestPassword123!`
   - Auto Confirm User: ✅ **Yes**
   - Click **"Create User"**

3. **Verify Enrichment**

```sql
SELECT 
  email,
  name,
  title,
  department,
  team,
  region,
  country,
  employee_id,
  manager_id,
  profile_completeness,
  created_at
FROM user_profiles
WHERE email = '<your-test-email>@monks.com';
```

**Expected Results:**
- ✅ Profile exists
- ✅ `title`, `department`, `team`, `region`, `country` populated
- ✅ `employee_id` populated
- ✅ `profile_completeness` = 50
- ✅ `manager_id` populated (if manager exists)

---

### Test 2: Create Test User (NOT in BigQuery)

1. **Create user with fake email**
   - Email: `fake.test.user@monks.com`
   - Password: `TestPassword123!`
   - Auto Confirm: ✅ Yes

2. **Verify Fallback**

```sql
SELECT 
  email,
  name,
  title,
  profile_completeness
FROM user_profiles
WHERE email = 'fake.test.user@monks.com';
```

**Expected Results:**
- ✅ Profile exists (fallback worked!)
- ✅ `title`, `department`, etc. are NULL
- ✅ `profile_completeness` = 10
- ✅ Login would succeed

---

### Test 3: Check Logs

1. **Go to Supabase Dashboard**
   - Navigate to: **Logs > Postgres Logs**

2. **Filter for enrichment logs**
   - Search for: `"Enrich Profile"`

3. **Look for messages like:**
   - `[Enrich Profile] Processing user: test@monks.com`
   - `[Enrich Profile] ✅ Found employee data in BigQuery`
   - `[Enrich Profile] ✅ Profile enriched successfully`

---

## 📋 Post-Deployment Checklist

- [ ] Migration executed successfully
- [ ] BigQuery connection verified (COUNT query works)
- [ ] Sample data visible from BigQuery
- [ ] Trigger exists and is active
- [ ] Test script runs without errors
- [ ] Test user created (exists in BigQuery)
- [ ] Profile enriched with BigQuery data
- [ ] Fallback tested (user not in BigQuery)
- [ ] Logs show enrichment messages

---

## 🐛 Troubleshooting

### Error: "extension 'wrappers' does not exist"
**Fix:** Enable wrappers in Supabase Dashboard > Database > Extensions

### Error: "foreign data wrapper 'bigquery_wrapper' does not exist"
**Fix:** Configure BigQuery wrapper in Dashboard > Database > Wrappers

### Error: "permission denied for foreign table"
```sql
GRANT SELECT ON public.remote_employee_data TO postgres, authenticated, service_role;
```

### Error: "could not connect to BigQuery"
**Fix:** 
- Verify service account JSON is correct
- Check service account has BigQuery Data Viewer role
- Verify project_id and dataset_id are correct

### Profile not enriched (completeness = 10 instead of 50)
**Check:**
1. Does email exist in BigQuery? Run: `SELECT * FROM remote_employee_data WHERE email = 'test@monks.com';`
2. Check logs for error messages
3. Verify trigger fired: Check Postgres logs

---

## 🎯 Success Criteria

✅ **Deployment Successful When:**
1. Migration runs without errors
2. BigQuery connection works (COUNT query returns data)
3. Trigger exists in database
4. Test user profile enriched from BigQuery
5. Fallback works for non-existent users
6. Logs show enrichment messages

---

## 📞 Next Steps After Deployment

1. **Monitor first real signups**
   - Watch logs for enrichment messages
   - Verify profiles are being enriched

2. **Handle existing users** (optional)
   - Create a script to enrich existing profiles
   - Or wait for users to log in again

3. **Set up manager linking**
   - Run periodic job to link orphaned reports
   - See `BIGQUERY_QUICK_REFERENCE.md` for query

4. **Update documentation**
   - Add to onboarding docs
   - Inform team about automatic enrichment

---

**Ready to deploy?** Copy the migration script and paste it into Supabase SQL Editor! 🚀
