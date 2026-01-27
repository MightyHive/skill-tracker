# 📦 Archive Directory

This directory contains files from the development and debugging phase that are no longer needed for production but are kept for reference.

## 📁 Directory Structure

```
/archive/
├── diagnostic-scripts/      # SQL and TypeScript scripts used for debugging
├── troubleshooting-guides/  # Markdown guides for fixing specific issues
└── old-migrations/          # Deprecated or superseded migration files
```

## 🗂️ Contents

### **diagnostic-scripts/** (34 files)

Scripts created during development to diagnose and fix specific issues:

- **Enrichment diagnostics:** Scripts to debug profile enrichment from BigQuery
- **Manager relationship fixes:** Scripts to fix manager linking issues
- **User-specific fixes:** Scripts to fix individual user profiles (Prats, Vivian, Yoann)
- **Function fixes:** Scripts to fix database functions
- **Testing scripts:** Scripts to test various features

### **troubleshooting-guides/** (35 files)

Documentation created while solving specific problems:

- **Authentication guides:** Guides for fixing auth issues
- **BigQuery guides:** Guides for BigQuery integration
- **Cleanup guides:** Guides for data cleanup
- **Fix guides:** Step-by-step guides for specific fixes
- **Recovery guides:** Data recovery procedures

### **old-migrations/** (8 files)

Migration files that have been superseded or are no longer needed:

- **Rollback scripts:** Migration rollback procedures
- **Fixed versions:** Updated versions of migrations
- **Verification scripts:** Scripts to verify migration status

## ⚠️ Important Notes

1. **Do not use these files in production** - They are for reference only
2. **Git history preserved** - All changes are in git history
3. **Safe to delete** - If needed, these can be removed entirely
4. **Context preserved** - Useful for understanding how issues were solved

## 📚 For Production Use

See the main project directories:
- `/scripts/` - Production-ready utility scripts
- `/migrations/` - Active database migrations
- Root directory - Current documentation

---

**Last Updated:** 2026-01-27  
**Archive Created For:** Version 1.0 Release
