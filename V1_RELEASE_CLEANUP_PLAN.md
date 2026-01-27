# 🚀 Version 1 Release - Cleanup Plan

## 📋 **Audit Summary**

I've reviewed the entire codebase and identified files to clean up for V1 release.

---

## 🗑️ **Files to DELETE (Temporary/Diagnostic)**

### **Root Directory - Diagnostic Guides (37 files)**

These were created during development/debugging and are no longer needed:

```
❌ AUTH_ANALYSIS_AND_REBUILD.md
❌ AUTH_REBUILD_GUIDE.md
❌ AUTH_SUMMARY.md
❌ BIGQUERY_DEPLOYMENT_CHECKLIST.md
❌ BIGQUERY_LOWER_FIX.md
❌ BULK_USER_IMPORT_GUIDE.md
❌ CLEANUP_OLD_FILES.md
❌ CLEANUP_QUICK_START.md
❌ CLEANUP_SUMMARY.md
❌ COMPANY_USERS_UPLOAD_GUIDE.md
❌ COMPLETE_AUTH_REBUILD.md
❌ DATA_RECOVERY_GUIDE.md
❌ DEPLOY_BIGQUERY_NOW.md
❌ ENRICHMENT_FAILED_GUIDE.md
❌ FIX_FUNCTION_MISSING.md
❌ FIX_TYPE_ERROR.md
❌ MANAGER_NAME_IMPLEMENTATION.md
❌ PATCH_GUIDE.md
❌ PERMISSION_ERROR_FIX.md
❌ PRODUCTION_LOGIN_FIX.md
❌ PROFILE_ENRICHMENT_FIX.md
❌ PROFILE_ENRICHMENT_SOLUTION.md
❌ SKILLS_FIX_GUIDE.md
❌ SKILLS_ROOT_CAUSE_ANALYSIS.md
❌ URGENT_FIX_PRATS.md
❌ URGENT_LOGIN_FIX.md
❌ USER_DATA_CLEANUP_INDEX.md
❌ USER_DATA_CLEANUP_PLAN.md
❌ USER_DATA_CLEANUP_SUMMARY.md
❌ VERIFICATION_FIX.md
❌ QUICK_START.txt
❌ debug_prats.ts
❌ schema.sql (old, replaced by migrations)
❌ INSERT_COMPANY_SKILLS.sql (moved to migrations)
❌ RECOVERY_FROM_AUTH_USERS.sql
❌ RECOVERY_RESEED_SKILLS.sql
❌ RECOVERY_RESTORE_BACKUP.sql
```

### **scripts/ - Diagnostic Scripts (35 files)**

```
❌ COMPLETE_FIX_prats.sql
❌ DIAGNOSE_enrichment_failure.sql
❌ DIRECT_enrich_prats.sql
❌ FIXED_DIRECT_enrich_prats.sql
❌ FIXED_create_enrichment_function.sql
❌ FIXED_enrich_prats.sql
❌ STEP1_create_enrichment_function.sql
❌ STEP2_enrich_prats.sql
❌ QUICK_CHECK_bigquery.sql
❌ check-auth-users.sql
❌ check-prats-profile.sql
❌ check-yoann.sql
❌ check_function.sql
❌ enrich-prats-profile.sql
❌ enrich-yoann-profile.sql
❌ enrich-yoann-profile.ts
❌ quick-enrich-prats.sql
❌ quick-fix-manager.sql
❌ verify-vivian-profile.sql
❌ fix-ambiguous-function.sql
❌ fix-login-issues.sql
❌ fix-recursion.sql
❌ make-yoann-admin.sql
❌ test-enrichment-system.sql
❌ test-mock-login.sh
❌ check-users.sh
❌ debug-cockpit-logic.ts
❌ debug-manager-links.ts
❌ clear-skills.ts
❌ scripts/EMAIL_CONSTRAINT_FIX.md
❌ scripts/FOREIGN_KEY_FIX.md
❌ scripts/README_SEED_USERS.md
❌ scripts/TLS_BYPASS_WARNING.md
❌ scripts/UPDATED_USER_LIST_SUMMARY.md
❌ scripts/migrations/ (entire subdirectory)
```

### **migrations/ - Old/Duplicate Migrations (8 files)**

```
❌ 003_rollback.sql (keep rollbacks in separate folder)
❌ 004_rollback.sql
❌ 004_clean_auth_rebuild_FIXED.sql (duplicate, keep main one)
❌ FIX_AUTH_TRIGGER.sql (applied, no longer needed)
❌ QUICK_FIX_manager_roles.sql (applied, no longer needed)
❌ verify_migration_004.sql (diagnostic)
❌ verify_migration_004_supabase.sql (diagnostic)
❌ verify-migrations.sql (diagnostic)
```

---

## ✅ **Files to KEEP (Production)**

### **Root Directory - Essential Docs (5 files)**

```
✅ README.md - Main project documentation
✅ SETUP.md - Setup instructions
✅ AUTO_ENRICH_ON_LOGIN.md - Feature documentation
✅ AUTO_MANAGER_ROLE_ASSIGNMENT.md - Feature documentation
✅ BIGQUERY_ENRICHMENT_SETUP.md - Setup guide
✅ BIGQUERY_QUICK_REFERENCE.md - Reference guide
✅ SECURITY_REVIEW_REPORT.md - Security documentation
```

### **scripts/ - Production Scripts (7 files)**

```
✅ PATCH_enrich_all_users.sql - Useful for bulk enrichment
✅ PATCH_fix_manager_relationships.sql - Useful for fixing data
✅ FIX_manager_roles_function.sql - Useful for updates
✅ TEST_manager_role_assignment.sql - Useful for testing
✅ cleanup-user-data.sql - Useful for data management
✅ cleanup-user-data.ts - Useful for data management
✅ seed-company-users.sql - Useful for seeding
✅ seed-company-users.ts - Useful for seeding
✅ company_users.csv - Data file
✅ check-stats.ts - Useful utility
✅ verify-rls-policies.ts - Security check
✅ verify-user-data.ts - Data verification
✅ add-slack-id.js - Utility
✅ repair-manager-ids.ts - Useful utility
✅ seed-users.ts - Useful for seeding
✅ test-bigquery-enrichment.ts - Useful for testing
✅ update-manager-roles.sql - Useful utility
```

### **migrations/ - Production Migrations (12 files)**

```
✅ 001_auto_create_profiles.sql
✅ 002_auto_assign_manager_role.sql
✅ 003_fix_rls_circular_dependency.sql
✅ 004_clean_auth_rebuild.sql
✅ 004_data_migration.sql
✅ 005_fix_proficiency_nullable.sql
✅ 006_allow_view_all_profiles.sql
✅ 007_seed_company_users.sql
✅ 008_bigquery_user_enrichment.sql
✅ 008_fix_bigquery_sa_key.sql
✅ 009_login_enrichment.sql
✅ 010_add_manager_name.sql
✅ 011_fix_bigquery_lower_issue.sql
✅ 012_auto_manager_role_assignment.sql
✅ README.md
✅ MIGRATION_STATUS.md
```

---

## 📁 **New Organization Structure**

### **Create `/archive` folder**

Move old diagnostic files here instead of deleting (for reference):

```
/archive/
  /diagnostic-scripts/
    - All the diagnostic SQL scripts
  /troubleshooting-guides/
    - All the FIX_*.md and URGENT_*.md files
  /old-migrations/
    - Rollback scripts
    - Verification scripts
```

---

## 🎯 **Action Plan**

### **Phase 1: Create Archive Structure**
1. Create `/archive` directory
2. Create subdirectories

### **Phase 2: Move Files to Archive**
1. Move diagnostic guides (37 files)
2. Move diagnostic scripts (35 files)
3. Move old migration files (8 files)

### **Phase 3: Update Documentation**
1. Update README.md with V1 release info
2. Create CHANGELOG.md for V1
3. Update SETUP.md if needed
4. Create CONTRIBUTING.md

### **Phase 4: Clean Up Code**
1. Remove console.logs from production code
2. Remove commented-out code
3. Ensure all TypeScript files have proper types
4. Run linter and fix issues

### **Phase 5: Final Verification**
1. Test all migrations work in order
2. Test all production scripts
3. Verify all features work
4. Run security checks

---

## 📊 **Cleanup Summary**

| Category | Delete | Archive | Keep |
|----------|--------|---------|------|
| Root MD files | 0 | 30 | 7 |
| Root SQL files | 3 | 0 | 0 |
| Scripts | 0 | 35 | 17 |
| Migrations | 0 | 8 | 16 |
| **Total** | **3** | **73** | **40** |

---

## ⚠️ **Safety Notes**

1. **Don't delete, archive** - Keep everything for reference
2. **Git history preserved** - All changes are in git history
3. **Test after cleanup** - Verify app still works
4. **Backup first** - Create a backup branch

---

## 🚀 **Next Steps**

1. Review this plan
2. Approve the cleanup
3. I'll execute the cleanup
4. Test the application
5. Create V1 release tag

**Ready to proceed with cleanup?**
