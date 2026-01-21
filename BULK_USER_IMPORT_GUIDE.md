# How to Bulk Import Company Users

## Problem
The employee list is too large to include in a SQL VALUES clause (1000+ employees).

## Solution Options

### Option 1: CSV Import via Supabase Dashboard (RECOMMENDED)

1. **Prepare the CSV file:**
   - Save employee data as `company_users.csv` with columns:
     ```
     employee_id,email,name,title,department,team,manager_email,region,country
     ```

2. **Run the preparation SQL** (migrations/007_seed_company_users.sql):
   ```sql
   -- Creates the email_to_uuid() function
   -- Temporarily disables RLS
   ```

3. **Import via Supabase Dashboard:**
   - Go to Table Editor → user_profiles
   - Click "Insert" → "Insert via spreadsheet"
   - Upload the CSV
   - Map columns appropriately

4. **Run post-import SQL:**
   ```sql
   -- Update manager_id based on manager_email
   -- Set yoann as admin
   -- Re-enable RLS
   ```

### Option 2: Create a Node.js Script

I can create a script that:
- Reads the CSV file
- Batches inserts (100 at a time)
- Handles manager lookups
- Sets yoann as admin

### Option 3: Manual SQL with Batches

Split the employees into groups of 100 and create multiple migration files:
- 007a_seed_users_batch_1.sql
- 007b_seed_users_batch_2.sql
- etc.

## Important Notes

⚠️ **Auth Callback Update Required**

The current auth callback assumes user_profiles.id matches auth.users.id.

For pre-seeded users, you need to update `app/auth/callback/route.ts`:

```typescript
// After getting userEmail from Google auth...
const authUserId = session.user.id;

// Check if a profile already exists by email
const { data: existingProfile } = await supabase
  .from("user_profiles")
  .select("id, role, email")
  .eq("email", userEmail)
  .single();

if (existingProfile && existingProfile.id !== authUserId) {
  // Profile was pre-seeded, update its ID to match auth.users
  await supabase
    .from("user_profiles")
    .update({ id: authUserId })
    .eq("email", userEmail);
} else if (!existingProfile) {
  // Create new profile as normal
  await supabase
    .from("user_profiles")
    .insert({ id: authUserId, email: userEmail, name: userName, ... });
}
```

## Which option do you prefer?

Let me know and I'll implement it for you.
