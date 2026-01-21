# Scripts with TLS Bypass - Development Only

⚠️ **SECURITY WARNING**: The following scripts contain `NODE_TLS_REJECT_UNAUTHORIZED = '0'` which disables SSL certificate validation.

These scripts are **DEVELOPMENT TOOLS ONLY** and should **NEVER** be run in production environments.

## Affected Scripts

1. `/scripts/debug-cockpit-logic.ts`
2. `/scripts/add-slack-id.js`
3. `/scripts/repair-manager-ids.ts`
4. `/scripts/debug-manager-links.ts`

## Why TLS Bypass Exists

These scripts were created for local development to bypass SSL certificate issues when connecting to Supabase from localhost. This is a common development workaround but is a **critical security vulnerability** if used in production.

## Recommended Actions

### Option 1: Remove TLS Bypass (Recommended)
Remove the `NODE_TLS_REJECT_UNAUTHORIZED = '0'` line from each script and ensure proper SSL certificates are configured for local development.

### Option 2: Mark as Development-Only
Add explicit checks to prevent these scripts from running in production:

```typescript
// At the top of each script
if (process.env.NODE_ENV === 'production') {
    console.error('❌ This script cannot run in production due to TLS bypass');
    process.exit(1);
}

// Only then set TLS bypass for local dev
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
```

### Option 3: Use Proper SSL Certificates
Follow the guide in `/docs/LOCAL_SSL_SETUP.md` to configure proper SSL certificates for local development.

## Production Deployment Checklist

Before deploying to production:

- [ ] Verify no TLS bypass code exists in `/app` directory
- [ ] Verify no TLS bypass code exists in `/lib` directory  
- [ ] Verify no TLS bypass code exists in `/components` directory
- [ ] Scripts in `/scripts` directory are marked as dev-only tools
- [ ] All API routes use proper SSL validation
- [ ] Environment variables are properly configured in Vercel

## Current Status

✅ **FIXED**: Removed TLS bypass from `/app/api/test/login/route.ts`
⚠️ **PENDING**: Scripts still contain TLS bypass but are dev-only tools

These scripts are not deployed to Vercel and are only used for local database maintenance.
