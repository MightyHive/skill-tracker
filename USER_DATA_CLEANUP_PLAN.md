# User Data Cleanup Plan

## Overview
This document outlines a comprehensive cleanup strategy to remove all user-related data from the SkillTracker application while **preserving the Skills Catalog** (`skill_catalog` table).

---

## Database Tables Analysis

### 🔴 Tables to CLEAN (User Data)
1. **`user_profiles`** - Main user profile information
2. **`user_skills`** - User skill assessments (links users to skills)
3. **`user_certifications`** - User certification records
4. **`audit_events`** - Login and activity audit logs (if exists)

### 🟢 Tables to PRESERVE (Skills Data)
1. **`skill_catalog`** - Master list of available skills
   - **DO NOT DELETE** - This is the company's skill taxonomy

---

## Data Relationships

```
user_profiles (parent)
    ├── user_skills (CASCADE DELETE via user_id FK)
    ├── user_certifications (CASCADE DELETE via user_id FK)
    └── user_profiles.manager_id (self-referencing FK)

skill_catalog (independent)
    ├── user_skills.skill_id (CASCADE DELETE on skill deletion)
    └── user_certifications.skill_id (SET NULL on skill deletion)
```

**Key Insight**: Due to `ON DELETE CASCADE` constraints, deleting from `user_profiles` will automatically clean up:
- All `user_skills` records
- All `user_certifications` records
- Manager relationships (self-referencing FKs)

---

## Cleanup Strategy

### Phase 1: Pre-Cleanup Verification ✅
**Purpose**: Ensure we understand what data exists before deletion

```sql
-- Count all user-related records
SELECT 
    (SELECT COUNT(*) FROM user_profiles) as total_users,
    (SELECT COUNT(*) FROM user_skills) as total_user_skills,
    (SELECT COUNT(*) FROM user_certifications) as total_certifications,
    (SELECT COUNT(*) FROM skill_catalog) as total_skills_in_catalog;

-- Verify CASCADE relationships
SELECT 
    COUNT(DISTINCT user_id) as users_with_skills 
FROM user_skills;

SELECT 
    COUNT(DISTINCT user_id) as users_with_certs 
FROM user_certifications;

-- Check for orphaned records (shouldn't exist with proper FKs)
SELECT COUNT(*) as orphaned_skills
FROM user_skills us
LEFT JOIN user_profiles up ON us.user_id = up.id
WHERE up.id IS NULL;
```

---

### Phase 2: Backup Critical Data (Optional) 💾
**Purpose**: Create a backup before deletion (recommended for production)

```sql
-- Export user profiles to backup table
CREATE TABLE IF NOT EXISTS user_profiles_backup AS 
SELECT * FROM user_profiles;

-- Export user skills to backup table
CREATE TABLE IF NOT EXISTS user_skills_backup AS 
SELECT * FROM user_skills;

-- Export certifications to backup table
CREATE TABLE IF NOT EXISTS user_certifications_backup AS 
SELECT * FROM user_certifications;

-- Verify backup counts match
SELECT 
    (SELECT COUNT(*) FROM user_profiles_backup) as backup_profiles,
    (SELECT COUNT(*) FROM user_skills_backup) as backup_skills,
    (SELECT COUNT(*) FROM user_certifications_backup) as backup_certs;
```

---

### Phase 3: Execute Cleanup 🗑️
**Purpose**: Delete all user data in the correct order

#### Option A: Single Command (Recommended)
```sql
-- Temporarily disable RLS for bulk delete
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications DISABLE ROW LEVEL SECURITY;

-- Delete all users (CASCADE will handle related records)
DELETE FROM user_profiles;

-- Re-enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications ENABLE ROW LEVEL SECURITY;
```

#### Option B: Explicit Step-by-Step (For verification)
```sql
-- Disable RLS
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications DISABLE ROW LEVEL SECURITY;

-- Step 1: Delete user certifications
DELETE FROM user_certifications;

-- Step 2: Delete user skills
DELETE FROM user_skills;

-- Step 3: Delete user profiles (including manager relationships)
DELETE FROM user_profiles;

-- Step 4: Clean up audit events (if table exists)
DELETE FROM audit_events WHERE event_type IN ('login_success', 'profile_migration_success');

-- Re-enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications ENABLE ROW LEVEL SECURITY;
```

---

### Phase 4: Cleanup Supabase Auth Users 🔐
**Purpose**: Remove authentication records from `auth.users`

**⚠️ IMPORTANT**: This requires **Service Role** access in Supabase Dashboard

```sql
-- Option 1: Via Supabase Dashboard SQL Editor (with Service Role)
-- Navigate to: SQL Editor > New Query
-- Run with service_role permissions

DELETE FROM auth.users;

-- Option 2: Via Supabase Admin API (TypeScript)
-- See cleanup script below
```

**Note**: Deleting from `auth.users` may trigger the `on_auth_user_created` trigger in reverse (if there's a DELETE trigger). Verify trigger behavior first.

---

### Phase 5: Post-Cleanup Verification ✅
**Purpose**: Confirm all user data is removed and skills are intact

```sql
-- Verify all user tables are empty
SELECT 
    (SELECT COUNT(*) FROM user_profiles) as remaining_users,
    (SELECT COUNT(*) FROM user_skills) as remaining_user_skills,
    (SELECT COUNT(*) FROM user_certifications) as remaining_certifications;

-- Verify skill catalog is INTACT
SELECT COUNT(*) as skills_preserved FROM skill_catalog;

-- Show sample skills to confirm
SELECT id, name, category FROM skill_catalog LIMIT 10;

-- Check for any orphaned manager_id references (should be 0)
SELECT COUNT(*) FROM user_profiles WHERE manager_id IS NOT NULL;
```

**Expected Results**:
- `remaining_users`: 0
- `remaining_user_skills`: 0
- `remaining_certifications`: 0
- `skills_preserved`: Should match original count (e.g., 100+)

---

## Automated Cleanup Script

### SQL Script: `cleanup_user_data.sql`

```sql
-- ============================================================================
-- USER DATA CLEANUP SCRIPT
-- ============================================================================
-- Purpose: Remove all user-related data while preserving skill_catalog
-- Author: Antigravity AI
-- Date: 2026-01-26
-- ============================================================================

-- Enable output
\set ECHO all

-- Phase 1: Pre-Cleanup Stats
\echo '📊 Phase 1: Pre-Cleanup Statistics'
SELECT 
    (SELECT COUNT(*) FROM user_profiles) as users_before,
    (SELECT COUNT(*) FROM user_skills) as skills_before,
    (SELECT COUNT(*) FROM user_certifications) as certs_before,
    (SELECT COUNT(*) FROM skill_catalog) as catalog_skills;

-- Phase 2: Create Backups (Optional - comment out if not needed)
\echo '💾 Phase 2: Creating Backups'
DROP TABLE IF EXISTS user_profiles_backup CASCADE;
DROP TABLE IF EXISTS user_skills_backup CASCADE;
DROP TABLE IF EXISTS user_certifications_backup CASCADE;

CREATE TABLE user_profiles_backup AS SELECT * FROM user_profiles;
CREATE TABLE user_skills_backup AS SELECT * FROM user_skills;
CREATE TABLE user_certifications_backup AS SELECT * FROM user_certifications;

\echo '✅ Backups created'

-- Phase 3: Disable RLS
\echo '🔓 Phase 3: Disabling RLS'
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications DISABLE ROW LEVEL SECURITY;

-- Phase 4: Delete User Data
\echo '🗑️  Phase 4: Deleting User Data'

-- Delete certifications
DELETE FROM user_certifications;
\echo '  ✓ Certifications deleted'

-- Delete user skills
DELETE FROM user_skills;
\echo '  ✓ User skills deleted'

-- Delete user profiles
DELETE FROM user_profiles;
\echo '  ✓ User profiles deleted'

-- Delete audit events (if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_events') THEN
        DELETE FROM audit_events;
        RAISE NOTICE '  ✓ Audit events deleted';
    ELSE
        RAISE NOTICE '  ⊘ audit_events table does not exist';
    END IF;
END $$;

-- Phase 5: Re-enable RLS
\echo '🔒 Phase 5: Re-enabling RLS'
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_certifications ENABLE ROW LEVEL SECURITY;

-- Phase 6: Post-Cleanup Verification
\echo '✅ Phase 6: Post-Cleanup Verification'
SELECT 
    (SELECT COUNT(*) FROM user_profiles) as users_after,
    (SELECT COUNT(*) FROM user_skills) as skills_after,
    (SELECT COUNT(*) FROM user_certifications) as certs_after,
    (SELECT COUNT(*) FROM skill_catalog) as catalog_skills_preserved;

\echo '🎉 Cleanup Complete!'
\echo ''
\echo '⚠️  NEXT STEPS:'
\echo '1. Clean up auth.users via Supabase Dashboard (requires service_role)'
\echo '2. Verify skill_catalog is intact'
\echo '3. Drop backup tables if no longer needed:'
\echo '   DROP TABLE user_profiles_backup CASCADE;'
\echo '   DROP TABLE user_skills_backup CASCADE;'
\echo '   DROP TABLE user_certifications_backup CASCADE;'
```

---

### TypeScript Script: `cleanup-user-data.ts`

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing environment variables!');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function cleanupUserData() {
    console.log('🚀 Starting User Data Cleanup...\n');

    // Phase 1: Pre-cleanup stats
    console.log('📊 Phase 1: Gathering statistics...');
    const { count: userCount } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });
    
    const { count: skillsCount } = await supabase
        .from('user_skills')
        .select('*', { count: 'exact', head: true });
    
    const { count: certsCount } = await supabase
        .from('user_certifications')
        .select('*', { count: 'exact', head: true });
    
    const { count: catalogCount } = await supabase
        .from('skill_catalog')
        .select('*', { count: 'exact', head: true });

    console.log(`   Users: ${userCount}`);
    console.log(`   User Skills: ${skillsCount}`);
    console.log(`   Certifications: ${certsCount}`);
    console.log(`   Skill Catalog: ${catalogCount}\n`);

    // Confirmation prompt
    console.log('⚠️  WARNING: This will delete ALL user data!');
    console.log('   Skill catalog will be preserved.');
    console.log('   Press Ctrl+C to cancel, or wait 5 seconds to continue...\n');
    
    await new Promise(resolve => setTimeout(resolve, 5000));

    // Phase 2: Delete user data
    console.log('🗑️  Phase 2: Deleting user data...');
    
    // Delete certifications
    const { error: certError } = await supabase
        .from('user_certifications')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
    
    if (certError) {
        console.error('❌ Error deleting certifications:', certError);
    } else {
        console.log('   ✓ Certifications deleted');
    }

    // Delete user skills
    const { error: skillsError } = await supabase
        .from('user_skills')
        .delete()
        .neq('user_id', '00000000-0000-0000-0000-000000000000'); // Delete all
    
    if (skillsError) {
        console.error('❌ Error deleting user skills:', skillsError);
    } else {
        console.log('   ✓ User skills deleted');
    }

    // Delete user profiles
    const { error: profilesError } = await supabase
        .from('user_profiles')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
    
    if (profilesError) {
        console.error('❌ Error deleting user profiles:', profilesError);
    } else {
        console.log('   ✓ User profiles deleted');
    }

    // Phase 3: Clean up auth.users
    console.log('\n🔐 Phase 3: Cleaning auth.users...');
    console.log('   Fetching all auth users...');
    
    const { data: authUsers, error: listError } = await supabase.auth.admin.listUsers();
    
    if (listError) {
        console.error('❌ Error listing auth users:', listError);
    } else {
        console.log(`   Found ${authUsers.users.length} auth users`);
        
        for (const user of authUsers.users) {
            const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
            if (deleteError) {
                console.error(`   ❌ Failed to delete ${user.email}:`, deleteError);
            } else {
                console.log(`   ✓ Deleted ${user.email}`);
            }
        }
    }

    // Phase 4: Verification
    console.log('\n✅ Phase 4: Post-cleanup verification...');
    const { count: finalUserCount } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });
    
    const { count: finalSkillsCount } = await supabase
        .from('user_skills')
        .select('*', { count: 'exact', head: true });
    
    const { count: finalCertsCount } = await supabase
        .from('user_certifications')
        .select('*', { count: 'exact', head: true });
    
    const { count: finalCatalogCount } = await supabase
        .from('skill_catalog')
        .select('*', { count: 'exact', head: true });

    console.log(`   Users remaining: ${finalUserCount}`);
    console.log(`   User Skills remaining: ${finalSkillsCount}`);
    console.log(`   Certifications remaining: ${finalCertsCount}`);
    console.log(`   Skill Catalog preserved: ${finalCatalogCount}\n`);

    if (finalUserCount === 0 && finalSkillsCount === 0 && finalCertsCount === 0) {
        console.log('🎉 Cleanup completed successfully!');
    } else {
        console.log('⚠️  Some records may remain. Check manually.');
    }
}

cleanupUserData()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    });
```

---

## Additional Files to Clean

### Seed/Migration Files (Optional)
These files contain user data that may need updating:

1. **`/migrations/007_seed_company_users.sql`** - Contains employee data
2. **`/scripts/seed-company-users.ts`** - TypeScript seeding script
3. **`/scripts/seed-users.ts`** - Alternative seeding script
4. **`/scripts/company_users.csv`** - CSV with employee data

**Action**: 
- Delete or archive these files if starting fresh
- Or update with new employee data

---

## Rollback Plan

If cleanup needs to be reversed:

```sql
-- Restore from backups
INSERT INTO user_profiles SELECT * FROM user_profiles_backup;
INSERT INTO user_skills SELECT * FROM user_skills_backup;
INSERT INTO user_certifications SELECT * FROM user_certifications_backup;

-- Verify restoration
SELECT 
    (SELECT COUNT(*) FROM user_profiles) as restored_users,
    (SELECT COUNT(*) FROM user_skills) as restored_skills,
    (SELECT COUNT(*) FROM user_certifications) as restored_certs;
```

---

## Execution Checklist

- [ ] Review this plan thoroughly
- [ ] Backup production database (full snapshot)
- [ ] Run Phase 1 verification queries
- [ ] Create backup tables (Phase 2)
- [ ] Execute cleanup script (Phase 3-5)
- [ ] Clean up `auth.users` via Dashboard or API
- [ ] Verify skill catalog is intact
- [ ] Test application with empty user state
- [ ] Drop backup tables (after confirmation)
- [ ] Update/remove seed files if needed

---

## Notes

1. **RLS Policies**: The cleanup script temporarily disables RLS to ensure all records are deleted regardless of policy restrictions.

2. **Foreign Key Cascades**: The database schema uses `ON DELETE CASCADE` for user-related tables, so deleting from `user_profiles` automatically cleans up related records.

3. **Skill Catalog**: The `skill_catalog` table is completely independent and will NOT be affected by this cleanup.

4. **Auth Users**: Cleaning `auth.users` requires service role permissions and should be done via Supabase Dashboard or Admin API.

5. **Audit Events**: If the `audit_events` table exists, it should also be cleaned to remove login history.

---

## Questions?

Before executing, consider:
- Do you want to preserve any specific user accounts (e.g., admin)?
- Should backup tables be kept long-term?
- Is this for development, staging, or production?
