# BigQuery Migration - Ready to Deploy

## 📋 Current Status

✅ **BigQuery Connection**: Working  
⚠️ **Migration Status**: Ready to run  
✅ **Test Script**: Verified  

---

## 🚀 Deploy Now

### Step 1: Copy the Migration SQL

The migration is ready at: `migrations/008_bigquery_user_enrichment.sql`

**Quick Copy Command:**
```bash
cat migrations/008_bigquery_user_enrichment.sql | pbcopy
```

Or open the file and copy all contents (Cmd+A, Cmd+C)

---

### Step 2: Run in Supabase SQL Editor

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard
   - Select your project: skill-tracker-app-484003

2. **Navigate to SQL Editor**
   - Click: **SQL Editor** in left sidebar
   - Click: **New Query**

3. **Paste and Execute**
   - Paste the migration SQL (Cmd+V)
   - Click: **Run** (or press Cmd+Enter)

4. **Wait for Completion**
   - Should take 5-10 seconds
   - Look for success messages in output

---

### Step 3: Verify Deployment

After running the migration, execute these verification queries:

#### Query 1: Test BigQuery Connection
```sql
SELECT COUNT(*) as total_employees 
FROM public.remote_employee_data;
```
**Expected:** Number > 0 (your employee count)

#### Query 2: View Sample Data
```sql
SELECT 
  email, 
  title, 
  department, 
  team, 
  region, 
  country
FROM public.remote_employee_data 
LIMIT 5;
```
**Expected:** 5 rows of employee data

#### Query 3: Verify Trigger
```sql
SELECT 
  trigger_name, 
  event_manipulation, 
  event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';
```
**Expected:** 1 row showing the trigger

---

### Step 4: Create Test User

1. **Go to Authentication**
   - Supabase Dashboard > Authentication > Users
   - Click **"Add User"**

2. **Enter Test User Details**
   - Email: `<pick-someone-from-bigquery>@monks.com`
   - Password: `TestPassword123!`
   - Auto Confirm User: ✅ **Check this box**
   - Click **"Create User"**

3. **Verify Profile Enrichment**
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
  profile_completeness,
  created_at
FROM user_profiles
WHERE email = '<your-test-email>@monks.com';
```

**Expected Results:**
- ✅ Profile exists
- ✅ `title`, `department`, `team`, `region`, `country` populated
- ✅ `profile_completeness` = 50
- ✅ Created within last minute

---

### Step 5: Check Logs (Optional)

1. **View Postgres Logs**
   - Supabase Dashboard > Logs > Postgres Logs

2. **Filter for enrichment**
   - Search: `"Enrich Profile"`

3. **Look for success messages:**
   - `[Enrich Profile] Processing user: test@monks.com`
   - `[Enrich Profile] ✅ Found employee data in BigQuery`
   - `[Enrich Profile] ✅ Profile enriched successfully`

---

## 🎯 Success Criteria

✅ **Deployment Successful When:**
- [ ] Migration runs without errors
- [ ] BigQuery COUNT query returns employee count
- [ ] Sample data query shows 5 employees
- [ ] Trigger exists (1 row in triggers table)
- [ ] Test user profile enriched (completeness = 50)
- [ ] All fields populated from BigQuery

---

## 🐛 Common Issues

### Issue: "relation 'remote_employee_data' does not exist"
**Cause:** Migration not run yet  
**Fix:** Run the migration in SQL Editor

### Issue: "could not connect to server bigquery_server"
**Cause:** BigQuery credentials not configured  
**Fix:** Dashboard > Database > Wrappers > BigQuery > Configure

### Issue: COUNT returns NULL or 0
**Cause:** Table name or project/dataset mismatch  
**Fix:** Verify BigQuery table name is exactly: `user_profile_workday`

### Issue: Profile not enriched (completeness = 10)
**Cause:** Email not in BigQuery or trigger not fired  
**Fix:** 
1. Check email exists: `SELECT * FROM remote_employee_data WHERE email = 'test@monks.com';`
2. Check logs for errors

---

## 📞 After Deployment

Once deployed successfully:

1. ✅ All new @monks.com signups will be auto-enriched
2. ✅ Existing users will be enriched on next login
3. ✅ Fallback ensures no login failures
4. ✅ Manager linking happens automatically

---

**Ready to deploy?** Copy the migration and paste it into Supabase SQL Editor! 🚀

Let me know when you've run it and I'll help verify everything is working correctly.
