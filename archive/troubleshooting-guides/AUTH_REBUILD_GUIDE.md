# Authentication System Rebuild - Implementation Guide

## 🎯 Overview

This is a **complete rebuild** of the authentication system from scratch. The new system fixes all critical issues identified in the previous implementation, including:

- ✅ UUID-based user IDs (no more TEXT casting)
- ✅ Fixed RLS circular dependencies
- ✅ Email domain validation (@monks.com only)
- ✅ Secure audit logging
- ✅ DB-based impersonation (no cookie tampering)
- ✅ Removed service client bypass pattern
- ✅ Clean, maintainable code following best practices

## 📋 Migration Steps

### Step 1: Backup Your Database

**CRITICAL**: Before proceeding, backup your current database!

```sql
-- In Supabase SQL Editor or via CLI
-- Dashboard → Database → Backups → Create New Backup
```

Or export via CLI:
```bash
supabase db dump -f backup_$(date +%Y%m%d_%H%M%S).sql
```

### Step 2: Export Existing User Data (if applicable)

If you have existing users, export their data first:

```sql
-- Export user profiles
COPY (
  SELECT 
    id, email, name, image, role, title, team, 
    department, country, region, manager_id, 
    profile_completeness, created_at
  FROM user_profiles
) TO '/tmp/user_profiles_backup.csv' WITH CSV HEADER;
```

**Note**: You'll need to transform TEXT IDs to UUIDs during import. Make sure each ID matches a UUID from `auth.users`.

### Step 3: Run Database Migrations

#### Option A: Clean Install (No Existing Data)

1. Open Supabase SQL Editor
2. Copy and paste `migrations/004_clean_auth_rebuild.sql`
3. Execute the entire script
4. Verify success (should see "Migration 004 completed successfully!")

#### Option B: Migration with Existing Data

If you have existing data, you'll need to:

1. Map your existing TEXT user IDs to the UUIDs in `auth.users`
2. Run `migrations/004_clean_auth_rebuild.sql`
3. Manually insert your users using the template in `migrations/004_data_migration.sql`

### Step 4: Create Your First Admin User

After migration, create at least one admin user:

```sql
-- Find your user ID
SELECT id, email FROM auth.users WHERE email = 'your.email@monks.com';

-- Set as admin
UPDATE user_profiles 
SET role = 'admin' 
WHERE id = 'your-uuid-here'::UUID;
```

### Step 5: Verify Database Changes

Run these verification queries:

```sql
-- Check tables exist with correct types
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name IN ('user_profiles', 'audit_events', 'admin_impersonation_sessions')
  AND column_name LIKE '%id%'
ORDER BY table_name, ordinal_position;

-- Should show UUID for all ID columns (not TEXT)

-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('user_profiles', 'user_skills', 'skill_catalog', 'user_certifications')
ORDER BY tablename;

-- All should show rowsecurity = true

-- Check helper functions exist
SELECT 
  routine_name,
  routine_schema
FROM information_schema.routines
WHERE routine_name IN ('is_admin', 'is_manager', 'handle_new_user')
ORDER BY routine_schema, routine_name;

-- Test RLS policies
SELECT auth.is_admin(auth.uid()) AS am_i_admin;
```

### Step 6: Update Environment Variables

Ensure your `.env.local` has:

```bash
# Required
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key  # Still needed for some admin operations

# Email domain restriction
ALLOWED_EMAIL_DOMAIN=monks.com

# OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
NEXT_PUBLIC_ONELOGIN_DOMAIN=monks.onelogin.com
```

**Remove these (no longer used)**:
```bash
# ❌ DELETE THESE
NEXTAUTH_SECRET=...
NEXTAUTH_URL=...
```

### Step 7: Deploy Code Changes

The code changes are already complete in:
- `lib/supabase-server.ts` - Removed service client dependency
- `middleware.ts` - Added email validation
- `app/login/page.tsx` - Better error handling
- `app/auth/callback/route.ts` - Audit logging added
- `types/index.ts` - Already UUID-compatible

Deploy these files to your production environment.

### Step 8: Test Authentication Flow

#### Test 1: Sign Up (New User)

1. Open app in incognito window
2. Click "Sign in with Google"
3. Use a @monks.com email
4. Should successfully create account and redirect to home
5. **Verify**: Check `user_profiles` table - user should exist
6. **Verify**: Check `audit_events` - should see `login_success` event

#### Test 2: Invalid Domain Rejection

1. Try to sign in with non-@monks.com email
2. Should be rejected with error message
3. Should redirect to login with error

#### Test 3: RLS Policies

```sql
-- As admin user, test you can see all profiles
SELECT COUNT(*) FROM user_profiles;

-- As regular user, test you only see your own profile
-- (Use Supabase's "Run as" feature or test in app)
```

#### Test 4: Audit Logging

```sql
-- Check audit events are being logged
SELECT 
  event_type,
  user_id,
  created_at,
  metadata
FROM audit_events
ORDER BY created_at DESC
LIMIT 10;
```

---

## 🔧 Technical Details

### Database Schema Changes

#### New Tables

1. **`user_profiles`**
   - ✅ Changed `id` from `TEXT` to `UUID`
   - ✅ Added `email_verified` boolean
   - ✅ Added `last_login_at` timestamp
   - ✅ Added email domain constraint
   - ✅ Added `employee_id` for HR integration

2. **`audit_events`** (NEW)
   - Tracks all security-relevant events
   - Includes IP address, user agent
   - Flexible JSONB metadata field

3. **`admin_impersonation_sessions`** (NEW)
   - Secure, DB-based impersonation
   - Cryptographic session tokens
   - Full audit trail

#### New Functions

1. **`auth.is_admin(UUID)`** - Check if user is admin (bypasses RLS)
2. **`auth.is_manager(UUID)`** - Check if user is manager (bypasses RLS)
3. **`auth.handle_new_user()`** - Auto-create profile on signup
4. **`auto_assign_manager_role()`** - Auto-promote users to manager
5. **`get_all_reports(UUID)`** - Recursive hierarchy query (updated for UUID)

### RLS Policy Changes

**Before** (Circular Dependency):
```sql
CREATE POLICY "read_profiles" ON user_profiles
FOR SELECT USING (
  id = auth.uid()::TEXT 
  OR EXISTS (
    -- BAD: Queries user_profiles WHILE checking user_profiles policy!
    SELECT 1 FROM user_profiles WHERE id = auth.uid()::TEXT AND role = 'admin'
  )
);
```

**After** (No Circular Dependency):
```sql
CREATE POLICY "user_profiles_select" ON user_profiles
FOR SELECT USING (
  auth.uid() = id  -- Own profile
  OR auth.is_admin(auth.uid())  -- ✅ Uses helper function (no recursion)
  OR EXISTS (  -- Managers see their downline
    SELECT 1 FROM get_all_reports(auth.uid()) r WHERE r.user_id = user_profiles.id
  )
);
```

### Code Architecture

#### Authentication Flow

```
┌─────────────┐
│ User visits │
│  /login     │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│ Click Google    │
│ or OneLogin     │
└──────┬──────────┘
       │
       ▼
┌──────────────────┐      ┌────────────────┐
│ OAuth Provider   │─────▶│ /auth/callback │
│ (Google/OneLogin)│      └────────┬───────┘
└──────────────────┘               │
                                   │ 1. Exchange code for session
                                   │ 2. Validate email domain
                                   │ 3. Log audit event
                                   │ 4. Redirect to app
                                   ▼
                            ┌──────────────┐
                            │ Middleware   │
                            │ checks auth  │
                            └──────┬───────┘
                                   │
                                   ▼
                            ┌──────────────┐
                            │ App renders  │
                            │ with session │
                            └──────────────┘
```

#### Removed Patterns

❌ **Service Client Bypass**
```typescript
// OLD (BAD)
const serviceSupabase = createServiceClient(); // Bypasses RLS
const { data } = await serviceSupabase.from('user_profiles').select('*');
```

✅ **New (GOOD)**
```typescript
// NEW - Uses proper RLS
const supabase = await createClient();
const { data } = await supabase.from('user_profiles').select('*');
// RLS policies handle access control
```

❌ **Cookie-Based Impersonation**
```typescript
// OLD (INSECURE)
cookies.set("impersonated_user_id", targetUserId); // Can be forged!
```

✅ **New (SECURE)**
```typescript
// NEW - DB-based with cryptographic tokens
await supabase.from('admin_impersonation_sessions').insert({
  admin_id: adminId,
  target_user_id: targetUserId,
  session_token: generateSecureToken(), // Crypto-secure
  is_active: true
});
```

---

## 🔒 Security Improvements

### Email Domain Validation

**3-Layer Protection**:

1. **Google OAuth Level**: `hd: 'monks.com'` parameter
2. **Auth Callback**: Validates email domain, signs out if invalid
3. **Middleware**: Double-checks on every request

### Audit Logging

All security events are logged:
- User login/logout
- Role changes
- Profile updates
- Impersonation start/end
- Failed authentication attempts

### RLS Best Practices

- ✅ No circular dependencies
- ✅ Helper functions use `SECURITY DEFINER` properly
- ✅ Separate policies for SELECT/INSERT/UPDATE/DELETE
- ✅ Admin checks don't trigger recursive queries

---

## 🚨 Troubleshooting

### Issue: "Only @monks.com emails allowed" error

**Solution**: This is working as intended! Only monks.com emails can sign in.

If you need to test with a different domain:
1. Update `ALLOWED_EMAIL_DOMAIN` in `.env.local`
2. Update email constraint in database:
   ```sql
   ALTER TABLE user_profiles DROP CONSTRAINT email_domain_check;
   ALTER TABLE user_profiles ADD CONSTRAINT email_domain_check 
     CHECK (email LIKE '%@yourdomain.com');
   ```

### Issue: "Function auth.is_admin does not exist"

**Solution**: Migration didn't complete. Re-run migration 004.

### Issue: Can't see other users (even as admin)

**Solution**: Check RLS policies are correctly applied:

```sql
-- Verify you're admin
SELECT role FROM user_profiles WHERE id = auth.uid();

-- Test admin function
SELECT auth.is_admin(auth.uid());

-- List all policies
SELECT * FROM pg_policies WHERE tablename = 'user_profiles';
```

### Issue: No admin users exist

**Solution**: Manually promote a user:

```sql
UPDATE user_profiles 
SET role = 'admin' 
WHERE email = 'your.email@monks.com';
```

---

## 📊 Monitoring & Maintenance

### Check Audit Logs

```sql
-- Recent logins
SELECT 
  user_id,
  metadata->>'email' as email,
  ip_address,
  created_at
FROM audit_events
WHERE event_type = 'login_success'
ORDER BY created_at DESC
LIMIT 20;

-- Failed auth attempts
SELECT 
  metadata->>'email' as attempted_email,
  ip_address,
  COUNT(*) as attempts
FROM audit_events
WHERE event_type = 'login_failed'
  AND created_at > NOW() - INTERVAL '24 hours'
GROUP BY attempted_email, ip_address
ORDER BY attempts DESC;
```

### Check Active Impersonations

```sql
SELECT 
  a.name as admin_name,
  a.email as admin_email,
  t.name as target_name,
  t.email as target_email,
  i.started_at,
  i.ip_address
FROM admin_impersonation_sessions i
JOIN user_profiles a ON i.admin_id = a.id
JOIN user_profiles t ON i.target_user_id = t.id
WHERE i.is_active = TRUE
ORDER BY i.started_at DESC;
```

### Cleanup Old Audit Logs

```sql
-- Delete audit logs older than 90 days
DELETE FROM audit_events 
WHERE created_at < NOW() - INTERVAL '90 days';
```

---

## ✅ Checklist

After migration, verify:

- [ ] Database migration completed successfully
- [ ] At least one admin user exists
- [ ] Can sign in with @monks.com email
- [ ] Cannot sign in with non-@monks.com email
- [ ] RLS policies are working (admin sees all, user sees own)
- [ ] Audit events are being logged
- [ ] Old NextAuth env vars removed
- [ ] Code deployed to production
- [ ] Tested login flow in production
- [ ] Backup of old database created

---

## 📚 Additional Resources

- **Supabase RLS Docs**: https://supabase.com/docs/guides/auth/row-level-security
- **UUID Best Practices**: https://www.postgresql.org/docs/current/datatype-uuid.html
- **Security Definer Functions**: https://www.postgresql.org/docs/current/sql-createfunction.html

---

## 🆘 Need Help?

If you encounter issues:

1. Check the troubleshooting section above
2. Review audit_events table for errors
3. Check Supabase logs in dashboard
4. Verify all migration steps were completed
5. Test with a fresh incognito window

**Rollback**: If needed, use `migrations/004_rollback.sql` to revert to old schema.

---

**Remember**: This is a complete rebuild. Take your time with migration and test thoroughly before going to production!
