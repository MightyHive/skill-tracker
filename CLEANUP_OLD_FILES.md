# CLEANUP: Old/Deprecated Files & Scripts

This document lists files that can be safely deleted as they're no longer needed after the auth rebuild.

## 🗑️ Scripts to Delete (Replaced by new migrations)

### Old Skill Seed Scripts (replaced by INSERT_COMPANY_SKILLS.sql)
- `scripts/add-project-management-skills.js` - Obsolete, use INSERT_COMPANY_SKILLS.sql
- `scripts/add-web-analytics-skills.js` - Obsolete, use INSERT_COMPANY_SKILLS.sql  
- `scripts/seed-skills.ts` - Obsolete, use INSERT_COMPANY_SKILLS.sql

### Old User Seed Scripts (replaced by RECOVERY_FROM_AUTH_USERS.sql)
- `scripts/seed-users.ts` - Obsolete, auth.users is source of truth now
- `scripts/create-test-user.sql` - Obsolete, used for old testing
- `scripts/create-prats-user.sql` - User-specific, no longer needed

### Old Admin Scripts (replaced by simple UPDATE queries)
- `scripts/admin-setup.ts` - Obsolete
- `scripts/set-admin.js` - Obsolete
- `scripts/set-admin-role.ts` - Obsolete, just use UPDATE query
- `scripts/set-admin-role.sql` - Obsolete, just use UPDATE query

### Old Migration Scripts (replaced by 004 migrations)
- `scripts/migrate-schema.sql` - Obsolete
- `scripts/user-schema-refactor.sql` - Obsolete
- `scripts/run-migration.ts` - Obsolete
- `scripts/run-skill-migration.ts` - Obsolete

### Development/Test Scripts (keep or delete as needed)
- `scripts/check-stats.ts` - Keep if useful for analytics
- `scripts/check-users.sh` - Keep if useful for debugging
- `scripts/test-mock-login.sh` - Keep if useful for testing
- `scripts/verify-rls-policies.ts` - Keep if useful for verification
- `scripts/check-auth-users.sql` - Keep, useful for checking auth.users

### Old Schema Scripts
- `scripts/add-is-active-column.ts` - Obsolete
- `scripts/add-skill-active-column.sql` - Obsolete
- `scripts/add-slack-id.js` - Feature-specific, keep if using Slack integration
- `scripts/clear-skills.ts` - Dangerous, keep but use carefully
- `scripts/update-manager-role.js` - Obsolete, handled by DB trigger now
- `scripts/update-manager-role.ts` - Obsolete, handled by DB trigger now

## ✅ Safe to Delete (Total: 15 files)

```bash
# Navigate to project root
cd /Users/yoann/SkillTracker

# Delete obsolete scripts
rm scripts/add-project-management-skills.js
rm scripts/add-web-analytics-skills.js
rm scripts/seed-skills.ts
rm scripts/seed-users.ts
rm scripts/create-test-user.sql
rm scripts/create-prats-user.sql
rm scripts/admin-setup.ts
rm scripts/set-admin.js
rm scripts/set-admin-role.ts
rm scripts/set-admin-role.sql
rm scripts/migrate-schema.sql
rm scripts/user-schema-refactor.sql
rm scripts/run-migration.ts
rm scripts/run-skill-migration.ts
rm scripts/add-is-active-column.ts
rm scripts/add-skill-active-column.sql
rm scripts/update-manager-role.js
rm scripts/update-manager-role.ts
```

## 🔧 Modern Replacements

| Old Script | New Replacement |
|-----------|----------------|
| `seed-skills.ts` | `INSERT_COMPANY_SKILLS.sql` |
| `seed-users.ts` | `RECOVERY_FROM_AUTH_USERS.sql` |
| `set-admin-role.*` | `UPDATE user_profiles SET role = 'admin' WHERE email = 'x@monks.com';` |
| `migrate-schema.sql` | `migrations/004_clean_auth_rebuild_FIXED.sql` |
| `update-manager-role.*` | Automatic via `auto_assign_manager_role()` trigger |

## 📁 Keep These Files

- `scripts/check-stats.ts` - Useful analytics script
- `scripts/check-users.sh` - Useful debugging tool
- `scripts/test-mock-login.sh` - Useful for testing
- `scripts/verify-rls-policies.ts` - Useful for verification
- `scripts/check-auth-users.sql` - Useful for checking auth state
- `scripts/clear-skills.ts` - Dangerous but sometimes needed
- `scripts/add-slack-id.js` - Keep if Slack integration is used

## 🎯 After Cleanup

Your `/scripts` directory will be lean and modern:
- Analytics/debugging tools
- Recovery scripts (in root)
- Migration scripts (in /migrations)

**Total space saved:** ~80KB of obsolete code
**Mental clarity:** ∞ (no more confusion about which scripts to use!)
