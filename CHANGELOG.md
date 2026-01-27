# Changelog

All notable changes to the Skill Tracker project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-01-27

### 🎉 Initial Release

First production-ready version of the Skill Tracker application.

### ✨ Features

#### **User Management**
- User authentication via Google OAuth
- Automatic profile creation on first login
- Profile enrichment from BigQuery employee data
- Role-based access control (Admin, Manager, Team Member)
- Automatic manager role assignment based on organizational hierarchy
- User impersonation for admins

#### **Skills Management**
- Comprehensive skill catalog with categories
- Self-assessment of skill proficiency (1-4 scale)
- "Want to learn" skill tracking
- Certification tracking and file uploads
- Skill search and filtering

#### **Team Features**
- Manager view with team member visibility
- Organizational hierarchy visualization
- Team compliance tracking
- Regional statistics (NAMER, EMEA, LATAM, APAC)

#### **Find People**
- Search for people by skills
- Filter by proficiency level
- Regional filtering
- Slack integration for contacting users

#### **Profile Pages**
- Personal skill overview
- Certification management
- Profile completeness tracking
- Quick actions for skill updates

#### **Admin Features**
- User management (create, edit, delete, impersonate)
- Skill catalog management
- Bulk user import from CSV
- System statistics and analytics

### 🔧 Technical Features

#### **Database**
- PostgreSQL with Row Level Security (RLS)
- BigQuery integration for employee data
- Automated migrations system
- Foreign data wrappers for BigQuery

#### **Authentication**
- Supabase Auth with Google OAuth
- Secure session management
- Domain restriction (@monks.com)
- Impersonation with audit trail

#### **Performance**
- Server-side rendering with Next.js 15
- Optimized database queries
- Efficient data caching
- Responsive UI with Tailwind CSS

#### **Security**
- Row Level Security on all tables
- Secure function execution (SECURITY DEFINER)
- Audit logging for sensitive actions
- Environment variable validation

### 🗃️ Database Schema

#### **Core Tables**
- `user_profiles` - User information and metadata
- `skill_catalog` - Master list of skills
- `user_skills` - User skill assessments
- `user_certifications` - Certification records
- `audit_events` - Security audit trail
- `admin_impersonation_sessions` - Impersonation tracking

#### **BigQuery Integration**
- `remote_employee_data` - Foreign table for employee data
- Automatic profile enrichment on login
- Manager relationship linking

### 📋 Migrations

Includes 12 production migrations:
1. Auto-create profiles on signup
2. Auto-assign manager roles
3. Fix RLS circular dependencies
4. Clean authentication rebuild
5. Fix proficiency nullable constraint
6. Allow viewing all profiles
7. Seed company users
8. BigQuery user enrichment
9. Login enrichment
10. Add manager name field
11. Fix BigQuery LOWER() compatibility
12. Auto manager role assignment

### 🛠️ Utilities

#### **Production Scripts**
- `PATCH_enrich_all_users.sql` - Bulk profile enrichment
- `PATCH_fix_manager_relationships.sql` - Fix manager links
- `FIX_manager_roles_function.sql` - Update manager role function
- `TEST_manager_role_assignment.sql` - Test role assignment
- `cleanup-user-data.sql/ts` - Data cleanup utilities
- `seed-company-users.sql/ts` - User seeding
- `verify-rls-policies.ts` - Security verification
- `verify-user-data.ts` - Data verification

### 📚 Documentation

- `README.md` - Project overview and quick start
- `SETUP.md` - Detailed setup instructions
- `AUTO_ENRICH_ON_LOGIN.md` - Profile enrichment feature
- `AUTO_MANAGER_ROLE_ASSIGNMENT.md` - Manager role automation
- `BIGQUERY_ENRICHMENT_SETUP.md` - BigQuery integration guide
- `BIGQUERY_QUICK_REFERENCE.md` - BigQuery reference
- `SECURITY_REVIEW_REPORT.md` - Security documentation

### 🐛 Bug Fixes

- Fixed BigQuery LOWER() function incompatibility
- Fixed manager role assignment type mismatch
- Fixed profile enrichment on login
- Fixed manager relationship linking
- Fixed RLS circular dependencies
- Fixed email domain constraints

### 🔒 Security

- Implemented comprehensive Row Level Security
- Added audit logging for admin actions
- Secured impersonation with session tokens
- Validated all environment variables
- Removed TLS certificate bypass (development only)

### ♻️ Cleanup

- Archived 73 diagnostic/development files
- Organized project structure for production
- Removed duplicate and obsolete files
- Created comprehensive archive documentation

### 📦 Dependencies

**Core:**
- Next.js 15.1.4
- React 19.0.0
- TypeScript 5.x

**Database:**
- Supabase (PostgreSQL + Auth)
- BigQuery (via Foreign Data Wrapper)

**UI:**
- Tailwind CSS 3.4.1
- Radix UI components
- Lucide React icons

**Utilities:**
- date-fns
- papaparse (CSV parsing)
- zod (validation)

### 🚀 Deployment

Ready for production deployment with:
- Environment variable configuration
- Database migrations
- BigQuery integration
- Google OAuth setup

### 📝 Notes

This release represents a stable, production-ready version of the Skill Tracker application with comprehensive features for skill management, team collaboration, and organizational insights.

---

## [Unreleased]

### Planned Features
- Advanced analytics dashboard
- Skill gap analysis
- Learning path recommendations
- Integration with learning platforms
- Mobile app support

---

**For detailed migration history and troubleshooting, see `/archive/` directory.**
