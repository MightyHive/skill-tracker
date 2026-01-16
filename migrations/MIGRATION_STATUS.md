# Migration Status Tracker

**Last Updated**: 2026-01-16  
**Project**: SkillTracker

---

## 📊 Migration Status by Environment

| Migration | Description | Dev | Staging | Production | Applied Date |
|-----------|-------------|-----|---------|------------|--------------|
| `001_auto_create_profiles.sql` | Auto-create user profiles on signup | ⚠️ Unknown | ⚠️ Unknown | ⚠️ Unknown | - |
| `002_auto_assign_manager_role.sql` | Auto-assign manager roles based on hierarchy | ⚠️ Unknown | ⚠️ Unknown | ⚠️ Unknown | - |
| `003_fix_rls_circular_dependency.sql` | **CRITICAL**: Fix RLS circular dependency | ⚠️ Unknown | ⚠️ Unknown | ⚠️ Unknown | - |

**Legend**:
- ✅ Applied and verified
- ⚠️ Status unknown (needs verification)
- ❌ Not applied
- 🔄 In progress

---

## 🔍 How to Verify Migration Status

### Option 1: Run Verification Script
```bash
# In Supabase SQL Editor, run:
cat migrations/verify-migrations.sql
```

### Option 2: Manual Check
```sql
-- Check if migration 003 is applied
SELECT EXISTS (
  SELECT 1 FROM pg_proc 
  WHERE proname = 'get_user_role' 
  AND pronamespace = 'public'::regnamespace
  AND prosecdef = true
) as migration_003_applied;
```

---

## 🚨 Critical Migration: 003

**Migration 003 is CRITICAL** and must be applied before any production deployment.

### Why It's Critical
- Fixes login redirect loops
- Prevents 500 errors on profile loading
- Resolves RLS circular dependency that blocks all database queries

### Current Known Issues Without Migration 003
1. Users cannot log in (redirect loop)
2. Profile pages return 500 errors
3. Database queries fail due to infinite recursion in RLS policies

### To Apply Migration 003
1. Go to Supabase Dashboard → SQL Editor
2. Open `migrations/003_fix_rls_circular_dependency.sql`
3. Execute the entire migration
4. Verify with `migrations/verify-migrations.sql`

---

## 📝 Migration Log Template

When a migration is applied, update the status above and log details below:

### Migration 003 - Fix RLS Circular Dependency
- **Applied By**: [Your Name]
- **Applied Date**: [YYYY-MM-DD HH:MM UTC]
- **Environment**: [dev/staging/production]
- **Verification Result**: [Output from verify-migrations.sql]
- **Issues Encountered**: [None / List any issues]
- **Rollback Tested**: [Yes/No]

---

## 🔄 Migration Workflow

### Applying a New Migration

1. **Review Migration File**
   - Read the SQL carefully
   - Understand what changes it makes
   - Check for dependencies on previous migrations

2. **Apply to Development First**
   ```sql
   -- In Supabase SQL Editor (Development Project)
   -- Copy and paste migration SQL
   -- Execute
   ```

3. **Verify Application**
   ```sql
   -- Run verification queries
   -- Check application still works
   -- Run end-to-end tests
   ```

4. **Apply to Staging**
   - Repeat steps 2-3 in staging environment
   - Perform smoke tests

5. **Apply to Production**
   - Schedule during maintenance window
   - Have rollback script ready
   - Apply migration
   - Verify immediately
   - Monitor for 30 minutes

6. **Update This Document**
   - Mark migration as applied
   - Add log entry
   - Commit changes to git

### Rolling Back a Migration

⚠️ **Rollbacks should be rare and carefully considered**

1. **Assess Impact**
   - What data might be lost?
   - Will application break?
   - Are there dependencies?

2. **Execute Rollback**
   ```sql
   -- Run the corresponding rollback script
   -- e.g., migrations/003_rollback.sql
   ```

3. **Verify Rollback**
   - Check database state
   - Test application functionality
   - Review error logs

4. **Document**
   - Update this status file
   - Create incident report
   - Plan fix for original issue

---

## 🛠️ Future: Automated Migration Tracking

**Planned**: Create a `schema_migrations` table to track applied migrations automatically.

```sql
-- Future migration tracking table
CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  version TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  applied_by TEXT,
  checksum TEXT,
  execution_time_ms INTEGER
);
```

Once implemented, migrations will be tracked automatically with:
- Version number
- Application timestamp
- Who applied it
- Checksum verification
- Execution time

---

## 📞 Support

**Issues with migrations?**
1. Check this document first
2. Review migration SQL file comments
3. Run verification scripts
4. Check Supabase logs
5. Consult team lead before rollback

**Emergency Contact**: [Your Team Lead]

---

**Note**: Keep this file updated after every migration application or rollback.
