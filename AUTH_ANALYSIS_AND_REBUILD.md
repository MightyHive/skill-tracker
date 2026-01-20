# Authentication System Analysis & Rebuild Plan

## 🔍 Current State Analysis

### Authentication Stack
- **Frontend Auth**: Supabase Client (`@supabase/ssr` v0.8.0)
- **Backend Auth**: Supabase Server Client + Service Role Client
- **OAuth Providers**: Google OAuth + OneLogin SSO
- **Session Management**: Cookie-based (Supabase handles this)
- **User Data**: Stored in `user_profiles` table (Postgres/Supabase)
- **Authorization**: Row Level Security (RLS) policies

### Current Architecture Flow
```
1. User visits login page → `/app/login/page.tsx`
2. Clicks "Sign in with Google" or "OneLogin SSO" 
3. Redirected to OAuth provider
4. Provider redirects back to → `/app/auth/callback/route.ts`
5. Callback exchanges code for session
6. Middleware (`/middleware.ts`) validates session on every request
7. User profile loaded from DB using service client
```

---

## 🚨 IDENTIFIED PROBLEMS & RISKS

### Critical Issues (🔴 HIGH PRIORITY)

#### 1. **RLS Circular Dependency** (PARTIALLY FIXED)
**Status**: Attempted fix with migration 003, but fundamental issues remain

**Problem**: 
```sql
-- This creates infinite recursion:
CREATE POLICY "Profiles readable by self or admins" ON user_profiles
FOR SELECT USING (
  id = auth.uid()::TEXT 
  OR EXISTS (
    -- This queries user_profiles WHILE checking user_profiles policy!
    SELECT 1 FROM user_profiles WHERE id = auth.uid()::TEXT AND role = 'admin'
  )
);
```

**Why Migration 003 is Incomplete**:
- Creates `public.get_user_role()` helper function with `SECURITY DEFINER`
- BUT: The function still queries `user_profiles` table which has RLS enabled
- The `SECURITY DEFINER` only helps if the function owner has bypass privileges
- The function is created in `public` schema (not `auth` schema) which limits its effectiveness

**Real-World Impact**:
- Login redirect loops
- 500 errors when loading profiles
- Database query failures
- Intermittent authentication failures

**Root Cause**: Mixing RLS with role-based access control in policies that check themselves

---

#### 2. **UUID vs TEXT Type Mismatch** (🔴 CRITICAL)
**Problem**: Database uses `TEXT` for user IDs, but Supabase auth uses `UUID`

```sql
-- Database Schema
CREATE TABLE user_profiles (
  id TEXT PRIMARY KEY,  -- ❌ Should be UUID
  ...
);
```

```sql
-- RLS Policies everywhere
id = auth.uid()::TEXT  -- ❌ Type casting everywhere is a red flag
```

**Why This is Bad**:
- `auth.uid()` returns UUID natively
- Constant type casting adds overhead
- Potential for bugs if casting fails
- Violates database best practices
- Makes foreign key relationships fragile

---

#### 3. **Mixed Authentication Paradigms** (🔴 CRITICAL)
**Problem**: The app tries to use 3 different auth patterns simultaneously:

1. **Supabase Auth** (Primary) - Cookie-based sessions
2. **NextAuth** (Abandoned) - `.env.local` still has `NEXTAUTH_SECRET` and `NEXTAUTH_URL`
3. **Custom Session Logic** - `getUserSession()` manually queries profiles table

**Evidence**:
```bash
# .env.local (lines 10-11)
NEXTAUTH_SECRET=PHeRR0c78DQBU8bg7Bpy2bxgD+ABQcH9Uj9JR/j8GcI=
NEXTAUTH_URL=https://skill-tracker-eosin.vercel.app
```

But there's no NextAuth implementation! The `[...nextauth]` folder is **empty**.

**Risk**: Confusion, unused code, and potential security vulnerabilities from mixed patterns

---

#### 4. **Service Client Bypass of RLS** (🟡 MEDIUM RISK)
**Problem**: The app uses service role client to bypass RLS policies

```typescript
// lib/supabase-server.ts
export function createServiceClient() {
    return createSupabaseClient(supabaseUrl, supabaseServiceKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    });
}
```

**Why This is Problematic**:
- Service client bypasses ALL RLS policies
- Used in `getUserSession()` to fetch profile data
- If misused, could expose all user data
- Creates two different data access patterns (RLS vs no RLS)
- Hard to audit who accessed what

**Better Approach**: Fix RLS policies so service client isn't needed for basic operations

---

#### 5. **Impersonation Feature Security Risk** (🟡 MEDIUM RISK)
**Found in**: `lib/supabase-server.ts` lines 49-75

```typescript
const impersonatedUserId = cookieStore.get("impersonated_user_id")?.value;
const actualAdminId = cookieStore.get("actual_admin_id")?.value;
```

**Problems**:
- Stores impersonation state in cookies (can be tampered with)
- No cryptographic signature to prevent forgery
- No audit trail of impersonation actions
- No time limit on impersonation sessions
- Admin could forget they're impersonating

**Security Risk**: If cookies are stolen/forged, attacker could impersonate any user

---

#### 6. **Missing Email Domain Validation** (🔴 CRITICAL)
**Problem**: Login page shows "Only @monks.com email addresses are allowed" but there's NO enforcement

**Evidence**:
```typescript
// app/login/page.tsx
const handleGoogleSignIn = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo,
            queryParams: {
                access_type: 'offline',
                prompt: 'consent',
            },
        }
    });
    // ❌ NO email validation!
};
```

**Risk**: Anyone with a Google account can sign in, not just @monks.com users

---

#### 7. **Middleware Performance Issues** (🟡 MEDIUM RISK)
**Problem**: Middleware runs on EVERY request and calls `getUser()`

```typescript
// middleware.ts
const { data: { user } } = await supabase.auth.getUser();
```

**Issues**:
- `getUser()` makes a network call to Supabase on every request
- Runs for static assets initially (partially fixed in config)
- No caching of auth status
- Performance bottleneck for high-traffic apps

---

#### 8. **Profile Auto-Creation Race Condition** (🟡 MEDIUM RISK)
**Found in**: `lib/supabase-server.ts` lines 84-107

```typescript
// If profile doesn't exist, create it
if (profileError || !profile) {
    const { data: newProfile } = await serviceSupabase
        .from("user_profiles")
        .insert({
            id: user.id,
            email: user.email!,
            // ... create profile
        });
}
```

**Problem**: 
- No transaction wrapping
- Multiple concurrent logins from same user could create duplicate profiles
- No unique constraint beyond primary key
- Error handling is weak (just returns null on failure)

---

#### 9. **Inconsistent Error Handling** (🟡 MEDIUM RISK)
**Examples**:
```typescript
// middleware.ts - logs but doesn't handle
log(`🚫 Redirecting to login`);

// auth/callback/route.ts - logs with logger but inconsistent
logger.error("Failed to exchange code for session");

// login/page.tsx - uses toast but no logging
toast.error("Failed to sign in with Google");
```

**Problem**: No centralized error tracking, inconsistent logging, hard to debug production issues

---

#### 10. **Development Logging in Production** (🟡 MEDIUM RISK)
```typescript
// middleware.ts
const isDev = process.env.NODE_ENV === 'development';
const log = (...args: unknown[]) => {
    if (isDev) console.log('🔐 [MIDDLEWARE]', ...args);
};
```

**Problem**: 
- Logs sensitive auth data (cookie names, user IDs, emails)
- Console.log statements throughout codebase
- No structured logging for production monitoring
- Hard to trace issues in production

---

### Architectural Flaws (🔵 DESIGN ISSUES)

#### 11. **No Email Verification Flow**
- Users can sign in without verifying email
- No confirmation emails sent
- Risk of typosquatting attacks

#### 12. **No Session Refresh Logic**
- Sessions can expire without warning
- No token refresh UI
- User forced to re-login abruptly

#### 13. **No Rate Limiting on Auth Endpoints**
- Login endpoint unprotected
- Open to brute force attacks
- No CAPTCHA or similar protection

#### 14. **Hardcoded Redirect URLs**
```typescript
const redirectTo = typeof window !== "undefined"
    ? `${window.location.origin}/auth/callback`
    : undefined;
```
- Will break in non-standard deployments
- No environment-based configuration

---

## ✅ CLEAN REBUILD PLAN

### Phase 1: Database Schema Cleanup

**Goals**:
1. ✅ Convert all `TEXT` IDs to proper `UUID`
2. ✅ Fix RLS policies to eliminate circular dependencies
3. ✅ Add proper indexes for performance
4. ✅ Add email domain enforcement at DB level
5. ✅ Create audit tables for security events

**New Schema Principles**:
- Use native UUID types
- Simple, non-recursive RLS policies
- Separate admin checks into dedicated function in `auth` schema
- Add unique constraints for data integrity

---

### Phase 2: Simplify Authentication Stack

**Remove**:
- ❌ NextAuth references (unused)
- ❌ Service client bypass pattern (fix RLS instead)
- ❌ Impersonation via cookies (replace with DB-based sessions)
- ❌ Manual profile queries in getUserSession

**Keep**:
- ✅ Supabase Auth (primary)
- ✅ Google OAuth
- ✅ OneLogin SSO
- ✅ Middleware for route protection

**Add**:
- ✅ Email domain validation middleware
- ✅ Proper session refresh handling
- ✅ Structured error logging
- ✅ Auth event audit trail

---

### Phase 3: Security Hardening

**Implement**:
1. ✅ Email domain validation on backend
2. ✅ Email verification required
3. ✅ Rate limiting on auth endpoints
4. ✅ CSRF protection for auth callbacks
5. ✅ Secure admin impersonation (DB-based with audit)
6. ✅ Session timeout warnings
7. ✅ Suspicious login detection

---

### Phase 4: Developer Experience

**Improvements**:
1. ✅ Clear error messages
2. ✅ Proper TypeScript types for auth state
3. ✅ Auth state React context
4. ✅ Reusable auth hooks
5. ✅ Better dev mode debugging (without exposing in prod)
6. ✅ Migration guide for existing users

---

## 🎯 IMPLEMENTATION CHECKLIST

### Database (SQL)
- [ ] Create new schema with UUID types
- [ ] Create proper RLS helper function in auth schema
- [ ] Add email domain check constraint
- [ ] Create audit_events table
- [ ] Create admin_impersonation_sessions table
- [ ] Add indexes for performance
- [ ] Write migration script
- [ ] Write rollback script

### Backend (API Routes)
- [ ] Clean up auth callback route
- [ ] Add email validation endpoint
- [ ] Add session refresh endpoint
- [ ] Add rate limiting middleware
- [ ] Remove service client from getUserSession
- [ ] Implement proper error handling

### Frontend (Components)
- [ ] Create AuthContext provider
- [ ] Create useAuth hook
- [ ] Add email verification UI
- [ ] Add session timeout warning
- [ ] Improve login error messages
- [ ] Add loading states

### Middleware
- [ ] Optimize auth checks (reduce network calls)
- [ ] Add email domain validation
- [ ] Improve public path detection
- [ ] Add better logging

### Security
- [ ] Add CSRF tokens
- [ ] Implement rate limiting
- [ ] Add email verification requirement
- [ ] Create secure impersonation system
- [ ] Add audit logging

### Testing
- [ ] Test login flow
- [ ] Test email validation
- [ ] Test session refresh
- [ ] Test RLS policies
- [ ] Test admin access
- [ ] Test rate limiting

---

## 🚀 EXPECTED OUTCOMES

After rebuild:
1. ✅ **No more login loops** - Fixed RLS circular dependency
2. ✅ **Better security** - Email validation, rate limiting, audit trail
3. ✅ **Better performance** - Optimized middleware, proper indexes
4. ✅ **Better DX** - Clear types, reusable hooks, better errors
5. ✅ **Production-ready** - Proper logging, monitoring, error handling
6. ✅ **Maintainable** - Single auth paradigm, clean code, good documentation

---

## 📝 NOTES

- Current system has been "patched" multiple times (see URGENT_LOGIN_FIX.md, PRODUCTION_LOGIN_FX.md)
- Migration 003 attempted to fix RLS but didn't fully solve the root cause
- The authenticate system works "sometimes" which is worse than fully broken
- A clean rebuild following best practices is the safest path forward
