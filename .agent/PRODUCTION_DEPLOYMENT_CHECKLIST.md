# Production Deployment Checklist - SkillTracker

**Target Platform:** Vercel  
**Backend:** Supabase  
**Security Scans:** SAST, SCA, DAST

---

## ✅ Pre-Deployment Security Checklist

### Critical Security Items (MUST COMPLETE)

- [x] **Security Headers Added** - CSP, X-Frame-Options, HSTS, etc. in `next.config.mjs`
- [x] **TLS Bypass Removed** - Removed from `/app/api/test/login/route.ts`
- [x] **Error Boundary Enhanced** - Production-safe error logging without sensitive data
- [x] **Console Logs Guarded** - Development-only logging in middleware
- [x] **NPM Audit Clean** - 0 vulnerabilities found
- [ ] **Environment Variables Rotated** - Rotate all secrets before production
- [ ] **Vercel Environment Variables** - Configure in Vercel dashboard
- [ ] **Test Routes Verified** - Confirm `/api/test/*` returns 403 in production

### High Priority Items

- [x] **Row Level Security (RLS)** - Enabled on all tables
- [x] **Authentication Middleware** - Proper session validation
- [x] **Email Domain Validation** - Restricts to company domains
- [x] **Input Validation** - Zod schemas exist
- [ ] **Rate Limiting Applied** - Apply to all public API endpoints
- [ ] **CORS Configuration** - Configure if needed for external APIs
- [ ] **Database Backups** - Verify Supabase backup schedule

### Medium Priority Items

- [x] **Error Boundaries** - Global error.tsx exists
- [x] **Loading States** - loading.tsx exists
- [ ] **Monitoring Setup** - Configure error tracking (Sentry, LogRocket, etc.)
- [ ] **Analytics Setup** - Configure if needed
- [ ] **Performance Monitoring** - Vercel Analytics enabled

---

## 🔐 Environment Variables Checklist

### Required Variables (Must be set in Vercel)

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Google OAuth
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret

# NextAuth
NEXTAUTH_URL=https://your-production-domain.vercel.app
NEXTAUTH_SECRET=your-nextauth-secret

# Domain Restriction
ALLOWED_EMAIL_DOMAIN=monks.com
```

### Optional Variables

```bash
# Email Service (Resend)
RESEND_API_KEY=your-resend-api-key

# Google Directory API (Optional)
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY=your-private-key
GOOGLE_ADMIN_USER_EMAIL=admin@monks.com

# OneLogin SSO
NEXT_PUBLIC_ONELOGIN_DOMAIN=monks.onelogin.com

# Slack Integration
NEXT_PUBLIC_SLACK_TEAM_ID=T0123456789
```

### ⚠️ CRITICAL: Secret Rotation

Before production deployment, **ROTATE ALL SECRETS**:

1. **Supabase Service Role Key** - Generate new key in Supabase dashboard
2. **Google OAuth Credentials** - Create new OAuth client for production
3. **NextAuth Secret** - Generate new secret: `openssl rand -base64 32`
4. **Resend API Key** - Generate new key if using email service

---

## 🚀 Vercel Deployment Steps

### 1. Connect Repository

```bash
# Push latest changes
git add .
git commit -m "Production security hardening"
git push origin main
```

### 2. Configure Vercel Project

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Import Git Repository
3. Select `SkillTracker` repository
4. Configure project settings:
   - **Framework Preset:** Next.js
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`
   - **Install Command:** `npm install`

### 3. Set Environment Variables

In Vercel Dashboard → Settings → Environment Variables:

1. Add all required environment variables (see checklist above)
2. Set appropriate environments (Production, Preview, Development)
3. **DO NOT** copy from `.env.local` - use rotated secrets

### 4. Configure Domains

1. Add custom domain in Vercel Dashboard
2. Update `NEXTAUTH_URL` to match production domain
3. Update Google OAuth redirect URIs
4. Update Supabase allowed redirect URLs

### 5. Deploy

```bash
# Trigger deployment
git push origin main

# Or deploy manually from Vercel Dashboard
```

---

## 🔍 Post-Deployment Verification

### Functional Tests

- [ ] Login with Google OAuth works
- [ ] User profile loads correctly
- [ ] Skills page displays data
- [ ] Admin features work (if admin user)
- [ ] Manager view shows team data
- [ ] File uploads work
- [ ] Email notifications send (if configured)

### Security Tests

- [ ] Test routes return 403: `curl https://your-domain.vercel.app/api/test/login`
- [ ] Security headers present: `curl -I https://your-domain.vercel.app`
- [ ] HTTPS enforced (no HTTP access)
- [ ] Invalid email domains rejected
- [ ] Unauthorized API access blocked
- [ ] RLS policies enforced (test with different users)

### Performance Tests

- [ ] Page load times < 3 seconds
- [ ] Lighthouse score > 90
- [ ] No console errors in production
- [ ] Images optimized and loading
- [ ] API response times < 500ms

---

## 🛡️ Security Scan Preparation

### SAST (Static Application Security Testing)

**Expected Clean Results:**
- ✅ No hardcoded secrets in code
- ✅ No SQL injection vulnerabilities (using Supabase client)
- ✅ No XSS vulnerabilities (React escapes by default)
- ✅ No TLS bypass in production code
- ✅ Proper error handling

**Potential Warnings:**
- ⚠️ `dangerouslySetInnerHTML` in chart.tsx (documented as safe)
- ⚠️ Development scripts with TLS bypass (not deployed)

### SCA (Software Composition Analysis)

**Expected Clean Results:**
- ✅ 0 vulnerabilities in npm audit
- ✅ All dependencies up to date
- ✅ No unused dependencies with known vulnerabilities

**Action Items:**
- Run `npm audit` before deployment
- Update dependencies: `npm update`
- Review dependency licenses if required

### DAST (Dynamic Application Security Testing)

**Expected Clean Results:**
- ✅ Security headers present
- ✅ HTTPS enforced
- ✅ No sensitive data in responses
- ✅ Proper authentication on all routes
- ✅ Rate limiting on API endpoints

**Potential Findings:**
- ⚠️ Rate limiting may need tuning based on traffic
- ⚠️ CORS configuration if external APIs are added

---

## 📊 Monitoring & Alerts

### Vercel Analytics

Enable in Vercel Dashboard:
- Web Analytics
- Speed Insights
- Error tracking

### Supabase Monitoring

Configure in Supabase Dashboard:
- Database performance alerts
- API usage alerts
- Unusual activity alerts
- Backup verification

### Custom Monitoring (Optional)

Consider integrating:
- **Sentry** - Error tracking and performance monitoring
- **LogRocket** - Session replay and debugging
- **Datadog** - Full-stack monitoring
- **Uptime Robot** - Uptime monitoring

---

## 🔄 Rollback Plan

If issues occur after deployment:

### Option 1: Instant Rollback (Vercel)

```bash
# From Vercel Dashboard
1. Go to Deployments
2. Find previous working deployment
3. Click "..." → "Promote to Production"
```

### Option 2: Git Revert

```bash
# Revert to previous commit
git revert HEAD
git push origin main
```

### Option 3: Redeploy Previous Version

```bash
# Checkout previous version
git checkout <previous-commit-hash>
git push origin main --force
```

---

## 📝 Post-Deployment Tasks

### Immediate (Within 24 hours)

- [ ] Monitor error logs in Vercel
- [ ] Check Supabase logs for unusual activity
- [ ] Verify all critical user flows work
- [ ] Monitor performance metrics
- [ ] Check for any security alerts

### Short-term (Within 1 week)

- [ ] Review audit logs for suspicious activity
- [ ] Analyze user feedback
- [ ] Optimize slow queries if any
- [ ] Fine-tune rate limiting based on traffic
- [ ] Document any production issues

### Long-term (Ongoing)

- [ ] Regular security audits
- [ ] Dependency updates (monthly)
- [ ] Performance optimization
- [ ] Feature usage analytics
- [ ] User satisfaction surveys

---

## 🆘 Emergency Contacts

**Vercel Support:** https://vercel.com/support  
**Supabase Support:** https://supabase.com/support  
**Internal Team:** [Add your team contacts]

---

## ✅ Final Sign-off

Before deploying to production, confirm:

- [ ] All critical security items completed
- [ ] All environment variables configured
- [ ] All secrets rotated
- [ ] Backup and rollback plan ready
- [ ] Monitoring and alerts configured
- [ ] Team notified of deployment
- [ ] Documentation updated

**Deployment Approved By:** _______________  
**Date:** _______________  
**Production URL:** _______________

---

## 📚 Additional Resources

- [Next.js Production Checklist](https://nextjs.org/docs/going-to-production)
- [Vercel Security Best Practices](https://vercel.com/docs/security)
- [Supabase Production Checklist](https://supabase.com/docs/guides/platform/going-into-prod)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
