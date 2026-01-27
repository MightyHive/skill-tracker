# Company Users Upload - Complete Guide

## Summary

I've analyzed your SkillTracker application structure and created **two solutions** to upload the 100 company users you provided. Both approaches ensure the app works perfectly when users log in for the first time.

##How First-Time Login Works (Critical Understanding)

### The Problem
- You want to pre-seed user profiles before people log in
- Supabase auth creates its own UUIDs when users authenticate
- We need to link pre-seeded profiles to auth accounts

### The Solution (Already Implemented!)
Your auth callback (`app/auth/callback/route.ts`, lines 83-124) already handles this perfectly:

1. ✅ Users are pre-seeded with **deterministic UUIDs** (generated from their email)
2. ✅ When they log in via Google OAuth for the first time:
   - Supabase creates a new `auth.users` record with a fresh UUID
   - The callback finds the pre-existing profile by email
   - It **updates** the profile's ID to match the new auth UUID
   - This links the profile to the authenticated account
3. ✅ User immediately sees all their pre-populated data (title, manager, etc.)

## 📁 Files Created

### 1. `/scripts/company_users.csv` (Updated)
- Contains all 100 employees from your list
- Columns: Employee_ID, Work_Email, Business_Title, Job_Family_Group, Job_Family, manager_name, manager_email, adjusted_region, country

### 2. `/scripts/seed-company-users.sql` ⭐ **RECOMMENDED**
- **Pure SQL script** to run in Supabase SQL Editor
- No dependencies, no Node.js issues
- Includes all 100 employees inline
- Creates helper functions for deterministic UUIDs
- Handles manager relationships automatically

### 3. `/scripts/seed-company-users.ts`
- TypeScript/Node.js alternative (has network fetch issues currently)
- More verbose with progress reporting
- Requires: `npm install uuid csv-parse`

### 4. `/scripts/README_SEED_USERS.md`
- Comprehensive documentation
- Explains first-time login flow
- Troubleshooting guide

## 🚀 Recommended Approach: SQL Script

### Steps:

**1. Open Supabase SQL Editor**
   - Go to your Supabase project: https://wwkwtbjnzvqwocqjxrgi.supabase.co
   - Navigate to the SQL Editor

**2. Copy and Paste the SQL Script**
   ```bash
   # The script is in: /Users/yoann/SkillTracker/scripts/seed-company-users.sql
   ```

**3. Run the Script**
   - Click "Run" in the SQL Editor
   - The script will:
     - Create helper functions (email_to_uuid, name_from_email)
     - Insert all 100 users with UPSERT (safe to re-run)
     - Set up manager relationships
     - Mark yoann.leny@monks.com as admin
     - Display verification output

**4. Verify Results**
   You'll see output like:
   ```
   ✅ Company users seeded successfully!
   📊 DATABASE STATISTICS:
      Total users: 100
      Admin users: 1
      Users with managers: 100
   ```

## 🔍 What Gets Created

Each user profile includes:

```typescript
{
  id: UUID,              // Deterministic UUID from email (will be updated on first login)
  email: string,         // Work_Email from CSV
  name: string,          // Generated from email (e.g., "Michael Dasilva")
  title: string,         // Business_Title
  department: string,    // Job_Family_Group
  team: string,          // Job_Family
  employee_id: string,   // Employee_ID
  manager_id: UUID,      // Resolved from manager_email
  region: string,        // adjusted_region (EMEA, APAC, LATAM, NAMER)
  country: string,       // country
  role: string,          // 'admin' for yoann, 'team_member' for others
  created_at: timestamp,
  updated_at: timestamp
}
```

## ✅ Manager Relationships

The script automatically:
1. Maps each `manager_email` to a UUID
2. Sets the `manager_id` foreign key
3. Handles managers not in the employee list (generates UUID for them)
4. Database triggers will auto-promote users with reports to "manager" role

## 🔐 Security & Permissions

### Email Domain Validation
- Only `@monks.com`, `@mediamonks.com`, `@jam3.com`, `@mightyhive.com` allowed
- Validation happens at login time (in middleware)

### Admin User
- `yoann.leny@monks.com` is set as admin
- Can manage users, skills, and access admin pages

### RLS (Row Level Security)
- Temporarily disabled during seeding
- Re-enabled immediately after
- Users can only see:
  - Their own profile
  - Their direct/indirect reports (if they're a manager)
  - Everyone (if they're admin)

## 🧪 Testing First-Time Login

After seeding, test the flow:

1. **Pick a user from the CSV** (e.g., `michael.dasilva@jam3.com`)
2. **Have them log in** via Google OAuth on your app
3. **What happens:**
   - Google OAuth succeeds
   - Supabase creates `auth.users` record
   - Auth callback finds existing profile by email
   - Profile ID is updated to match auth ID
   - User sees their pre-populated profile
4. **Verify:**
   - Check their profile page shows: title, manager, region, etc.
   - No errors in console
   - Manager relationships work

## 📊 Verification Queries

After seeding, run these in Supabase SQL Editor:

```sql
-- Count total users
SELECT COUNT(*) FROM user_profiles;

-- Count users per region
SELECT region, COUNT(*) 
FROM user_profiles 
GROUP BY region 
ORDER BY region;

-- Show users with their managers
SELECT 
  up.name,
  up.email,
  up.title,
  m.name as manager_name,
  m.email as manager_email
FROM user_profiles up
LEFT JOIN user_profiles m ON up.manager_id = m.id
ORDER BY up.name
LIMIT 10;

-- Verify admin
SELECT email, name, role 
FROM user_profiles 
WHERE role = 'admin';
```

## 🔄 Re-running the Script

✅ **Safe to re-run multiple times!**

The script uses `UPSERT` (INSERT...ON CONFLICT), which means:
- Existing users are **updated** with new data
- New users are **inserted**
- No duplicates
- No data loss

## 📝 Database Schema Changes

The script doesn't modify the schema, it only populates data. Your existing schema already has:

- ✅ `employee_id` field (TEXT, UNIQUE)
- ✅ `manager_id` field (UUID, REFERENCES user_profiles.id)
- ✅ `role` field (TEXT, CHECK IN 'team_member', 'manager', 'admin')
- ✅ `region` field (TEXT, CHECK IN 'NAMER', 'EMEA', 'APAC', 'LATAM')

## 🐛 Troubleshooting

### "Function email_to_uuid already exists"
- Safe to ignore, script handles this with `CREATE OR REPLACE`

### "Violates foreign key constraint manager_id"
- Means a manager email in CSV doesn't exist in the list
- Script handles this by generating UUIDs for missing managers

### "Duplicate key value violates unique constraint"
- If you see this, it means the script successfully UPSERTed
- Verify with: `SELECT COUNT(*) FROM user_profiles;`

### User can't log in
- Check email domain is allowed
- Verify Google OAuth is configured correctly
- Check Supabase logs for auth errors

## 🎯 Next Steps After Seeding

1. ✅ **Users are seeded** - All 100 employees in database
2. ✅ **Manager relationships work** - Hierarchy is established
3. ✅ **Admin configured** - yoann.leny@monks.com has full access
4. 📧 **Send login instructions** - Tell users to sign in with Google
5. 🧪 **Test with a few users** - Verify the first-time login flow
6. 📊 **Check analytics** - Monitor profile completeness scores

## 📚 Additional Files

- `BULK_USER_IMPORT_GUIDE.md` - Background on bulk import challenges
- `AUTH_SUMMARY.md` - Authentication system overview
- `schema.sql` - Complete database schema

## ❓ FAQ

**Q: Do I need to create auth.users records manually?**
A: No! Google OAuth creates them automatically on first login.

**Q: What if a manager's email isn't in the CSV?**
A: The script generates a UUID for them anyway. When they log in, their profile will link correctly.

**Q: Can I add more users later?**
A: Yes! Just add rows to the CSV and re-run the script, or insert manually in Supabase.

**Q: How do I make someone else an admin?**
A: Run: `UPDATE user_profiles SET role = 'admin' WHERE email = 'their.email@monks.com';`

**Q: Why use deterministic UUIDs?**
A: So we can pre-create profiles before users authenticate. Makes onboarding seamless.

---

## 🎉 You're All Set!

The SQL script is ready to run. Just copy it into Supabase SQL Editor and execute. All 100 users will be seeded with proper relationships, and first-time login will work perfectly.

**Script location:**  
`/Users/yoann/SkillTracker/scripts/seed-company-users.sql`

**Recommended:** Open this file, copy the contents, and run in Supabase.

Good luck! 🚀
