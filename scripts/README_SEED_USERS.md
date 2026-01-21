# Company Users Seeding Guide

## Overview

This script seeds your SkillTracker database with company employees from a CSV file. It ensures that user profiles are pre-created so that when employees log in for the first time via Google OAuth, their profile is automatically linked.

## How It Works

### 1. **Deterministic UUIDs**
- Each user gets a UUID generated from their email address
- The same email will always produce the same UUID
- This allows pre-seeding profiles before users log in

### 2. **First-Time Login Flow**
When a user logs in for the first time:
1. Google OAuth creates an account in `auth.users` with a new UUID
2. The auth callback (`app/auth/callback/route.ts`) checks if a profile exists by email
3. If found, it **updates** the profile's UUID to match `auth.users.id`
4. This links the pre-seeded profile to the authenticated account
5. The user sees their pre-populated profile information immediately

### 3. **Manager Relationships**
- Manager relationships are established using `manager_email` from CSV
- The script looks up the manager's UUID and sets `manager_id`
- Managers will automatically get the "manager" role (via database trigger)

## Prerequisites

### Required Environment Variables

Add these to your `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

⚠️ **IMPORTANT**: The `SUPABASE_SERVICE_ROLE_KEY` is required because it bypasses RLS (Row Level Security) to insert profiles in bulk.

## Installation

Install required dependencies:

```bash
npm install uuid csv-parse
```

## CSV Format

The script expects `scripts/company_users.csv` with these columns:

```csv
Employee_ID,Work_Email,Business_Title,Job_Family_Group,Job_Family,manager_name,manager_email,adjusted_region,country
27461,michael.dasilva@jam3.com,Backend Developer,Development,Backend (Inactive),Heather Dunphy,heather.dunphy@jam3.com,EMEA,Netherlands
```

**Field Mapping:**
- `Employee_ID` → `employee_id`
- `Work_Email` → `email` (and generates `id` via deterministic UUID)
- `Business_Title` → `title`
- `Job_Family_Group` → `department`
- `Job_Family` → `team`
- `manager_email` → `manager_id` (looked up and converted to UUID)
- `adjusted_region` → `region`
- `country` → `country`
- `name` → Generated from email (e.g., `john.doe@monks.com` → `John Doe`)

## Running the Script

### Option 1: Using ts-node (Recommended)

```bash
npx ts-node scripts/seed-company-users.ts
```

### Option 2: Using tsx (Alternative)

```bash
npx tsx scripts/seed-company-users.ts
```

### Option 3: Compile and Run

```bash
npx tsc scripts/seed-company-users.ts --skipLibCheck
node scripts/seed-company-users.js
```

## What the Script Does

1. ✅ **Reads CSV** - Parses `scripts/company_users.csv`
2. ✅ **Generates UUIDs** - Creates deterministic UUIDs from emails
3. ✅ **Resolves Managers** - Maps manager emails to UUIDs
4. ✅ **Validates Data** - Checks email domains and data integrity
5. ✅ **Batch Inserts** - Uploads profiles in batches of 50
6. ✅ **Sets Admin** - Marks `yoann.leny@monks.com` as admin
7. ✅ **Reports Results** - Shows detailed statistics

## Expected Output

```
🚀 Starting company user import...
═══════════════════════════════════════════════════════════════

📖 STEP 1: Reading CSV file...
✅ Successfully parsed CSV file
   Found 103 employees

🔍 STEP 2: Building email-to-UUID lookup map...
✅ Created 103 email-to-UUID mappings

🔄 STEP 3: Transforming employee records to user profiles...
✅ Transformed 103 user profiles
   Admin users: 1
   Users with managers: 97

✉️  STEP 4: Validating email domains...
✅ All emails use allowed domains

💾 STEP 5: Inserting user profiles into database...
   Batch 1/3... ✅ OK (50 users)
   Batch 2/3... ✅ OK (50 users)
   Batch 3/3... ✅ OK (3 users)

═══════════════════════════════════════════════════════════════
📊 IMPORT SUMMARY
   Total employees in CSV: 103
   ✅ Successfully imported: 103
   ❌ Failed: 0

👤 STEP 6: Verifying admin user...
✅ Admin user verified:
   Email: yoann.leny@monks.com
   Name: Yoann Leny
   Role: admin
   Employee ID: 99999
   UUID: xxxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

📈 STEP 7: Database statistics...
   Total users in database: 103
   Users with managers: 97
   Admin users: 1

═══════════════════════════════════════════════════════════════
✨ IMPORT COMPLETED!

🔑 IMPORTANT: How First-Time Login Works
   1. Users are pre-seeded with deterministic UUIDs
   2. When a user logs in with Google OAuth for the first time:
      - Supabase auth creates a new record in auth.users
      - The auth callback checks if a profile exists by email
      - If found, it updates the profile ID to match auth.users.id
      - This links the pre-seeded profile to the auth account

   ✅ The auth callback is already configured correctly!
   ✅ See: app/auth/callback/route.ts (lines 83-124)

🚀 NEXT STEPS:
   1. ✅ User profiles are seeded
   2. ✅ Manager relationships are established
   3. ✅ Admin user is configured
   4. 📧 Users can now log in via Google OAuth
   5. 🔄 First login will link their profile automatically
```

## Troubleshooting

### Error: "Missing environment variables"
- Ensure `.env.local` contains `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
- Restart your terminal after adding variables

### Error: "Failed to read CSV file"
- Ensure `scripts/company_users.csv` exists
- Check file permissions

### Error: "insert or update on table violates foreign key constraint"
- This means a manager email in the CSV doesn't exist in the employee list
- The script handles this by generating UUIDs for missing managers
- You may need to add those managers to the CSV

### Profiles Not Linking on Login
- Check the auth callback: `app/auth/callback/route.ts`
- Verify lines 83-124 handle profile linking
- Check Supabase logs for errors

## Re-running the Script

The script uses **UPSERT** operations, so it's safe to re-run:
- Existing profiles will be **updated** with new data
- New profiles will be **inserted**
- No data will be lost

## Security Notes

⚠️ **Service Role Key**
- The service role key bypasses ALL security rules
- Never commit it to version control
- Only use it in server-side scripts
- Store it securely in `.env.local`

## Database Schema

The script inserts into the `user_profiles` table:

```sql
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY,              -- Auth user ID (updated on first login)
  email TEXT UNIQUE NOT NULL,       -- Work email
  name TEXT NOT NULL,               -- Parsed from email
  title TEXT,                       -- Business_Title
  department TEXT,                  -- Job_Family_Group
  team TEXT,                        -- Job_Family
  employee_id TEXT UNIQUE,          -- Employee_ID
  manager_id UUID,                  -- Resolved from manager_email
  region TEXT,                      -- adjusted_region
  country TEXT,                     -- country
  role TEXT DEFAULT 'team_member',  -- 'admin' for yoann.leny@monks.com
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

## Support

If you encounter issues:
1. Check the script output for detailed error messages
2. Review the CSV file for formatting issues
3. Verify environment variables are set
4. Check Supabase database permissions

---

**Created:** 2026-01-20
**Last Updated:** 2026-01-20
