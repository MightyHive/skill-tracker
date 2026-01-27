# 🆘 Data Recovery Guide

## What Happened

The migration script (`004_clean_auth_rebuild_FIXED.sql`) dropped and recreated all tables with new UUID-based schema. This means:

❌ **Lost:**
- User profiles (names, titles, teams, departments, regions)
- User skills and proficiency ratings
- User certifications
- Manager relationships
- Custom data

✅ **Still Exists:**
- User accounts in `auth.users` (Supabase Auth)
- Email addresses
- Authentication credentials
- Default skills (can be re-seeded)

---

## Recovery Options

### Option 1: Restore from Supabase Backup (BEST) ⭐

**If you created a backup before migration:**

1. **Go to Supabase Dashboard**
   - Navigate to: **Database → Backups**
   
2. **Find the backup**
   - Look for backup from **before 13:00 today** (before you ran migration)
   
3. **Click "Restore"**
   - This will revert ALL changes
   
4. **After restoring:**
   - Export your data first (see `RECOVERY_RESTORE_BACKUP.sql`)
   - Then re-run migration carefully

**Status:** ⏸️ Waiting for you to check if backup exists

---

### Option 2: Recover Users from auth.users (Partial) 🔄

**Good news:** `auth.users` table was NOT deleted!

**Run this script:** `RECOVERY_FROM_AUTH_USERS.sql`

**What it does:**
```sql
-- Recreates user profiles from auth.users
INSERT INTO user_profiles (id, email, name, image, role)
SELECT id, email, name, image, 'team_member'
FROM auth.users
WHERE email LIKE '%@monks.com';
```

**What you'll recover:**
- ✅ User IDs
- ✅ Email addresses  
- ✅ Names (from Google OAuth)
- ✅ Profile images

**What you'll need to re-enter:**
- ❌ Titles, teams, departments
- ❌ Manager relationships
- ❌ User skills/proficiency
- ❌ Certifications

**How to run:**
1. Open Supabase SQL Editor
2. Copy contents of `RECOVERY_FROM_AUTH_USERS.sql`
3. Paste and execute
4. Manually set admin users

---

### Option 3: Re-seed Skills Catalog 📚

**Run this script:** `RECOVERY_RESEED_SKILLS.sql`

**What it does:**
- Adds 60+ default skills across categories
- Frontend, Backend, Database, Cloud, Design, etc.

**What you'll need to do:**
- Users will need to re-select their skills
- Re-enter proficiency levels
- Re-upload certifications

---

## Step-by-Step Recovery Plan

### Step 1: Check for Backup

```
1. Open Supabase Dashboard
2. Go to: Database → Backups
3. Do you see a backup from before 13:00 today?
```

**If YES:** Follow Option 1 (restore backup)
**If NO:** Continue to Step 2

### Step 2: Recover Users

**Run in Supabase SQL Editor:**

```sql
-- File: RECOVERY_FROM_AUTH_USERS.sql
-- This recreates user profiles from auth.users
```

**Expected output:**
```
INSERT 0 X  (where X = number of users)
```

### Step 3: Set Admin Users

```sql
UPDATE user_profiles 
SET role = 'admin' 
WHERE email = 'yoann.leny@monks.com';
```

### Step 4: Re-seed Skills

**Run in Supabase SQL Editor:**

```sql
-- File: RECOVERY_RESEED_SKILLS.sql
-- This adds 60+ default skills
```

### Step 5: Verify Recovery

```sql
-- Check users
SELECT COUNT(*) FROM user_profiles;

-- Check admins
SELECT email, role FROM user_profiles WHERE role = 'admin';

-- Check skills
SELECT COUNT(*) FROM skill_catalog;
```

### Step 6: Notify Users

Users will need to:
1. Log in to verify their account works
2. Update their profile (title, team, department)
3. Re-select their skills
4. Re-enter proficiency levels
5. Re-upload certifications

---

## What Can't Be Recovered

Without a backup, these are **permanently lost**:

- ❌ User titles, teams, departments
- ❌ Manager-employee relationships
- ❌ User skill selections
- ❌ Proficiency ratings (1-5)
- ❌ "Want to learn" flags
- ❌ Certification files and data
- ❌ Profile completeness scores
- ❌ Last login timestamps

---

## Prevention for Future

### Before Running Migrations:

1. **Always backup first:**
   ```
   Supabase Dashboard → Database → Backups → Create New
   ```

2. **Export data:**
   ```sql
   -- Export all users
   SELECT * FROM user_profiles;
   
   -- Save to CSV or JSON
   ```

3. **Test in development first:**
   - Create a dev project
   - Test migration there
   - Then apply to production

4. **Read migration scripts carefully:**
   - Look for `DROP TABLE` statements
   - Check for `DELETE` or `TRUNCATE`
   - Understand what will be lost

---

## Recovery Scripts Reference

| File | Purpose | What It Recovers |
|------|---------|------------------|
| `RECOVERY_RESTORE_BACKUP.sql` | Instructions for backup restore | Everything (if backup exists) |
| `RECOVERY_FROM_AUTH_USERS.sql` | Recreate profiles from auth | Users, emails, names |
| `RECOVERY_RESEED_SKILLS.sql` | Re-add default skills | 60+ skills across categories |

---

## Next Steps

1. **Check for backup**: Do you have a Supabase backup from before migration?
   - **YES**: Restore it, export data, then re-run migration carefully
   - **NO**: Continue with partial recovery

2. **Run recovery scripts**:
   - `RECOVERY_FROM_AUTH_USERS.sql` (get users back)
   - `RECOVERY_RESEED_SKILLS.sql` (get skills back)

3. **Set admin users**:
   ```sql
   UPDATE user_profiles SET role = 'admin' 
   WHERE email = 'yoann.leny@monks.com';
   ```

4. **Communicate to users**: They'll need to re-enter their data

5. **Learn for next time**: Always backup before destructive migrations!

---

## I Apologize

I should have been clearer about the **destructive nature** of this migration. The migration script did have a safety check, but it only triggered if TEXT IDs were detected.

In the future, I'll:
- ✅ Add bigger warnings about data loss
- ✅ Require manual confirmation steps
- ✅ Provide export scripts BEFORE migration scripts
- ✅ Test migrations more thoroughly

Let's focus on recovering what we can. Do you have a Supabase backup?
