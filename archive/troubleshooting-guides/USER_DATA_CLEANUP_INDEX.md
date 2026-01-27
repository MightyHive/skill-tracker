# User Data Cleanup - Complete Package

## 📋 Overview

This package provides everything you need to **completely remove all user data** from your SkillTracker application while **preserving the Skills Catalog**.

---

## 🎯 Current State

Your database currently contains:
- **118 user profiles** (will be deleted)
- **28 user skill assessments** (will be deleted)
- **1 certification** (will be deleted)
- **10 auth users** (will be deleted)
- **167 skills in catalog** (✅ WILL BE PRESERVED)

---

## 📚 Documentation Files

### Start Here
1. **`USER_DATA_CLEANUP_SUMMARY.md`** ⭐ **START HERE**
   - Current database state
   - What will be deleted vs preserved
   - Quick execution guide
   - Post-cleanup checklist

### Detailed Information
2. **`USER_DATA_CLEANUP_PLAN.md`**
   - Comprehensive cleanup strategy
   - Database relationships explained
   - Detailed phase-by-phase plan
   - Rollback procedures

3. **`CLEANUP_QUICK_START.md`**
   - Step-by-step instructions
   - Command reference
   - Troubleshooting guide
   - Environment setup

---

## 🛠️ Scripts

### TypeScript Scripts (Recommended)

1. **`scripts/verify-user-data.ts`** (Read-only)
   ```bash
   npx tsx scripts/verify-user-data.ts
   ```
   - Check current database state
   - Safe to run anytime
   - Shows what data exists

2. **`scripts/cleanup-user-data.ts`** ⚠️ (Destructive)
   ```bash
   npx tsx scripts/cleanup-user-data.ts
   ```
   - Deletes ALL user data
   - Deletes auth.users
   - 5-second countdown before execution
   - Preserves skill catalog

### SQL Script (Alternative)

3. **`scripts/cleanup-user-data.sql`**
   - Run in Supabase SQL Editor
   - Creates backups before deletion
   - Does NOT clean auth.users

---

## 🚀 Quick Start (3 Steps)

```bash
# Step 1: Verify current state
npx tsx scripts/verify-user-data.ts

# Step 2: Run cleanup (with 5-second countdown)
npx tsx scripts/cleanup-user-data.ts

# Step 3: Verify cleanup completed
npx tsx scripts/verify-user-data.ts
```

**Expected final state:**
```
User Profiles:      0
User Skills:        0
Certifications:     0
Auth Users:         0
Skill Catalog:      167 ✅ (preserved)
```

---

## ⚠️ Important Warnings

1. **Irreversible**: User data cannot be recovered without a database backup
2. **Production**: Backup your database before running in production
3. **Auth Users**: Will require users to re-authenticate
4. **Skills Safe**: The skill catalog will NOT be affected

---

## 📁 File Structure

```
SkillTracker/
├── USER_DATA_CLEANUP_INDEX.md          ← You are here
├── USER_DATA_CLEANUP_SUMMARY.md        ← Start here
├── USER_DATA_CLEANUP_PLAN.md           ← Detailed plan
├── CLEANUP_QUICK_START.md              ← Quick guide
└── scripts/
    ├── verify-user-data.ts             ← Check state (safe)
    ├── cleanup-user-data.ts            ← Delete data (destructive)
    └── cleanup-user-data.sql           ← SQL alternative
```

---

## 🎯 What Gets Deleted

✅ **User Data (TO BE DELETED)**
- All user profiles (`user_profiles`)
- All user skill assessments (`user_skills`)
- All user certifications (`user_certifications`)
- All authentication records (`auth.users`)
- All audit events (if table exists)

🛡️ **Skills Data (PRESERVED)**
- Skill catalog (`skill_catalog`) - All 167 skills
- Database schema and structure
- RLS policies and functions

---

## 📞 Next Steps

1. **Read the summary**: Open `USER_DATA_CLEANUP_SUMMARY.md`
2. **Verify current state**: Run `npx tsx scripts/verify-user-data.ts`
3. **Backup database**: Create a full backup if this is production
4. **Execute cleanup**: Run `npx tsx scripts/cleanup-user-data.ts`
5. **Verify completion**: Run `npx tsx scripts/verify-user-data.ts`

---

## 🔧 Requirements

- Node.js and npm installed
- Environment variables in `.env.local`:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (required for cleanup)

---

## 📚 Additional Resources

- **Supabase Dashboard**: https://wwkwtbjnzvqwocqjxrgi.supabase.co
- **Database Schema**: See `schema.sql`
- **Migrations**: See `migrations/` directory

---

**Ready to begin?** Open `USER_DATA_CLEANUP_SUMMARY.md` to get started! 🚀
