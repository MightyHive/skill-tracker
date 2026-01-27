# Auto-Enrich Profile on Login - Implementation Guide

## ✅ What's Done

1. ✅ BigQuery integration set up
2. ✅ Your profile manually enriched (refresh to see changes!)
3. ✅ Login enrichment function created (`enrich_profile_on_login`)

---

## 🚀 Next Step: Add to Auth Callback

To automatically enrich profiles on every login, add this to your auth callback:

### File: `app/auth/callback/route.ts`

**Find this section** (around line 213-217):

```typescript
} else {
    // Profile matches, just update login time
    await supabase
        .from("user_profiles")
        .update({ last_login_at: new Date().toISOString() })
        .eq("id", authUserId);
}
```

**Replace with:**

```typescript
} else {
    // Profile matches, update login time
    await supabase
        .from("user_profiles")
        .update({ last_login_at: new Date().toISOString() })
        .eq("id", authUserId);
    
    // Enrich profile from BigQuery if needed
    try {
        await supabase.rpc("enrich_profile_on_login", {
            p_user_id: authUserId,
            p_email: userEmail
        });
    } catch (error) {
        console.error("[Auth Callback] Enrichment failed:", error);
        // Continue login even if enrichment fails
    }
}
```

---

## 📋 What This Does

- ✅ On every login, checks if `profile_completeness < 50%`
- ✅ If yes, looks up user in BigQuery
- ✅ If found, enriches profile with: title, department, team, region, country, employee_id
- ✅ Links to manager if manager exists in system
- ✅ Sets `profile_completeness = 50%`
- ✅ If BigQuery lookup fails, login still succeeds (no blocking)

---

## 🧪 Testing

1. **Run the migration first:**
   ```bash
   # Copy migrations/009_login_enrichment.sql
   # Paste into Supabase SQL Editor
   # Click "Run"
   ```

2. **Add the code to auth callback** (see above)

3. **Test:**
   - Log out
   - Log back in
   - Check your profile - it should be enriched automatically!

---

## ✅ Your Profile is Already Enriched!

I've already enriched your profile manually. Refresh your profile page to see:

- ✅ **Title:** Global Director of Business Intelligence
- ✅ **Department:** Data
- ✅ **Team:** Data Solutions
- ✅ **Location:** United States of America (NAMER)
- ✅ **Employee ID:** 11360
- ⚠️  **Manager:** Nik Cuculovski (will be linked when they sign up)

---

## 🔄 For Future Users

Once you add the code to the auth callback:
- New signups will be enriched by the trigger (already working)
- Existing users will be enriched on their next login
- Profile completeness will automatically update to 50%

---

**Refresh your profile page now to see your enriched data!** 🎉
