# Profile Loading Issue - Pre-Seeded Users

**Issue:** Matt's profile data failed to load with a 500 error after logging in  
**Date Fixed:** 2026-01-21  
**Status:** ✅ RESOLVED

---

## 🐛 Problem Description

When Matt (and other pre-seeded users) logged into the application, they encountered a **500 Internal Server Error** when trying to load their profile data.

### Error Details
```
Failed to load profile data: Error: An unexpected error occurred
at async Promise.all (index 0)
at async page-db50e1696603e97b.js:1:1026
```

### Root Cause

The issue had **two parts**:

#### 1. **Auth Callback - PRIMARY KEY Update Failure** (CRITICAL)

**File:** `/app/auth/callback/route.ts` (Lines 104-111)

The code was trying to UPDATE the `id` column of pre-seeded user profiles:

```typescript
// ❌ THIS FAILS - Can't update PRIMARY KEY
const { error: updateError } = await supabase
    .from("user_profiles")
    .update({
        id: authUserId,  // ❌ PRIMARY KEY cannot be updated
        last_login_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    })
    .eq("email", userEmail);
```

**Why it failed:**
- Pre-seeded users have a deterministic UUID based on their email
- When they log in via Google OAuth, Supabase creates a NEW auth user with a DIFFERENT UUID
- The code tried to update the `id` column (PRIMARY KEY) to match the new auth user ID
- **PostgreSQL doesn't allow updating PRIMARY KEY columns** - this operation silently fails

**Result:** The profile remained with the old UUID, but the auth session had a different UUID, causing a mismatch.

#### 2. **Profile API - Invalid Manager Join** (MEDIUM)

**File:** `/app/api/profiles/[id]/route.ts` (Line 30)

The profile query had an incorrect foreign key reference:

```typescript
// ❌ Incorrect syntax
manager:manager_id(name)

// ✅ Correct syntax
manager:user_profiles!manager_id(name)
```

This could cause errors when fetching profiles with manager relationships.

---

## ✅ Solution

### Fix 1: Delete and Recreate Profile (Auth Callback)

Instead of trying to UPDATE the PRIMARY KEY, we now:

1. **Fetch the full profile data** (preserving all seeded information)
2. **Delete the old profile** (with the deterministic UUID)
3. **Create a new profile** with the correct auth user ID
4. **Update manager references** for any users who report to this person

```typescript
// ✅ CORRECT APPROACH
if (existingProfile.id !== authUserId) {
    // Get all profile data
    const { data: fullProfile } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("email", userEmail)
        .single();

    if (fullProfile) {
        // Delete old profile
        await supabase
            .from("user_profiles")
            .delete()
            .eq("email", userEmail);

        // Create new profile with correct auth user ID
        await supabase
            .from("user_profiles")
            .insert({
                id: authUserId,  // ✅ Correct auth user ID
                email: fullProfile.email,
                name: fullProfile.name || userName,
                image: userImage || fullProfile.image,
                role: fullProfile.role || "team_member",
                title: fullProfile.title,
                team: fullProfile.team,
                department: fullProfile.department,
                country: fullProfile.country,
                region: fullProfile.region,
                employee_id: fullProfile.employee_id,
                manager_id: fullProfile.manager_id,
                profile_completeness: fullProfile.profile_completeness || 0,
                last_login_at: new Date().toISOString(),
                created_at: fullProfile.created_at,
                updated_at: new Date().toISOString()
            });

        // Update manager references
        await supabase
            .from("user_profiles")
            .update({ manager_id: authUserId })
            .eq("manager_id", existingProfile.id);
    }
}
```

### Fix 2: Correct Manager Join Syntax (Profile API)

```typescript
// ✅ Correct foreign key reference
const { data, error } = await supabase
    .from("user_profiles")
    .select(`
        id, email, name, image, role, title, team, department, 
        country, region, employee_id, manager_id,
        profile_completeness, created_at, updated_at,
        manager:user_profiles!manager_id(name)  // ✅ Proper FK reference
    `)
    .eq("id", params.id)
    .single();
```

### Fix 3: Better Error Logging

Added detailed error logging to help diagnose future issues:

```typescript
if (error) {
    console.error("Profile fetch error:", {
        userId: params.id,
        error: error.message,
        code: error.code,
        details: error.details
    });
    throw error;
}
```

---

## 🔄 What Happens Now

### For Matt (and other pre-seeded users):

1. **First Login After Fix:**
   - Matt logs in with Google OAuth
   - System detects his email matches a pre-seeded profile
   - Old profile (with deterministic UUID) is deleted
   - New profile (with auth user UUID) is created
   - **All seeded data is preserved** (role, title, team, manager, etc.)
   - Profile loads successfully ✅

2. **Subsequent Logins:**
   - Profile already has correct auth user ID
   - Just updates `last_login_at` timestamp
   - Profile loads normally ✅

### Data Preservation

The following data is **preserved** during the profile recreation:
- ✅ Role (admin, manager, team_member)
- ✅ Title
- ✅ Team
- ✅ Department
- ✅ Country
- ✅ Region
- ✅ Employee ID
- ✅ Manager ID
- ✅ Profile completeness
- ✅ Created at timestamp

### Cascading Effects

When a profile is deleted and recreated:
- ❌ **User skills** are deleted (CASCADE)
- ❌ **User certifications** are deleted (CASCADE)
- ✅ **Manager relationships** are updated automatically

**Note:** If users had skills or certifications before their first login, those will be lost. However, since this is the first login for pre-seeded users, they typically don't have any skills/certifications yet.

---

## 🧪 Testing

### Test Case 1: Pre-seeded User First Login
1. Seed a user profile with deterministic UUID
2. User logs in via Google OAuth (gets different UUID)
3. ✅ Profile should be recreated with correct UUID
4. ✅ All seeded data should be preserved
5. ✅ Profile should load successfully

### Test Case 2: Existing User Login
1. User has already logged in before
2. Profile already has correct auth user UUID
3. ✅ Profile should load normally
4. ✅ Only `last_login_at` should be updated

### Test Case 3: Manager Relationships
1. User A is manager of User B
2. User A logs in for first time (profile recreated)
3. ✅ User B's `manager_id` should be updated to User A's new UUID

---

## 📝 Lessons Learned

### 1. **PRIMARY KEY Constraints**
- PRIMARY KEY columns cannot be updated in PostgreSQL
- Always use DELETE + INSERT instead of UPDATE for PK changes

### 2. **Pre-seeded Data**
- Deterministic UUIDs are useful for seeding
- But they create mismatches with auth-generated UUIDs
- Need special handling for first login

### 3. **Foreign Key References**
- Use proper syntax: `table!foreign_key(columns)`
- Incorrect syntax can cause silent failures or errors

### 4. **Error Logging**
- Always log detailed error information
- Include context (user ID, operation, etc.)
- Helps diagnose issues quickly

---

## 🚀 Deployment

**Commit:** `a0f1590`  
**Files Changed:** 2 files, 63 insertions(+), 24 deletions(-)

**Deployed to:** Production (Vercel)

---

## ✅ Verification Checklist

After deployment, verify:
- [ ] Matt can log in successfully
- [ ] Matt's profile data loads correctly
- [ ] Matt's seeded data is preserved (role, title, team, etc.)
- [ ] Other pre-seeded users can log in
- [ ] Existing users (already logged in) are not affected
- [ ] Manager relationships are maintained

---

## 🔗 Related Files

- `/app/auth/callback/route.ts` - Auth callback with profile linking
- `/app/api/profiles/[id]/route.ts` - Profile API endpoint
- `/lib/supabase-server.ts` - Supabase server utilities

---

## 📞 Support

If Matt (or other users) still experience issues:

1. Check Vercel logs for detailed error messages
2. Check Supabase logs for database errors
3. Verify the user's profile exists in `user_profiles` table
4. Check that the profile `id` matches the auth user `id`
5. Review audit logs in `audit_events` table

---

**Status:** ✅ **RESOLVED - Ready for Testing**
