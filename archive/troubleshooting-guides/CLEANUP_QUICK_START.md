# User Data Cleanup - Quick Start Guide

## 📋 Overview

This guide provides scripts to **completely remove all user data** from your SkillTracker application while **preserving the Skills Catalog**.

---

## 🎯 What Gets Deleted

- ✅ All user profiles (`user_profiles`)
- ✅ All user skill assessments (`user_skills`)
- ✅ All user certifications (`user_certifications`)
- ✅ All authentication records (`auth.users`)
- ✅ All audit events (if table exists)

## 🛡️ What Gets Preserved

- ✅ **Skill Catalog** (`skill_catalog`) - Your company's master skill list
- ✅ Database schema and structure
- ✅ RLS policies and functions

---

## 🚀 Quick Start

### Step 1: Verify Current State

First, check what data currently exists:

```bash
npx tsx scripts/verify-user-data.ts
```

This will show you:
- How many users exist
- How many skills assessments exist
- How many certifications exist
- How many auth users exist
- **Skill catalog count (will be preserved)**

### Step 2: Choose Your Cleanup Method

#### **Option A: TypeScript Script (Recommended)**

This script handles everything including `auth.users` cleanup:

```bash
npx tsx scripts/cleanup-user-data.ts
```

**Features:**
- ✅ Deletes all user data
- ✅ Deletes all auth.users
- ✅ Shows progress and confirmation
- ✅ Verifies cleanup completion
- ⏱️ 5-second countdown before execution

#### **Option B: SQL Script**

Run this in Supabase SQL Editor if you prefer SQL:

```bash
# Copy the contents of scripts/cleanup-user-data.sql
# Paste into Supabase Dashboard > SQL Editor
# Click "Run"
```

**Note:** This does NOT clean up `auth.users`. You'll need to do that manually or use the TypeScript script.

---

## 📊 Verification

After cleanup, verify everything worked:

```bash
npx tsx scripts/verify-user-data.ts
```

**Expected output:**
```
User Profiles:      0
User Skills:        0
Certifications:     0
Auth Users:         0
Skill Catalog:      100+ ✅ (preserved)
```

---

## 🔄 Rollback (If Needed)

If you ran the SQL script with backups enabled:

```sql
-- Restore from backups
INSERT INTO user_profiles SELECT * FROM user_profiles_backup;
INSERT INTO user_skills SELECT * FROM user_skills_backup;
INSERT INTO user_certifications SELECT * FROM user_certifications_backup;

-- Verify restoration
SELECT COUNT(*) FROM user_profiles;
```

**Note:** Auth users cannot be restored from backups. You'll need to re-seed.

---

## 📁 Files Created

| File | Purpose |
|------|---------|
| `USER_DATA_CLEANUP_PLAN.md` | Comprehensive cleanup plan with detailed explanations |
| `scripts/cleanup-user-data.ts` | TypeScript cleanup script (recommended) |
| `scripts/cleanup-user-data.sql` | SQL cleanup script (alternative) |
| `scripts/verify-user-data.ts` | Verification script (read-only) |
| `CLEANUP_QUICK_START.md` | This file |

---

## ⚠️ Important Notes

1. **Backup First**: Always backup your production database before running cleanup
2. **Service Role Required**: The TypeScript script requires `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`
3. **Irreversible**: Auth users cannot be restored once deleted
4. **Skills Preserved**: The skill catalog will NOT be affected
5. **Test Environment**: Consider testing in a development environment first

---

## 🔧 Environment Variables

Ensure these are set in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key  # Required for cleanup
```

---

## 🐛 Troubleshooting

### "Missing environment variables"
- Ensure `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`
- Get it from Supabase Dashboard > Settings > API

### "Error deleting user profiles"
- Check RLS policies are properly configured
- The script disables RLS temporarily, but may need manual intervention

### "Some records remain"
- Re-run the cleanup script
- Check for foreign key constraints
- Manually verify in Supabase Dashboard

### "Skill catalog was deleted"
- This should NOT happen - the scripts explicitly preserve it
- If it did, restore from your database backup
- Contact support if needed

---

## 📞 Next Steps After Cleanup

1. **Verify skill catalog**: `SELECT COUNT(*) FROM skill_catalog;`
2. **Drop backup tables** (if created):
   ```sql
   DROP TABLE user_profiles_backup CASCADE;
   DROP TABLE user_skills_backup CASCADE;
   DROP TABLE user_certifications_backup CASCADE;
   ```
3. **Update seed files** (optional):
   - `migrations/007_seed_company_users.sql`
   - `scripts/seed-company-users.ts`
   - `scripts/company_users.csv`
4. **Test the application** with empty user state
5. **Re-seed users** when ready with new data

---

## 🎯 Quick Command Reference

```bash
# Verify current state
npx tsx scripts/verify-user-data.ts

# Clean up all user data (recommended)
npx tsx scripts/cleanup-user-data.ts

# Verify cleanup completed
npx tsx scripts/verify-user-data.ts

# Check skill catalog is intact
npx tsx -e "
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const { count } = await supabase.from('skill_catalog').select('*', { count: 'exact', head: true });
console.log('Skill Catalog:', count, 'skills');
"
```

---

## ✅ Checklist

Before running cleanup:
- [ ] Backup production database (full snapshot)
- [ ] Verify environment variables are set
- [ ] Review `USER_DATA_CLEANUP_PLAN.md`
- [ ] Run `verify-user-data.ts` to see current state
- [ ] Confirm you want to delete ALL user data

After running cleanup:
- [ ] Run `verify-user-data.ts` to confirm cleanup
- [ ] Verify skill catalog is intact
- [ ] Test application with empty user state
- [ ] Drop backup tables (if created)
- [ ] Update/remove seed files (if needed)

---

**Ready to proceed?** Start with `npx tsx scripts/verify-user-data.ts` to see what you're working with!
