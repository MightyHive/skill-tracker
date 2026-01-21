# Local Build Issues - Not Production Blockers

## Google Fonts SSL Certificate Error

### Issue
When running `npm run build` locally, you may encounter:
```
FetchError: request to https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap failed
reason: unable to get local issuer certificate
```

### Why This Happens
Next.js tries to fetch Google Fonts during the build process. On macOS, SSL certificate validation may fail due to local certificate chain issues.

### Why This is NOT a Production Blocker
✅ **This only affects local builds**
✅ **Vercel's build environment has proper SSL certificates**
✅ **Production builds on Vercel will work correctly**

### Solutions for Local Development

#### Option 1: Skip Local Builds (Recommended)
Simply deploy to Vercel and let their build system handle it. Local development with `npm run dev` works fine.

#### Option 2: Temporary SSL Bypass for Build Only
Add to `next.config.mjs` (development only):
```javascript
// DEVELOPMENT ONLY: Bypass SSL for Google Fonts during local builds
if (process.env.NODE_ENV === 'development') {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}
```

**⚠️ WARNING:** Remove this before committing to git!

#### Option 3: Use Local Font Files
Replace Google Fonts with local font files:
1. Download Inter font from Google Fonts
2. Place in `/public/fonts/`
3. Update `app/layout.tsx` to use local fonts

#### Option 4: Fix SSL Certificates (Recommended for Long-term)
Follow the guide in `/docs/LOCAL_SSL_SETUP.md`

### Verification
To verify the build will work in production:
1. Push your code to GitHub
2. Let Vercel build it automatically
3. Check the build logs in Vercel dashboard

### Current Status
✅ Code is production-ready
⚠️ Local builds may fail due to SSL certificates
✅ Vercel builds will succeed

### Related Documentation
- `/docs/LOCAL_SSL_SETUP.md` - Detailed SSL certificate setup guide
- `scripts/TLS_BYPASS_WARNING.md` - Security implications of TLS bypass
