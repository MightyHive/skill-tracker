# SkillTracker - Code Quality & Security Implementation Plan

**Created**: 2026-01-16  
**Status**: Not Started  
**Total Estimated Effort**: 32-40 developer days

---

## 📋 Implementation Overview

This plan addresses 30 identified issues across security, code quality, architecture, and documentation. Work is organized into 4 phases based on priority and dependencies.

---

## 🔴 PHASE 1: Critical Security & Stability (Week 1)

**Goal**: Eliminate critical security vulnerabilities and ensure production stability  
**Estimated Effort**: 3-5 days  
**Dependencies**: None  
**Must Complete Before**: Any production deployment

### Task 1.1: Remove Development TLS Bypass
**Priority**: CRITICAL  
**Effort**: 1 hour  
**Issue**: #1 - `NODE_TLS_REJECT_UNAUTHORIZED` in next.config.mjs

**Acceptance Criteria**:
- [ ] Remove lines 2-4 from `next.config.mjs`
- [ ] Fix underlying SSL certificate issues for Google Fonts in development
- [ ] Add instructions to README for local SSL cert installation if needed
- [ ] Verify production build succeeds
- [ ] Test local development still works

**Files to Modify**:
- `next.config.mjs`
- `README.md` or `SETUP.md`

**Testing**:
```bash
npm run build
npm run dev
```

---

### Task 1.2: Verify & Document Migration 003 Status
**Priority**: CRITICAL  
**Effort**: 2 hours  
**Issue**: #2 - RLS circular dependency fix

**Acceptance Criteria**:
- [ ] Create migration tracking table in database
- [ ] Verify migration 003 applied to all environments (dev, staging, prod)
- [ ] Document migration status in `migrations/MIGRATION_STATUS.md`
- [ ] Add SQL to check if migration has been applied
- [ ] Create rollback script for migration 003 (safety)

**Files to Create**:
- `migrations/MIGRATION_STATUS.md`
- `migrations/verify-migrations.sql`
- `migrations/003_rollback.sql`

**SQL to Add**:
```sql
-- Check if migration 003 is applied
SELECT EXISTS (
  SELECT 1 FROM pg_proc 
  WHERE proname = 'get_user_role' 
  AND pronamespace = 'public'::regnamespace
) as migration_003_applied;
```

---

### Task 1.3: Replace Console.log with Logger
**Priority**: CRITICAL  
**Effort**: 30 minutes  
**Issue**: #3 - Console statements in auth callback

**Acceptance Criteria**:
- [ ] Replace all `console.log` in `app/auth/callback/route.ts` with `logger.*`
- [ ] Import logger from `@/lib/utils`
- [ ] Verify no ESLint warnings remain
- [ ] Test auth flow works in both dev and production modes

**Files to Modify**:
- `app/auth/callback/route.ts`

**Code Change**:
```typescript
// Before
console.log("Auth Callback Hit:", request.url);

// After
import { logger } from "@/lib/utils";
logger.info("Auth Callback Hit:", request.url);
```

---

### Task 1.4: Add Input Validation to API Routes
**Priority**: CRITICAL  
**Effort**: 2 days  
**Issue**: #25 - No input validation schema

**Acceptance Criteria**:
- [ ] Create Zod schemas for all API route inputs in `lib/validation/`
- [ ] Add validation middleware/helper function
- [ ] Apply validation to all POST/PATCH/PUT endpoints
- [ ] Return 400 with clear error messages for validation failures
- [ ] Add unit tests for validation schemas

**Files to Create**:
- `lib/validation/profile.ts`
- `lib/validation/skills.ts`
- `lib/validation/certifications.ts`
- `lib/validation/admin.ts`
- `lib/validation/index.ts` (export all)

**Example Schema**:
```typescript
// lib/validation/profile.ts
import { z } from "zod";

export const updateProfileSchema = z.object({
  title: z.string().max(100).optional(),
  team: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  region: z.enum(["NAMER", "EMEA", "LATAM", "APAC"]).optional(),
  employee_id: z.string().max(50).optional(),
  manager_id: z.string().uuid().optional().nullable(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
```

**API Routes to Update** (20+ files):
- All routes in `app/api/profiles/`
- All routes in `app/api/admin/`
- All routes in `app/api/skills/`
- All routes in `app/api/certifications/`
- `app/api/upload/route.ts`

---

### Task 1.5: Implement Rate Limiting
**Priority**: HIGH  
**Effort**: 1 day  
**Issue**: #14 - No rate limiting

**Acceptance Criteria**:
- [ ] Install rate limiting library (`@upstash/ratelimit` or similar)
- [ ] Create rate limit middleware in `lib/rate-limit.ts`
- [ ] Apply to all API routes (wrap handlers)
- [ ] Configure different limits for different route types:
  - Public routes: 10 req/min
  - Authenticated routes: 60 req/min
  - Admin routes: 120 req/min
- [ ] Return 429 with Retry-After header when limit exceeded
- [ ] Add rate limit headers to responses

**Files to Create**:
- `lib/rate-limit.ts`

**Dependencies to Add**:
```bash
npm install @upstash/ratelimit @upstash/redis
```

**Example Implementation**:
```typescript
// lib/rate-limit.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

export const rateLimiters = {
  public: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "1 m"),
    analytics: true,
  }),
  authenticated: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(60, "1 m"),
    analytics: true,
  }),
  admin: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(120, "1 m"),
    analytics: true,
  }),
};
```

---

## ⚠️ PHASE 2: Type Safety & Error Handling (Week 2)

**Goal**: Improve code quality and runtime reliability  
**Estimated Effort**: 5-7 days  
**Dependencies**: Phase 1 complete

### Task 2.1: Replace All `any` Types
**Priority**: HIGH  
**Effort**: 3 days  
**Issue**: #4 - 23+ instances of `any`

**Acceptance Criteria**:
- [ ] Create proper TypeScript interfaces in `types/index.ts`
- [ ] Replace all `any` with proper types in API routes
- [ ] Replace all `any` with proper types in components
- [ ] Zero `@typescript-eslint/no-explicit-any` warnings in `npm run lint`
- [ ] No regression in functionality

**Files to Modify** (Priority order):
1. `app/api/analytics/team/route.ts` (18 instances)
2. `components/analytics/AnalyticsClient.tsx` (7 instances)
3. `app/api/certifications/user/[id]/route.ts`
4. `app/api/upload/route.ts`
5. `app/api/admin/skills/[id]/route.ts`
6. `components/admin/` (all files)
7. `app/(dashboard)/layout.tsx`

**Types to Create**:
```typescript
// types/index.ts - Add these interfaces

export interface UserSkillWithDetails {
  skill_id: string;
  user_id: string;
  proficiency: 1 | 2 | 3 | 4 | null;
  want_to_learn: boolean;
  has_cert: boolean;
  user: Pick<UserProfile, 'id' | 'name' | 'email' | 'image'>;
}

export interface SkillAnalytics {
  skill: SkillCatalog;
  totalUsers: number;
  proficiencyLevels: {
    expert: UserSkillWithDetails[];
    advanced: UserSkillWithDetails[];
    intermediate: UserSkillWithDetails[];
    beginner: UserSkillWithDetails[];
    wantToLearn: UserSkillWithDetails[];
    certified: UserSkillWithDetails[];
  };
}
```

---

### Task 2.2: Implement Proper Error Handling
**Priority**: HIGH  
**Effort**: 2 days  
**Issue**: #5 - Missing error handling in catch blocks

**Acceptance Criteria**:
- [ ] All catch blocks use `error: unknown` instead of `error: any`
- [ ] All errors are logged with context
- [ ] User-facing errors show helpful messages
- [ ] All unused error variables are removed or used
- [ ] Backend errors don't leak sensitive info to frontend
- [ ] Zero unused variable warnings for error handlers

**Helper Function to Create**:
```typescript
// lib/utils.ts - Add this
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'An unexpected error occurred';
}
```

**Pattern to Apply**:
```typescript
// Before
try {
  // ...
} catch (error: any) {
  // error defined but never used
}

// After
try {
  // ...
} catch (error: unknown) {
  const message = getErrorMessage(error);
  logger.error("Failed to load certifications:", { error, userId });
  toast.error(message);
  setError(message);
}
```

**Files to Modify**:
- `components/certifications/CertificationsClient.tsx`
- `components/admin/AdminClient.tsx`
- `components/admin/SkillManagementClient.tsx`
- All API routes with empty catch blocks

---

### Task 2.3: Fix React Hook Dependencies
**Priority**: MEDIUM  
**Effort**: 4 hours  
**Issue**: #6 - Missing dependencies in useEffect

**Acceptance Criteria**:
- [ ] All useEffect hooks have complete dependency arrays
- [ ] Functions used in effects are wrapped with useCallback
- [ ] Zero `react-hooks/exhaustive-deps` warnings
- [ ] No infinite render loops
- [ ] Functionality preserved

**Files to Modify**:
- `components/analytics/AnalyticsClient.tsx` (line 42)
- `components/certifications/CertificationsClient.tsx` (line 49)

**Pattern**:
```typescript
// Before
const loadAnalytics = async () => { /*...*/ };
useEffect(() => { loadAnalytics(); }, []);
// Warning: loadAnalytics missing

// After
const loadAnalytics = useCallback(async () => { /*...*/ }, [userId]);
useEffect(() => { loadAnalytics(); }, [loadAnalytics]);
```

---

### Task 2.4: Clean Up Unused Code
**Priority**: MEDIUM  
**Effort**: 1 day  
**Issue**: #7 - 15+ unused variables/imports

**Acceptance Criteria**:
- [ ] All unused imports removed
- [ ] All unused variables removed (or prefixed with `_` if required by function signature)
- [ ] Zero `@typescript-eslint/no-unused-vars` warnings
- [ ] Code compiles successfully
- [ ] No functionality lost

**Files to Modify**:
- `components/admin/AdminClient.tsx` (useCallback, Input, user)
- `components/admin/CreateSkillDialog.tsx` (SkillCatalog, SkillUsageStats)
- `components/certifications/CertificationsClient.tsx` (Calendar, getTimeSince)
- `components/cockpit/CockpitClient.tsx` (Users, ChevronDown, ChevronRight, toast)
- `components/analytics/AnalyticsClient.tsx` (Button)
- `app/api/upload/route.ts` (data variable)
- `app/login/page.tsx` (error variable)

**Pattern**:
```typescript
// If truly unused - remove
import { Button } from "@/components/ui/button"; // DELETE

// If needed by signature but not used - prefix with _
onDelete: (_id: string) => void
```

---

## 🟡 PHASE 3: Testing & Observability (Week 3-4)

**Goal**: Add test coverage and production monitoring  
**Estimated Effort**: 8-10 days  
**Dependencies**: Phase 2 complete

### Task 3.1: Set Up Testing Infrastructure
**Priority**: MEDIUM  
**Effort**: 2 days  
**Issue**: #8 - No test coverage

**Acceptance Criteria**:
- [ ] Install testing dependencies (Vitest, Testing Library)
- [ ] Configure test environment and setup files
- [ ] Create test utilities and helpers
- [ ] Add test scripts to package.json
- [ ] Set up CI/CD to run tests automatically
- [ ] Document testing guidelines in CONTRIBUTING.md

**Dependencies to Add**:
```bash
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom @testing-library/user-event
npm install -D @vitest/ui jsdom
```

**Files to Create**:
- `vitest.config.ts`
- `lib/test-utils.tsx`
- `.github/workflows/test.yml`
- `CONTRIBUTING.md`

**vitest.config.ts**:
```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./lib/test-setup.ts'],
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
```

---

### Task 3.2: Write Unit Tests for Critical Paths
**Priority**: MEDIUM  
**Effort**: 3 days  
**Issue**: #8 - No test coverage (continued)

**Acceptance Criteria**:
- [ ] 70%+ coverage on auth utilities
- [ ] 60%+ coverage on API utilities
- [ ] 50%+ coverage on validation schemas
- [ ] All RLS helper functions tested
- [ ] Error handling utilities tested

**Test Files to Create**:
1. `lib/__tests__/utils.test.ts` (error handling, date formatting)
2. `lib/__tests__/env.test.ts` (environment validation)
3. `lib/validation/__tests__/profile.test.ts`
4. `lib/validation/__tests__/skills.test.ts`
5. `lib/__tests__/supabase-server.test.ts` (getUserSession)
6. `app/api/__tests__/rate-limit.test.ts`

**Example Test**:
```typescript
// lib/__tests__/utils.test.ts
import { describe, it, expect } from 'vitest';
import { handleApiError, AppError, getErrorMessage } from '../utils';

describe('handleApiError', () => {
  it('should handle AppError correctly', () => {
    const error = new AppError('Test error', 400);
    const result = handleApiError(error);
    expect(result.message).toBe('Test error');
    expect(result.status).toBe(400);
  });

  it('should handle generic Error', () => {
    const error = new Error('Generic error');
    const result = handleApiError(error);
    expect(result.message).toBe('Generic error');
    expect(result.status).toBe(500);
  });
});
```

---

### Task 3.3: Write Integration Tests for API Routes
**Priority**: MEDIUM  
**Effort**: 3 days  
**Issue**: #8 - No test coverage (continued)

**Acceptance Criteria**:
- [ ] Test all critical API endpoints
- [ ] Test authentication/authorization flows
- [ ] Test RLS policies work correctly
- [ ] Test input validation
- [ ] Test rate limiting
- [ ] Use test database (not production)

**Test Files to Create**:
1. `app/api/profiles/__tests__/[id].test.ts`
2. `app/api/skills/__tests__/catalog.test.ts`
3. `app/api/admin/__tests__/users.test.ts`
4. `app/api/auth/__tests__/callback.test.ts`

**Setup Test Database**:
```typescript
// lib/test-db.ts
import { createClient } from '@supabase/supabase-js';

export const testSupabase = createClient(
  process.env.TEST_SUPABASE_URL!,
  process.env.TEST_SUPABASE_SERVICE_KEY!
);

export async function cleanupTestData() {
  // Clean up test data after each test
}
```

---

### Task 3.4: Add Production Monitoring & Logging
**Priority**: HIGH  
**Effort**: 2 days  
**Issue**: #20 - No logging/monitoring infrastructure

**Acceptance Criteria**:
- [ ] Integrate error tracking (Sentry or similar)
- [ ] Add structured logging in production
- [ ] Set up performance monitoring
- [ ] Configure alerts for critical errors
- [ ] Add user session replay (optional but recommended)
- [ ] Document monitoring setup in README

**Dependencies to Add**:
```bash
npm install @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

**Files to Create/Modify**:
- `sentry.client.config.ts`
- `sentry.server.config.ts`
- `sentry.edge.config.ts`
- `lib/utils.ts` (update logger to send to Sentry in production)
- `.env.example` (add SENTRY_DSN)

**Logger Update**:
```typescript
// lib/utils.ts
import * as Sentry from '@sentry/nextjs';

export const logger = {
  error: (...args: unknown[]) => {
    console.error(...args);
    if (process.env.NODE_ENV === 'production') {
      Sentry.captureException(args[0]);
    }
  },
  // ... other methods
};
```

---

## 🟢 PHASE 4: UX & Architecture Improvements (Week 5-6)

**Goal**: Improve user experience and code maintainability  
**Estimated Effort**: 8-10 days  
**Dependencies**: Phase 3 complete

### Task 4.1: Add Error Boundaries to All Routes
**Priority**: MEDIUM  
**Effort**: 1 day  
**Issue**: #10 - Missing error boundaries

**Acceptance Criteria**:
- [ ] Add `error.tsx` to all route groups
- [ ] Create reusable error components for common scenarios
- [ ] Test error boundaries catch and display errors
- [ ] Add "Report Error" button that sends to Sentry
- [ ] Provide recovery actions (retry, go home, etc.)

**Files to Create**:
- `app/(dashboard)/admin/error.tsx`
- `app/(dashboard)/analytics/error.tsx`
- `app/(dashboard)/skills/error.tsx`
- `app/(dashboard)/certifications/error.tsx`
- `app/(dashboard)/profile/error.tsx`
- `app/(dashboard)/people/error.tsx`
- `components/ui/error-fallback.tsx` (shared component)

**Template**:
```typescript
// app/(dashboard)/admin/error.tsx
'use client';

import { useEffect } from 'react';
import { ErrorFallback } from '@/components/ui/error-fallback';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin page error:', error);
  }, [error]);

  return <ErrorFallback error={error} reset={reset} context="Admin Panel" />;
}
```

---

### Task 4.2: Add Loading States to All Routes
**Priority**: MEDIUM  
**Effort**: 1 day  
**Issue**: #11 - Missing loading states

**Acceptance Criteria**:
- [ ] Add `loading.tsx` to all data-heavy routes
- [ ] Create skeleton loaders matching actual content layout
- [ ] Test loading states appear during data fetching
- [ ] Ensure smooth transitions (no flashing)

**Files to Create**:
- `app/(dashboard)/admin/loading.tsx`
- `app/(dashboard)/analytics/loading.tsx`
- `app/(dashboard)/skills/loading.tsx`
- `app/(dashboard)/certifications/loading.tsx`
- `app/(dashboard)/profile/loading.tsx`
- `app/(dashboard)/people/loading.tsx`
- `components/ui/skeleton-loader.tsx` (shared component)

---

### Task 4.3: Implement Pagination
**Priority**: MEDIUM  
**Effort**: 2 days  
**Issue**: #18 - No pagination

**Acceptance Criteria**:
- [ ] Add pagination to user list API
- [ ] Add pagination to skills catalog API
- [ ] Add pagination to people search API
- [ ] Add pagination to certification list API
- [ ] Create reusable pagination component
- [ ] Support both offset and cursor-based pagination
- [ ] Add pagination controls to frontend

**Files to Create**:
- `lib/pagination.ts` (utilities)
- `components/ui/pagination.tsx`

**API Pattern**:
```typescript
// lib/pagination.ts
export interface PaginationParams {
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export function getPaginationQuery(params: PaginationParams) {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(100, Math.max(1, params.limit || 20));
  const offset = (page - 1) * limit;
  return { limit, offset, page };
}
```

---

### Task 4.4: Audit Impersonation Security
**Priority**: HIGH  
**Effort**: 1 day  
**Issue**: #26 - Impersonation feature security

**Acceptance Criteria**:
- [ ] Create audit_logs table in database
- [ ] Log all impersonation start/end events
- [ ] Log all actions taken while impersonating
- [ ] Add admin page to view audit logs
- [ ] Add time limit to impersonation sessions (e.g., 1 hour)
- [ ] Add banner showing admin can see impersonation
- [ ] Document impersonation security in admin guide

**SQL to Add**:
```sql
-- migrations/004_add_audit_logs.sql
CREATE TABLE audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES user_profiles(id),
  action TEXT NOT NULL, -- 'impersonate_start', 'impersonate_end', 'impersonated_action'
  target_user_id TEXT REFERENCES user_profiles(id),
  metadata JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_admin ON audit_logs(admin_id);
CREATE INDEX idx_audit_logs_target ON audit_logs(target_user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

-- Enable RLS
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Audit logs readable by admins" ON audit_logs
FOR SELECT USING (public.get_user_role(auth.uid()::TEXT) = 'admin');
```

---

### Task 4.5: Review Service Client Usage
**Priority**: MEDIUM  
**Effort**: 1 day  
**Issue**: #24 - Service client used broadly

**Acceptance Criteria**:
- [ ] Audit all `createServiceClient()` usage
- [ ] Document why each usage bypasses RLS
- [ ] Refactor unnecessary service client usage back to regular client
- [ ] Add code comments explaining RLS bypass reasoning
- [ ] Create guidelines for when to use service client

**Files to Review**:
- All files in `app/api/` that use `createServiceClient()`
- `lib/supabase-server.ts`

**Pattern**:
```typescript
// Add comment explaining why service client is needed
// SECURITY: Using service client to bypass RLS because:
// 1. This query needs to check if user exists before RLS policies can apply
// 2. Regular client would cause circular dependency in RLS policy
const supabase = createServiceClient();
```

---

### Task 4.6: Clarify Employee ID Privacy
**Priority**: LOW  
**Effort**: 1 hour  
**Issue**: #13 - Employee ID exposed on frontend

**Acceptance Criteria**:
- [ ] Confirm with stakeholders: should employee_id be visible to users?
- [ ] If YES: document in README and close issue
- [ ] If NO: remove from frontend display, keep in database for admin use only
- [ ] Update API to conditionally return employee_id only for admins

**Files to Possibly Modify**:
- `components/profile/ProfileClient.tsx` (line 232)
- `app/api/profiles/[id]/route.ts`

---

### Task 4.7: Enhance Environment Variable Validation
**Priority**: LOW  
**Effort**: 2 hours  
**Issue**: #9 - Incomplete env validation

**Acceptance Criteria**:
- [ ] Add startup validation check in root layout
- [ ] Show clear error page if env vars missing (not just crash)
- [ ] Add validation for runtime-required vars (like Redis URL for rate limiting)
- [ ] Add development vs production env validation differences

**Files to Modify**:
- `app/layout.tsx`
- `lib/env.ts`

**Pattern**:
```typescript
// lib/env.ts
export function validateEnvironment() {
  try {
    envSchema.parse({...});
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('❌ Invalid environment variables:');
      error.errors.forEach(err => {
        console.error(`  - ${err.path.join('.')}: ${err.message}`);
      });
      throw new Error('Environment validation failed');
    }
    throw error;
  }
}
```

---

## 📚 PHASE 5: Documentation & Tooling (Ongoing)

**Goal**: Improve developer experience and maintainability  
**Estimated Effort**: 5-7 days  
**Dependencies**: Can be done in parallel with other phases

### Task 5.1: Create API Documentation
**Priority**: MEDIUM  
**Effort**: 2 days  
**Issue**: #28 - API documentation missing

**Acceptance Criteria**:
- [ ] Document all API endpoints with OpenAPI/Swagger
- [ ] Include request/response examples
- [ ] Document authentication requirements
- [ ] Document rate limits
- [ ] Host documentation (Swagger UI or similar)
- [ ] Keep documentation in sync with code

**Option A: OpenAPI/Swagger**
```bash
npm install swagger-jsdoc swagger-ui-react
```

**Option B: tRPC (Better long-term)**
```bash
npm install @trpc/server @trpc/client @trpc/react-query @tanstack/react-query
```

**Files to Create**:
- `lib/api-docs/openapi.json` (if using OpenAPI)
- `app/api/docs/route.ts` (Swagger UI endpoint)
- OR migrate to tRPC for type-safe APIs

---

### Task 5.2: Document RLS Security Model
**Priority**: MEDIUM  
**Effort**: 1 day  
**Issue**: #29 - RLS policy documentation

**Acceptance Criteria**:
- [ ] Create security documentation explaining all RLS policies
- [ ] Document the permission matrix (who can access what)
- [ ] Explain the circular dependency fix
- [ ] Document when to use service client vs regular client
- [ ] Add security audit checklist

**Files to Create**:
- `docs/SECURITY.md`
- `docs/RLS_POLICIES.md`
- `docs/PERMISSION_MATRIX.md`

**Template**:
```markdown
# Row Level Security (RLS) Policies

## Overview
All tables use RLS to ensure data access is properly restricted.

## Permission Matrix

| Role | View Own Profile | View Team Profiles | View All Profiles | Edit Own | Edit Team | Edit All |
|------|------------------|-------------------|-------------------|----------|-----------|----------|
| Team Member | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| Manager | ✅ | ✅ (downline) | ❌ | ✅ | ❌ | ❌ |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

## Policies Explained
...
```

---

### Task 5.3: Create Deployment Documentation
**Priority**: HIGH  
**Effort**: 1 day  
**Issue**: #30 - Deployment process not documented

**Acceptance Criteria**:
- [ ] Document complete deployment checklist
- [ ] Document environment setup for each environment (dev/staging/prod)
- [ ] Document database migration process
- [ ] Document rollback procedures
- [ ] Create deployment runbook for emergencies
- [ ] Add CI/CD pipeline documentation

**Files to Create**:
- `docs/DEPLOYMENT.md`
- `docs/RUNBOOK.md`
- `docs/ROLLBACK.md`
- `.github/workflows/deploy.yml` (automated deployment)

---

### Task 5.4: Implement Migration Tracking
**Priority**: MEDIUM  
**Effort**: 1 day  
**Issue**: #23 - No migration tracking

**Acceptance Criteria**:
- [ ] Create migrations tracking table
- [ ] Create migration runner script
- [ ] Add verification that migrations are applied
- [ ] Add rollback capability
- [ ] Document migration workflow

**SQL to Add**:
```sql
-- migrations/000_schema_migrations.sql
CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  version TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  checksum TEXT
);

CREATE INDEX idx_schema_migrations_version ON schema_migrations(version);
```

**Script to Create**:
```typescript
// scripts/migrate.ts
import { createServiceClient } from '@/lib/supabase-server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

async function runMigrations() {
  const supabase = createServiceClient();
  
  // Get applied migrations
  const { data: applied } = await supabase
    .from('schema_migrations')
    .select('version');
  
  const appliedVersions = new Set(applied?.map(m => m.version) || []);
  
  // Read migration files
  const migrationsDir = path.join(process.cwd(), 'migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();
  
  for (const file of files) {
    const version = file.replace('.sql', '');
    if (appliedVersions.has(version)) {
      console.log(`✓ ${version} (already applied)`);
      continue;
    }
    
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    const checksum = crypto.createHash('md5').update(sql).digest('hex');
    
    try {
      // Run migration
      await supabase.from('exec').select(sql);
      
      // Record migration
      await supabase.from('schema_migrations').insert({
        version,
        name: file,
        checksum,
      });
      
      console.log(`✓ ${version} (applied)`);
    } catch (error) {
      console.error(`✗ ${version} (failed)`, error);
      break;
    }
  }
}

runMigrations();
```

---

### Task 5.5: Document Backup & Recovery
**Priority**: HIGH  
**Effort**: 4 hours  
**Issue**: #22 - No backup strategy documented

**Acceptance Criteria**:
- [ ] Document Supabase automatic backup schedule
- [ ] Document manual backup procedure
- [ ] Document point-in-time recovery process
- [ ] Test backup restoration procedure
- [ ] Document data retention policies
- [ ] Set up backup alerts/monitoring

**Files to Create**:
- `docs/BACKUP_RECOVERY.md`
- `scripts/backup-database.sh`
- `scripts/restore-database.sh`

---

### Task 5.6: Migrate Image Config to remotePatterns
**Priority**: LOW  
**Effort**: 15 minutes  
**Issue**: #21 - Deprecated domains config

**Acceptance Criteria**:
- [ ] Remove `domains` from next.config.mjs
- [ ] Use only `remotePatterns`
- [ ] Test Google profile images still load
- [ ] Test Supabase storage images still load

**Code Change**:
```typescript
// next.config.mjs
// Before
images: {
  domains: ['lh3.googleusercontent.com'],
  remotePatterns: [...]
}

// After
images: {
  remotePatterns: [
    {
      protocol: 'https',
      hostname: 'lh3.googleusercontent.com',
    },
    {
      protocol: 'https',
      hostname: '**.supabase.co',
    },
  ],
}
```

---

### Task 5.7: Add Multi-Domain Support
**Priority**: LOW  
**Effort**: 1 hour  
**Issue**: #15 - Single domain restriction

**Acceptance Criteria**:
- [ ] Update env validation to accept comma-separated domains
- [ ] Update auth callback to check against multiple domains
- [ ] Update documentation
- [ ] Maintain backward compatibility

**Code Change**:
```typescript
// lib/env.ts
ALLOWED_EMAIL_DOMAINS: z.string().min(1).transform(s => s.split(',')),

// Then in auth callback:
const allowedDomain = env.ALLOWED_EMAIL_DOMAINS.some(
  domain => email.endsWith(`@${domain}`)
);
```

---

## 🎯 Summary & Metrics

### Effort Breakdown by Phase
- **Phase 1 (Critical)**: 3-5 days
- **Phase 2 (Type Safety)**: 5-7 days
- **Phase 3 (Testing)**: 8-10 days
- **Phase 4 (UX)**: 8-10 days
- **Phase 5 (Documentation)**: 5-7 days
- **Total**: 29-39 developer days (~6-8 weeks)

### Success Metrics
- [ ] Zero critical security vulnerabilities
- [ ] Zero ESLint warnings
- [ ] 70%+ test coverage on critical paths
- [ ] All API endpoints documented
- [ ] Production monitoring active
- [ ] Successful deployment with zero downtime
- [ ] Response time < 500ms for all API endpoints
- [ ] Error rate < 0.1%

### Risk Mitigation
- **Testing**: Deploy to staging environment first
- **Rollback**: Prepare rollback plan for each phase
- **Monitoring**: Set up alerts before production changes
- **Communication**: Update team before breaking changes

---

## 📅 Recommended Schedule

### Week 1: Critical Security (Phase 1)
- Mon-Tue: Tasks 1.1, 1.2, 1.3
- Wed-Fri: Tasks 1.4, 1.5

### Week 2: Code Quality (Phase 2)
- Mon-Wed: Task 2.1 (Replace `any` types)
- Thu: Task 2.2 (Error handling)
- Fri: Tasks 2.3, 2.4

### Week 3-4: Testing & Monitoring (Phase 3)
- Week 3: Set up testing infrastructure and write tests
- Week 4: Add monitoring and complete test coverage

### Week 5-6: UX & Architecture (Phase 4)
- Week 5: Error boundaries, loading states, pagination
- Week 6: Security audit, service client review

### Ongoing: Documentation (Phase 5)
- Start in Week 2, complete by Week 6

---

## 🚀 Quick Start

1. **Review this plan** with the team
2. **Create a project board** (GitHub Projects, Jira, etc.)
3. **Assign tasks** to team members
4. **Start with Phase 1** - critical security fixes
5. **Track progress** using the checkboxes in each task
6. **Update this document** as work progresses

---

**Last Updated**: 2026-01-16  
**Next Review**: After Phase 1 completion
